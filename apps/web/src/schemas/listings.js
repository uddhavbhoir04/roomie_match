import { z } from "zod";
import { paginationSchema } from "./matching";

export const LISTING_TYPES = ["ROOM", "SHARED_ROOM", "PRIVATE_ROOM", "ENTIRE_FLAT", "FLAT_SHARE"];
export const PROPERTY_TYPES = ["APARTMENT", "INDEPENDENT_HOUSE", "PG", "HOSTEL", "OTHER"];
export const FURNISHING_STATUSES = ["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"];
export const OCCUPANCY_TYPES = ["SINGLE", "SHARED", "ANY"];
export const PREFERRED_TENANT_GENDERS = ["ANY", "FEMALE", "MALE"];
export const LISTING_REPORT_REASONS = [
  "FAKE_LISTING",
  "INCORRECT_PRICE",
  "SCAM",
  "INAPPROPRIATE_CONTENT",
  "DUPLICATE_LISTING",
  "OTHER",
];

export const amenitySchema = z.object({
  id: z.number(),
  name: z.string(),
  icon: z.string().nullable().optional(),
});

export const listingImageSchema = z.object({
  imageId: z.string(),
  imageUrl: z.string(),
  displayOrder: z.number(),
});

export const listingOwnerSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  profileImage: z.string().nullable(),
  isIdentityVerified: z.boolean().optional(),
});

export const listingSchema = z.object({
  listingId: z.string(),
  title: z.string(),
  description: z.string(),
  listingType: z.enum(LISTING_TYPES),
  propertyType: z.enum(PROPERTY_TYPES),
  city: z.string(),
  locality: z.string(),
  address: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  monthlyRent: z.number(),
  securityDeposit: z.number(),
  maintenanceCharges: z.number().nullable(),
  currency: z.literal("INR"),
  availableFrom: z.string(),
  totalBedrooms: z.number(),
  totalBathrooms: z.number(),
  furnishingStatus: z.enum(FURNISHING_STATUSES),
  preferredTenantGender: z.enum(PREFERRED_TENANT_GENDERS),
  occupancyType: z.enum(OCCUPANCY_TYPES),
  status: z.enum(["AVAILABLE", "OCCUPIED", "INACTIVE"]),
  moderationStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  moderationReason: z.string().nullable().optional(),
  moderatedAt: z.string().nullable().optional(),
  images: z.array(listingImageSchema),
  amenities: z.array(amenitySchema),
  owner: listingOwnerSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const listingsResponseSchema = z.object({
  listings: z.array(listingSchema),
  pagination: paginationSchema,
});

export const listingDetailResponseSchema = z.object({
  listing: listingSchema,
});

export const amenitiesResponseSchema = z.object({
  amenities: z.array(amenitySchema),
});

export const uploadImageResponseSchema = z.object({
  image: listingImageSchema,
});

export const savedListingsResponseSchema = z.object({
  savedListings: z.array(
    z.object({
      savedAt: z.string(),
      listing: listingSchema,
    }),
  ),
  pagination: paginationSchema,
});

export const enquireResponseSchema = z.object({
  mode: z.enum(["MATCH_CHAT", "LISTING_ENQUIRY"]),
  conversationId: z.string().nullable(),
  enquiry: z.object({
    enquiryId: z.string(),
    listingId: z.string(),
    message: z.string(),
    status: z.string(),
    createdAt: z.string(),
  }),
});

export const listingReportResponseSchema = z.object({
  report: z.object({
    reportId: z.string(),
    reason: z.string(),
    status: z.string(),
    createdAt: z.string(),
  }),
});

export const adminListingReportsResponseSchema = z.object({
  reports: z.array(
    z.object({
      reportId: z.string(),
      reason: z.string(),
      description: z.string(),
      status: z.string(),
      resolutionNotes: z.string().nullable(),
      reviewedAt: z.string().nullable(),
      createdAt: z.string(),
      listing: z.object({ listingId: z.string(), title: z.string() }).nullable(),
      reporter: z.object({ userId: z.string(), fullName: z.string() }).nullable(),
      reviewedBy: z.object({ userId: z.string(), fullName: z.string() }).nullable(),
    }),
  ),
  pagination: paginationSchema,
});
