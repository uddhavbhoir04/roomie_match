"use strict";
const { Op } = require("sequelize");
const {
  PropertyAmenity,
  PropertyListing,
  PropertyListingAmenity,
  User,
  sequelize,
} = require("../../models/index.js");

const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const DEMO_LISTINGS = [
  {
    ownerEmail: "kabir.demo@example.com",
    title: "Quiet Private Room in 2BHK near Hiranandani Estate, Thane",
    description:
      "Bright, airy private bedroom with attached balcony in a calm, tidy 2BHK flat. Ideal for a working professional who values quiet weekday evenings and clean shared spaces.",
    listingType: "PRIVATE_ROOM",
    propertyType: "APARTMENT",
    city: "mumbai",
    locality: "thane",
    address: "Hiranandani Estate, Ghodbunder Road, Thane West",
    latitude: 19.2542,
    longitude: 72.9822,
    monthlyRent: 13500,
    securityDeposit: 30000,
    maintenanceCharges: 1500,
    availableInDays: 10,
    totalBedrooms: 2,
    totalBathrooms: 2,
    furnishingStatus: "SEMI_FURNISHED",
    preferredTenantGender: "MALE",
    occupancyType: "SINGLE",
    status: "AVAILABLE",
    moderationStatus: "APPROVED",
    amenities: ["WIFI", "WASHING_MACHINE", "REFRIGERATOR", "SECURITY", "KITCHEN"],
  },
  {
    ownerEmail: "arjun.demo@example.com",
    title: "Furnished Master Room in Lake-View 3BHK, Powai",
    description:
      "Spacious furnished bedroom in a lively 3BHK apartment overlooking Powai Lake. Walking distance to tech parks and cafes, with full kitchen and housekeeping.",
    listingType: "PRIVATE_ROOM",
    propertyType: "APARTMENT",
    city: "mumbai",
    locality: "powai",
    address: "Hiranandani Gardens, Powai, Mumbai",
    latitude: 19.1197,
    longitude: 72.9051,
    monthlyRent: 24000,
    securityDeposit: 50000,
    maintenanceCharges: 2000,
    availableInDays: 7,
    totalBedrooms: 3,
    totalBathrooms: 3,
    furnishingStatus: "FURNISHED",
    preferredTenantGender: "ANY",
    occupancyType: "SINGLE",
    status: "AVAILABLE",
    moderationStatus: "APPROVED",
    amenities: ["WIFI", "AIR_CONDITIONING", "GYM", "LIFT", "HOUSEKEEPING", "POWER_BACKUP"],
  },
  {
    ownerEmail: "rohan.demo@example.com",
    title: "Cozy Flatshare Room near Andheri West Metro",
    description:
      "Well-connected 2BHK flatshare 5 minutes from DN Nagar Metro station. Hybrid-work friendly setup with high-speed WiFi and modular kitchen.",
    listingType: "FLAT_SHARE",
    propertyType: "APARTMENT",
    city: "mumbai",
    locality: "andheri",
    address: "Link Road, Andheri West, Mumbai",
    latitude: 19.1364,
    longitude: 72.8296,
    monthlyRent: 17500,
    securityDeposit: 35000,
    maintenanceCharges: 1000,
    availableInDays: 14,
    totalBedrooms: 2,
    totalBathrooms: 2,
    furnishingStatus: "FURNISHED",
    preferredTenantGender: "ANY",
    occupancyType: "SINGLE",
    status: "AVAILABLE",
    moderationStatus: "APPROVED",
    amenities: ["WIFI", "AIR_CONDITIONING", "WASHING_MACHINE", "REFRIGERATOR", "KITCHEN"],
  },
  {
    ownerEmail: "aanya.demo@example.com",
    title: "Sunlit Vegetarian-Friendly Room in Bandra West",
    description:
      "Peaceful 2BHK flat with lots of indoor plants and morning sunlight. Looking for a clean, considerate female flatmate for a long-term stay.",
    listingType: "PRIVATE_ROOM",
    propertyType: "APARTMENT",
    city: "mumbai",
    locality: "bandra",
    address: "Pali Hill Road, Bandra West, Mumbai",
    latitude: 19.0607,
    longitude: 72.8267,
    monthlyRent: 22000,
    securityDeposit: 45000,
    maintenanceCharges: 1500,
    availableInDays: 20,
    totalBedrooms: 2,
    totalBathrooms: 2,
    furnishingStatus: "FURNISHED",
    preferredTenantGender: "FEMALE",
    occupancyType: "SINGLE",
    status: "AVAILABLE",
    moderationStatus: "APPROVED",
    amenities: ["WIFI", "BALCONY", "WASHING_MACHINE", "WATER_SUPPLY", "KITCHEN", "SECURITY"],
  },
  {
    ownerEmail: "sana.demo@example.com",
    title: "Shared Twin Room near Vashi Station, Navi Mumbai",
    description:
      "Student-friendly twin-sharing room close to Vashi railway station and malls. Includes WiFi, refrigerator, and regular housekeeping.",
    listingType: "SHARED_ROOM",
    propertyType: "PG",
    city: "mumbai",
    locality: "navi-mumbai",
    address: "Sector 17, Vashi, Navi Mumbai",
    latitude: 19.0748,
    longitude: 72.9978,
    monthlyRent: 11000,
    securityDeposit: 20000,
    maintenanceCharges: 500,
    availableInDays: 5,
    totalBedrooms: 2,
    totalBathrooms: 2,
    furnishingStatus: "FURNISHED",
    preferredTenantGender: "FEMALE",
    occupancyType: "SHARED",
    status: "AVAILABLE",
    moderationStatus: "PENDING",
    amenities: ["WIFI", "REFRIGERATOR", "HOUSEKEEPING", "WATER_SUPPLY"],
  },
];

