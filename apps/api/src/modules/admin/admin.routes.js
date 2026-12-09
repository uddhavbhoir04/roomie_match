"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { requireRole } = require("../../middlewares/role.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const controller = require("./admin.controller.js");
const {
  amenityIdParams,
  assistedRequestIdParams,
  createAmenityBody,
  listAdminListingReportsQuery,
  listAdminListingsQuery,
  listAssistedMatchingRequestsQuery,
  listAuditLogsQuery,
  listReportsQuery,
  listUsersQuery,
  listVerificationsQuery,
  listingIdParams,
  moderateListingBody,
  reportIdParams,
  reviewVerificationBody,
  updateAmenityBody,
  updateAssistedMatchingRequestBody,
  updateListingReportStatusBody,
  updateReportStatusBody,
  updateUserStatusBody,
  userIdParams,
  verificationIdParams,
} = require("./admin.validator.js");

const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("admin", "super_admin"));

// Verifications
adminRouter.get("/verifications", validate({ query: listVerificationsQuery }), controller.listVerifications);
adminRouter.get("/verifications/:verificationId", validate({ params: verificationIdParams }), controller.getVerification);
adminRouter.get(
  "/verifications/:verificationId/document",
  validate({ params: verificationIdParams }),
  controller.getVerificationDocument,
);
adminRouter.patch(
  "/verifications/:verificationId/review",
  validate({ params: verificationIdParams, body: reviewVerificationBody }),
  controller.reviewVerification,
);

// Reports
adminRouter.get("/reports", validate({ query: listReportsQuery }), controller.listReports);
adminRouter.get("/reports/:reportId", validate({ params: reportIdParams }), controller.getReport);
adminRouter.patch(
  "/reports/:reportId/status",
  validate({ params: reportIdParams, body: updateReportStatusBody }),
  controller.updateReportStatus,
);

// Users
adminRouter.get("/users", validate({ query: listUsersQuery }), controller.listUsers);
adminRouter.get("/users/:userId", validate({ params: userIdParams }), controller.getUser);
adminRouter.patch(
  "/users/:userId/status",
  validate({ params: userIdParams, body: updateUserStatusBody }),
  controller.updateUserStatus,
);

// Audit logs
adminRouter.get("/audit-logs", validate({ query: listAuditLogsQuery }), controller.listAuditLogs);

// Listings moderation & amenities
adminRouter.get("/listings", validate({ query: listAdminListingsQuery }), controller.listAdminListings);
adminRouter.get("/listings/:listingId", validate({ params: listingIdParams }), controller.getAdminListing);
adminRouter.patch(
  "/listings/:listingId/moderation",
  validate({ params: listingIdParams, body: moderateListingBody }),
  controller.moderateListing,
);
adminRouter.get("/listing-reports", validate({ query: listAdminListingReportsQuery }), controller.listAdminListingReports);
adminRouter.patch(
  "/listing-reports/:reportId/status",
  validate({ params: reportIdParams, body: updateListingReportStatusBody }),
  controller.updateAdminListingReportStatus,
);
adminRouter.post("/amenities", validate({ body: createAmenityBody }), controller.createAmenity);
adminRouter.patch(
  "/amenities/:amenityId",
  validate({ params: amenityIdParams, body: updateAmenityBody }),
  controller.updateAmenity,
);

// Assisted matching
adminRouter.get(
  "/assisted-matching/requests",
  validate({ query: listAssistedMatchingRequestsQuery }),
  controller.listAssistedMatchingRequests,
);
adminRouter.get(
  "/assisted-matching/requests/:requestId",
  validate({ params: assistedRequestIdParams }),
  controller.getAssistedMatchingRequest,
);
adminRouter.patch(
  "/assisted-matching/requests/:requestId",
  validate({ params: assistedRequestIdParams, body: updateAssistedMatchingRequestBody }),
  controller.updateAssistedMatchingRequest,
);

exports.adminRouter = adminRouter;
