"use strict";
const { Router } = require("express");
const { Op } = require("sequelize");
const { z } = require("zod");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { discoveryActionLimiter } = require("../../middlewares/rate-limit.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const { PropertyListing, SavedPropertyListing, User } = require("../../models/index.js");
const { sendSuccess } = require("../../utils/api-response.js");
const { AppError } = require("../../utils/app-error.js");
const { buildPagination, offsetOf, paginationQuery } = require("../../utils/pagination.js");
const { LISTING_INCLUDES, loadOwnerMetaMap, serializeListing } = require("../listings/listings.service.js");
const { listingIdParams } = require("../listings/listings.validator.js");

const listSavedQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const savedListingsRouter = Router();
savedListingsRouter.use(requireAuth);

savedListingsRouter.get("/", validate({ query: listSavedQuery }), async (req, res) => {
  const q = req.validatedQuery;
  const userId = req.auth.userId;
  const { rows, count } = await SavedPropertyListing.findAndCountAll({
    where: { userId },
    order: [["createdAt", "DESC"], ["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });

  const listingIds = rows.map((r) => r.listingId);
  const listings = listingIds.length
    ? await PropertyListing.findAll({
        where: {
          id: { [Op.in]: listingIds },
          moderationStatus: "APPROVED",
          status: "AVAILABLE",
        },
        include: [
          ...LISTING_INCLUDES.slice(0, 2),
          {
            model: User,
            as: "owner",
            where: { accountStatus: "active" },
            attributes: ["id", "publicId", "fullName", "accountStatus"],
          },
        ],
      })
    : [];
  const byId = new Map(listings.map((l) => [Number(l.id), l]));
  const metaMap = await loadOwnerMetaMap(listings.map((l) => l.ownerId));

  const items = rows.flatMap((r) => {
    const listing = byId.get(Number(r.listingId));
    if (!listing) return [];
    return [
      {
        savedAt: r.createdAt.toISOString(),
        listing: serializeListing(listing, { ownerMeta: metaMap.get(Number(listing.ownerId)) }),
      },
    ];
  });

  sendSuccess(res, {
    message: "Saved listings fetched successfully",
    data: { savedListings: items, pagination: buildPagination(q.page, q.limit, count) },
  });
});

savedListingsRouter.post("/:listingId", discoveryActionLimiter, validate({ params: listingIdParams }), async (req, res) => {
  const userId = req.auth.userId;
  const listing = await PropertyListing.findOne({
    where: { publicId: String(req.params.listingId), moderationStatus: "APPROVED", status: "AVAILABLE" },
    include: LISTING_INCLUDES,
  });
  if (!listing || listing.owner?.accountStatus !== "active") {
    throw AppError.notFound("Listing not found");
  }
  if (Number(listing.ownerId) === Number(userId)) {
    throw AppError.unprocessable("Validation failed", [
      { field: "listingId", message: "You cannot save your own listing" },
    ]);
  }

  const [saved, created] = await SavedPropertyListing.findOrCreate({
    where: { userId, listingId: listing.id },
    defaults: { userId, listingId: listing.id },
  });
  await saved.reload();
  const metaMap = await loadOwnerMetaMap([listing.ownerId]);

  sendSuccess(res, {
    status: created ? 201 : 200,
    message: created ? "Listing saved" : "Listing already saved",
    data: {
      savedAt: saved.createdAt.toISOString(),
      listing: serializeListing(listing, { ownerMeta: metaMap.get(Number(listing.ownerId)) }),
    },
  });
});

savedListingsRouter.delete("/:listingId", validate({ params: listingIdParams }), async (req, res) => {
  const listing = await PropertyListing.findOne({
    where: { publicId: String(req.params.listingId) },
    attributes: ["id"],
  });
  const removed = listing
    ? await SavedPropertyListing.destroy({ where: { userId: req.auth.userId, listingId: listing.id } })
    : 0;
  if (!removed) throw AppError.notFound("Saved listing not found");
  sendSuccess(res, { message: "Listing removed from saved" });
});

exports.savedListingsRouter = savedListingsRouter;
