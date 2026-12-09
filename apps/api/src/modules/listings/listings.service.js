"use strict";
const { Op } = require("sequelize");
const { env } = require("../../config/env.js");
const {
  canonicalPair,
  Conversation,
  ListingEnquiry,
  Match,
  PropertyAmenity,
  PropertyListing,
  PropertyListingAmenity,
  PropertyListingImage,
  PropertyListingReport,
  User,
  UserProfile,
  UserVerification,
  sequelize,
} = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const { deleteListingImageFile, saveListingImageFile } = require("../../utils/file-storage.js");
const { buildPagination, offsetOf } = require("../../utils/pagination.js");
const { displayName } = require("../matching/profile-card.serializer.js");
const { isBlockedEitherWay } = require("../matching/subjects.repository.js");
const { createNotification } = require("../notifications/notifications.service.js");

const SORTS = {
  newest: [["createdAt", "DESC"], ["id", "DESC"]],
  rent_asc: [["monthlyRent", "ASC"], ["id", "DESC"]],
  rent_desc: [["monthlyRent", "DESC"], ["id", "DESC"]],
  available_from: [["availableFrom", "ASC"], ["id", "DESC"]],
};

function serializeListing(listing, { ownerMeta, includeModeration = false } = {}) {
  const images = [...(listing.images || [])]
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
    .map((img) => ({
      imageId: img.publicId,
      imageUrl: img.imageUrl,
      displayOrder: img.displayOrder,
    }));

  const amenities = (listing.amenities || []).map((a) => ({
    id: a.id,
    name: a.name,
    icon: a.icon,
  }));

  const owner = listing.owner
    ? {
        userId: listing.owner.publicId,
        displayName: displayName(listing.owner.fullName),
        profileImage: ownerMeta?.profileImage ?? null,
        isIdentityVerified: Boolean(ownerMeta?.isIdentityVerified),
      }
    : null;

  return {
    listingId: listing.publicId,
    title: listing.title,
    description: listing.description,
    listingType: listing.listingType,
    propertyType: listing.propertyType,
    city: listing.city,
    locality: listing.locality,
    address: listing.address,
    latitude: listing.latitude != null ? Number(listing.latitude) : null,
    longitude: listing.longitude != null ? Number(listing.longitude) : null,
    monthlyRent: listing.monthlyRent,
    securityDeposit: listing.securityDeposit,
    maintenanceCharges: listing.maintenanceCharges ?? null,
    currency: "INR",
    availableFrom: listing.availableFrom,
    totalBedrooms: listing.totalBedrooms,
    totalBathrooms: listing.totalBathrooms,
    furnishingStatus: listing.furnishingStatus,
    preferredTenantGender: listing.preferredTenantGender,
    occupancyType: listing.occupancyType,
    status: listing.status,
    ...(includeModeration
      ? {
          moderationStatus: listing.moderationStatus,
          moderationReason: listing.moderationReason ?? null,
          moderatedAt: listing.moderatedAt ? listing.moderatedAt.toISOString() : null,
        }
      : {}),
    images,
    amenities,
    owner,
    createdAt: listing.createdAt.toISOString(),
    updatedAt: listing.updatedAt.toISOString(),
  };
}

async function loadOwnerMetaMap(ownerIds) {
  const ids = [...new Set(ownerIds.filter(Boolean).map(Number))];
  if (!ids.length) return new Map();
  const [profiles, verifications] = await Promise.all([
    UserProfile.findAll({ where: { userId: { [Op.in]: ids } }, attributes: ["userId", "profileImage"] }),
    UserVerification.findAll({
      where: { userId: { [Op.in]: ids }, status: "APPROVED" },
      attributes: ["userId"],
    }),
  ]);
  const verifiedSet = new Set(verifications.map((v) => Number(v.userId)));
  const map = new Map();
  for (const id of ids) {
    const p = profiles.find((pr) => Number(pr.userId) === id);
    map.set(id, { profileImage: p?.profileImage ?? null, isIdentityVerified: verifiedSet.has(id) });
  }
  return map;
}

const LISTING_INCLUDES = [
  { model: PropertyListingImage, as: "images" },
  { model: PropertyAmenity, as: "amenities", through: { attributes: [] } },
  { model: User, as: "owner", attributes: ["id", "publicId", "fullName", "accountStatus"] },
];

async function getActiveAmenities() {
  const rows = await PropertyAmenity.findAll({ where: { isActive: true }, order: [["id", "ASC"]] });
  return {
    amenities: rows.map((a) => ({ id: a.id, name: a.name, icon: a.icon })),
  };
}

