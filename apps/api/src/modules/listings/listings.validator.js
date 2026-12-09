"use strict";
const { z } = require("zod");
const { paginationQuery } = require("../../utils/pagination.js");
const {
  FURNISHING_STATUSES,
  LISTING_STATUSES,
  LISTING_TYPES,
  OCCUPANCY_TYPES,
  PREFERRED_TENANT_GENDERS,
  PROPERTY_TYPES,
} = require("../../models/property-listing.js");
const { LISTING_REPORT_REASONS } = require("../../models/property-listing-report.js");

exports.listingIdParams = z.object({
  listingId: z.string().uuid("listingId must be a valid UUID"),
});

exports.listingImageParams = z.object({
  listingId: z.string().uuid("listingId must be a valid UUID"),
  imageId: z.string().uuid("imageId must be a valid UUID"),
});

exports.createListingSchema = z.strictObject({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(150),
  description: z.string().trim().min(15, "Description must be at least 15 characters").max(3000),
  listingType: z.enum(LISTING_TYPES),
  propertyType: z.enum(PROPERTY_TYPES),
  city: z.string().trim().min(2).max(40),
  locality: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(255),
  latitude: z.coerce.number().min(-90).max(90).nullish(),
  longitude: z.coerce.number().min(-180).max(180).nullish(),
  monthlyRent: z.coerce.number().int().min(1, "monthlyRent must be greater than 0").max(1_000_000),
  securityDeposit: z.coerce.number().int().min(0, "securityDeposit cannot be negative").max(10_000_000).default(0),
  maintenanceCharges: z.coerce.number().int().min(0, "maintenanceCharges cannot be negative").max(500_000).nullish(),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "availableFrom must be YYYY-MM-DD"),
  totalBedrooms: z.coerce.number().int().min(1).max(20).default(1),
  totalBathrooms: z.coerce.number().int().min(1).max(20).default(1),
  furnishingStatus: z.enum(FURNISHING_STATUSES),
  preferredTenantGender: z.enum(PREFERRED_TENANT_GENDERS).default("ANY"),
  occupancyType: z.enum(OCCUPANCY_TYPES).default("SHARED"),
  amenityIds: z.array(z.coerce.number().int().positive()).max(30).default([]),
});

exports.updateListingSchema = exports.createListingSchema
  .partial()
  .extend({
    status: z.enum(LISTING_STATUSES).optional(),
  })
  .strict();

exports.listListingsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sortBy: z.enum(["newest", "rent_asc", "rent_desc", "available_from"]).default("newest"),
  city: z.string().trim().max(40).optional(),
  locality: z.string().trim().max(60).optional(),
  minRent: z.coerce.number().int().min(0).optional(),
  maxRent: z.coerce.number().int().min(0).optional(),
  listingType: z.enum(LISTING_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  furnishingStatus: z.enum(FURNISHING_STATUSES).optional(),
  occupancyType: z.enum(OCCUPANCY_TYPES).optional(),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  amenities: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (!v) return [];
      const arr = Array.isArray(v) ? v : v.split(",");
      return arr.map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n > 0);
    }),
});

exports.myListingsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

exports.reorderImagesSchema = z.strictObject({
  imageIds: z.array(z.string().uuid()).min(1).max(20),
});

exports.reportListingSchema = z.strictObject({
  reason: z.enum(LISTING_REPORT_REASONS),
  description: z.string().trim().min(10, "Please provide at least 10 characters").max(2000),
});

exports.enquireListingSchema = z.strictObject({
  message: z.string().trim().min(5, "Message must be at least 5 characters").max(2000),
});