exports.demoListingsSeeder = {
  async up() {
    const emails = DEMO_LISTINGS.map((d) => d.ownerEmail);
    const users = await User.findAll({
      where: { email: { [Op.in]: emails } },
      attributes: ["id", "email"],
    });
    const userByEmail = new Map(users.map((u) => [u.email, u.id]));
    const amenities = await PropertyAmenity.findAll({ attributes: ["id", "name"] });
    const amenityByName = new Map(amenities.map((a) => [a.name, a.id]));

    await sequelize.transaction(async (transaction) => {
      for (const item of DEMO_LISTINGS) {
        const ownerId = userByEmail.get(item.ownerEmail);
        if (!ownerId) continue;

        const existing = await PropertyListing.findOne({
          where: { ownerId, title: item.title },
          transaction,
        });
        if (existing) continue;

        const listing = await PropertyListing.create(
          {
            ownerId,
            title: item.title,
            description: item.description,
            listingType: item.listingType,
            propertyType: item.propertyType,
            city: item.city,
            locality: item.locality,
            address: item.address,
            latitude: item.latitude,
            longitude: item.longitude,
            monthlyRent: item.monthlyRent,
            securityDeposit: item.securityDeposit,
            maintenanceCharges: item.maintenanceCharges,
            availableFrom: inDays(item.availableInDays),
            totalBedrooms: item.totalBedrooms,
            totalBathrooms: item.totalBathrooms,
            furnishingStatus: item.furnishingStatus,
            preferredTenantGender: item.preferredTenantGender,
            occupancyType: item.occupancyType,
            status: item.status,
            moderationStatus: item.moderationStatus,
            moderatedAt: item.moderationStatus === "APPROVED" ? new Date() : null,
          },
          { transaction },
        );

        const amenityIds = item.amenities
          .map((name) => amenityByName.get(name))
          .filter(Boolean);
        if (amenityIds.length > 0) {
          await PropertyListingAmenity.bulkCreate(
            amenityIds.map((amenityId) => ({ listingId: listing.id, amenityId })),
            { transaction, ignoreDuplicates: true },
          );
        }
      }
    });
  },

  async down() {
    const titles = DEMO_LISTINGS.map((d) => d.title);
    await PropertyListing.destroy({
      where: { title: { [Op.in]: titles } },
      force: true,
    });
  },
};