async function createListing(userId, input) {
  const created = await sequelize.transaction(async (transaction) => {
    const amenityIds = [...new Set(input.amenityIds || [])];
    if (amenityIds.length) {
      const count = await PropertyAmenity.count({
        where: { id: { [Op.in]: amenityIds }, isActive: true },
        transaction,
      });
      if (count !== amenityIds.length) {
        throw AppError.unprocessable("Validation failed", [
          { field: "amenityIds", message: "One or more selected amenities are invalid or inactive" },
        ]);
      }
    }

    const listing = await PropertyListing.create(
      {
        ownerId: userId,
        title: input.title,
        description: input.description,
        listingType: input.listingType,
        propertyType: input.propertyType,
        city: input.city.trim().toLowerCase(),
        locality: input.locality.trim().toLowerCase(),
        address: input.address,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        monthlyRent: input.monthlyRent,
        securityDeposit: input.securityDeposit,
        maintenanceCharges: input.maintenanceCharges ?? null,
        availableFrom: input.availableFrom,
        totalBedrooms: input.totalBedrooms,
        totalBathrooms: input.totalBathrooms,
        furnishingStatus: input.furnishingStatus,
        preferredTenantGender: input.preferredTenantGender,
        occupancyType: input.occupancyType,
        status: "AVAILABLE",
        moderationStatus: "PENDING",
      },
      { transaction },
    );

    if (amenityIds.length) {
      await PropertyListingAmenity.bulkCreate(
        amenityIds.map((amenityId) => ({ listingId: listing.id, amenityId })),
        { transaction },
      );
    }

    return PropertyListing.findByPk(listing.id, { include: LISTING_INCLUDES, transaction });
  });

  const metaMap = await loadOwnerMetaMap([userId]);
  return {
    listing: serializeListing(created, { ownerMeta: metaMap.get(Number(userId)), includeModeration: true }),
  };
}

