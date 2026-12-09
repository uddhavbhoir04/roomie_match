"use strict";
const { Router } = require("express");
const { optionalAuth, requireAuth } = require("../../middlewares/auth.middleware.js");
const { discoveryActionLimiter } = require("../../middlewares/rate-limit.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const { listingImageUploadMiddleware } = require("../../utils/file-storage.js");
const controller = require("./listings.controller.js");
const {
  createListingSchema,
  enquireListingSchema,
  listingIdParams,
  listingImageParams,
  listListingsQuery,
  myListingsQuery,
  reorderImagesSchema,
  reportListingSchema,
  updateListingSchema,
} = require("./listings.validator.js");

const listingsRouter = Router();

// Static/named paths before /:listingId
listingsRouter.get("/amenities", controller.getAmenities);
listingsRouter.get("/images/:filename", controller.serveListingImage);
listingsRouter.get("/my-listings", requireAuth, validate({ query: myListingsQuery }), controller.listMyListings);

// Public search & detail
listingsRouter.get("/", validate({ query: listListingsQuery }), controller.listPublicListings);
listingsRouter.get("/:listingId", optionalAuth, validate({ params: listingIdParams }), controller.getListingDetails);

// Authenticated owner/admin CRUD
listingsRouter.post("/", requireAuth, validate({ body: createListingSchema }), controller.createListing);
listingsRouter.put(
  "/:listingId",
  requireAuth,
  validate({ params: listingIdParams, body: updateListingSchema }),
  controller.updateListing,
);
listingsRouter.delete("/:listingId", requireAuth, validate({ params: listingIdParams }), controller.deleteListing);

// Images
listingsRouter.post(
  "/:listingId/images",
  requireAuth,
  discoveryActionLimiter,
  validate({ params: listingIdParams }),
  listingImageUploadMiddleware("image"),
  controller.addListingImage,
);
listingsRouter.delete(
  "/:listingId/images/:imageId",
  requireAuth,
  validate({ params: listingImageParams }),
  controller.deleteListingImage,
);
listingsRouter.patch(
  "/:listingId/images/reorder",
  requireAuth,
  validate({ params: listingIdParams, body: reorderImagesSchema }),
  controller.reorderListingImages,
);

// Reports & enquiries
listingsRouter.post(
  "/:listingId/report",
  requireAuth,
  discoveryActionLimiter,
  validate({ params: listingIdParams, body: reportListingSchema }),
  controller.reportListing,
);
listingsRouter.post(
  "/:listingId/enquire",
  requireAuth,
  discoveryActionLimiter,
  validate({ params: listingIdParams, body: enquireListingSchema }),
  controller.enquireListing,
);

exports.listingsRouter = listingsRouter;