async function listPublicListings(q) {
  if (q.minRent !== undefined && q.maxRent !== undefined && q.minRent > q.maxRent) {
    throw AppError.unprocessable("Validation failed", [
      { field: "minRent", message: "minRent must be less than or equal to maxRent" },
    ]);
  }

  const where = {
    moderationStatus: "APPROVED",
    status: "AVAILABLE",
  };
  if (q.city) where.city = q.city.trim().toLowerCase();
  if (q.locality) where.locality = { [Op.like]: `%${q.locality.trim().toLowerCase()}%` };
  if (q.listingType) where.listingType = q.listingType;
  if (q.propertyType) where.propertyType = q.propertyType;
  if (q.furnishingStatus) where.furnishingStatus = q.furnishingStatus;
  if (q.occupancyType) where.occupancyType = q.occupancyType;
  if (q.availableFrom) where.availableFrom = { [Op.lte]: q.availableFrom };
  if (q.minRent !== undefined || q.maxRent !== undefined) {
    where.monthlyRent = {};
    if (q.minRent !== undefined) where.monthlyRent[Op.gte] = q.minRent;
    if (q.maxRent !== undefined) where.monthlyRent[Op.lte] = q.maxRent;
  }

  if (q.amenities && q.amenities.length) {
    const matchingRows = await PropertyListingAmenity.findAll({
      where: { amenityId: { [Op.in]: q.amenities } },
      attributes: ["listingId", "amenityId"],
    });
    const counts = new Map();
    for (const r of matchingRows) {
      counts.set(Number(r.listingId), (counts.get(Number(r.listingId)) ?? 0) + 1);
    }
    const matchingIds = [...counts.entries()]
      .filter(([, c]) => c >= q.amenities.length)
      .map(([id]) => id);
    if (!matchingIds.length) {
      return { listings: [], pagination: buildPagination(q.page, q.limit, 0) };
    }
    where.id = { [Op.in]: matchingIds };
  }

  const { rows, count } = await PropertyListing.findAndCountAll({
    where,
    include: [
      { model: PropertyListingImage, as: "images" },
      { model: PropertyAmenity, as: "amenities", through: { attributes: [] } },
      {
        model: User,
        as: "owner",
        where: { accountStatus: "active" },
        attributes: ["id", "publicId", "fullName", "accountStatus"],
      },
    ],
    distinct: true,
    order: SORTS[q.sortBy] || SORTS.newest,
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });

  const metaMap = await loadOwnerMetaMap(rows.map((l) => l.ownerId));
  return {
    listings: rows.map((l) => serializeListing(l, { ownerMeta: metaMap.get(Number(l.ownerId)) })),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function getListingDetails(listingPublicId, auth) {
  const listing = await PropertyListing.findOne({
    where: { publicId: listingPublicId },
    include: LISTING_INCLUDES,
  });
  if (!listing || listing.owner?.accountStatus !== "active") {
    throw AppError.notFound("Listing not found");
  }

  const isOwner = auth && Number(listing.ownerId) === Number(auth.userId);
  const isAdmin = auth && (auth.role === "admin" || auth.role === "super_admin");
  const isPublicVisible = listing.moderationStatus === "APPROVED" && listing.status === "AVAILABLE";

  if (!isPublicVisible && !isOwner && !isAdmin) {
    throw AppError.notFound("Listing not found");
  }

  const metaMap = await loadOwnerMetaMap([listing.ownerId]);
  return {
    listing: serializeListing(listing, {
      ownerMeta: metaMap.get(Number(listing.ownerId)),
      includeModeration: Boolean(isOwner || isAdmin),
    }),
  };
}

async function listMyListings(userId, q) {
  const { rows, count } = await PropertyListing.findAndCountAll({
    where: { ownerId: userId },
    include: LISTING_INCLUDES,
    distinct: true,
    order: SORTS.newest,
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const metaMap = await loadOwnerMetaMap([userId]);
  return {
    listings: rows.map((l) =>
      serializeListing(l, { ownerMeta: metaMap.get(Number(userId)), includeModeration: true }),
    ),
    pagination: buildPagination(q.page, q.limit, count),
  };
}

async function findManageableListing(listingPublicId, userId, role, transaction) {
  const listing = await PropertyListing.findOne({
    where: { publicId: listingPublicId },
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
  if (!listing) throw AppError.notFound("Listing not found");
  const isAdmin = role === "admin" || role === "super_admin";
  if (Number(listing.ownerId) !== Number(userId) && !isAdmin) {
    throw AppError.forbidden("You do not have permission to modify this listing");
  }
  return listing;
}

async function updateListing(userId, role, listingPublicId, input) {
  const updated = await sequelize.transaction(async (transaction) => {
    const listing = await findManageableListing(listingPublicId, userId, role, transaction);

    if (input.amenityIds !== undefined) {
      const amenityIds = [...new Set(input.amenityIds)];
      if (amenityIds.length) {
        const count = await PropertyAmenity.count({
          where: { id: { [Op.in]: amenityIds }, isActive: true },
          transaction,
        });
        if (count !== amenityIds.length) {
          throw AppError.unprocessable("Validation failed", [
            { field: "amenityIds", message: "One or more selected amenities are invalid or inactive" },
          ]);
        }
      }
      await PropertyListingAmenity.destroy({ where: { listingId: listing.id }, transaction });
      if (amenityIds.length) {
        await PropertyListingAmenity.bulkCreate(
          amenityIds.map((amenityId) => ({ listingId: listing.id, amenityId })),
          { transaction },
        );
      }
    }

    const fields = { ...input };
    delete fields.amenityIds;
    if (fields.city) fields.city = fields.city.trim().toLowerCase();
    if (fields.locality) fields.locality = fields.locality.trim().toLowerCase();

    await listing.update(fields, { transaction });
    return PropertyListing.findByPk(listing.id, { include: LISTING_INCLUDES, transaction });
  });

  const metaMap = await loadOwnerMetaMap([updated.ownerId]);
  return {
    listing: serializeListing(updated, { ownerMeta: metaMap.get(Number(updated.ownerId)), includeModeration: true }),
  };
}

async function deleteListing(userId, role, listingPublicId) {
  const listing = await findManageableListing(listingPublicId, userId, role);
  await listing.destroy();
}

async function addListingImage(userId, role, listingPublicId, file) {
  const listing = await findManageableListing(listingPublicId, userId, role);
  const currentCount = await PropertyListingImage.count({ where: { listingId: listing.id } });
  if (currentCount >= env.LISTING_MAX_IMAGES) {
    throw AppError.unprocessable("Validation failed", [
      { field: "image", message: `Maximum of ${env.LISTING_MAX_IMAGES} images allowed per listing` },
    ]);
  }

  const saved = await saveListingImageFile(file);
  try {
    const img = await PropertyListingImage.create({
      listingId: listing.id,
      imageUrl: saved.imageUrl,
      storageKey: saved.storageKey,
      displayOrder: currentCount,
    });
    await img.reload();
    return {
      image: {
        imageId: img.publicId,
        imageUrl: img.imageUrl,
        displayOrder: img.displayOrder,
      },
    };
  } catch (err) {
    await deleteListingImageFile(saved.storageKey);
    throw err;
  }
}

async function deleteListingImage(userId, role, listingPublicId, imagePublicId) {
  const listing = await findManageableListing(listingPublicId, userId, role);
  const img = await PropertyListingImage.findOne({
    where: { publicId: imagePublicId, listingId: listing.id },
  });
  if (!img) throw AppError.notFound("Image not found");
  const storageKey = img.storageKey;
  await img.destroy();
  await deleteListingImageFile(storageKey);
}

async function reorderListingImages(userId, role, listingPublicId, imageIds) {
  const listing = await findManageableListing(listingPublicId, userId, role);
  const existing = await PropertyListingImage.findAll({ where: { listingId: listing.id } });
  const byPublicId = new Map(existing.map((i) => [i.publicId, i]));
  for (const id of imageIds) {
    if (!byPublicId.has(id)) {
      throw AppError.unprocessable("Validation failed", [
        { field: "imageIds", message: "All imageIds must belong to this listing" },
      ]);
    }
  }

  await sequelize.transaction(async (transaction) => {
    for (let idx = 0; idx < imageIds.length; idx += 1) {
      await PropertyListingImage.update(
        { displayOrder: idx },
        { where: { publicId: imageIds[idx], listingId: listing.id }, transaction },
      );
    }
  });

  const updated = await PropertyListingImage.findAll({
    where: { listingId: listing.id },
    order: [["displayOrder", "ASC"], ["id", "ASC"]],
  });
  return {
    images: updated.map((i) => ({ imageId: i.publicId, imageUrl: i.imageUrl, displayOrder: i.displayOrder })),
  };
}

async function reportListing(userId, listingPublicId, input) {
  const listing = await PropertyListing.findOne({ where: { publicId: listingPublicId } });
  if (!listing) throw AppError.notFound("Listing not found");
  if (Number(listing.ownerId) === Number(userId)) {
    throw AppError.unprocessable("Validation failed", [{ field: "listingId", message: "You cannot report your own listing" }]);
  }

  const existing = await PropertyListingReport.findOne({
    where: { listingId: listing.id, reportedBy: userId },
  });
  if (existing) {
    throw AppError.conflict("You have already reported this listing");
  }

  const report = await PropertyListingReport.create({
    listingId: listing.id,
    reportedBy: userId,
    reason: input.reason,
    description: input.description,
  });
  await report.reload();

  return {
    report: {
      reportId: report.publicId,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    },
  };
}

async function enquireListing(userId, listingPublicId, input) {
  const listing = await PropertyListing.findOne({
    where: { publicId: listingPublicId, moderationStatus: "APPROVED", status: "AVAILABLE" },
    include: [{ model: User, as: "owner", attributes: ["id", "publicId", "fullName", "accountStatus"] }],
  });
  if (!listing || listing.owner?.accountStatus !== "active") {
    throw AppError.notFound("Listing not found");
  }
  if (Number(listing.ownerId) === Number(userId)) {
    throw AppError.unprocessable("Validation failed", [{ field: "listingId", message: "You cannot enquire about your own listing" }]);
  }
  if (await isBlockedEitherWay(userId, Number(listing.ownerId))) {
    throw AppError.notFound("Listing not found");
  }

  const [one, two] = canonicalPair(userId, Number(listing.ownerId));
  const match = await Match.findOne({ where: { userOneId: one, userTwoId: two, status: "active" } });
  const conv = match ? await Conversation.findOne({ where: { matchId: match.id } }) : null;

  const [enquiry, created] = await ListingEnquiry.findOrCreate({
    where: { listingId: listing.id, enquirerUserId: userId },
    defaults: {
      listingId: listing.id,
      enquirerUserId: userId,
      ownerUserId: listing.ownerId,
      message: input.message,
      matchConversationId: conv ? conv.id : null,
    },
  });
  await enquiry.reload();

  if (created) {
    const enquirer = await User.findByPk(userId, { attributes: ["fullName"] });
    const first = enquirer?.fullName?.trim().split(/\s+/)[0] || "Someone";
    await createNotification({
      userId: Number(listing.ownerId),
      recipientPublicId: listing.owner.publicId,
      type: "CHAT_ACTIVITY",
      title: `New enquiry for "${listing.title.slice(0, 40)}"`,
      body: `${first}: ${input.message.slice(0, 120)}`,
      referenceId: conv ? conv.publicId : listing.publicId,
    });
  }

  return {
    mode: conv ? "MATCH_CHAT" : "LISTING_ENQUIRY",
    conversationId: conv ? conv.publicId : null,
    enquiry: {
      enquiryId: enquiry.publicId,
      listingId: listing.publicId,
      message: enquiry.message,
      status: enquiry.status,
      createdAt: enquiry.createdAt.toISOString(),
    },
  };
}

exports.serializeListing = serializeListing;
exports.loadOwnerMetaMap = loadOwnerMetaMap;
exports.LISTING_INCLUDES = LISTING_INCLUDES;
exports.getActiveAmenities = getActiveAmenities;
exports.createListing = createListing;
exports.listPublicListings = listPublicListings;
exports.getListingDetails = getListingDetails;
exports.listMyListings = listMyListings;
exports.updateListing = updateListing;
exports.deleteListing = deleteListing;
exports.addListingImage = addListingImage;
exports.deleteListingImage = deleteListingImage;
exports.reorderListingImages = reorderListingImages;
exports.reportListing = reportListing;
exports.enquireListing = enquireListing;
