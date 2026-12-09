"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const service = require("./admin.service.js");

exports.listVerifications = async (req, res) => {
  const data = await service.listVerifications(req.validatedQuery);
  sendSuccess(res, { message: "Verifications fetched successfully", data });
};

exports.getVerification = async (req, res) => {
  const data = await service.getVerification(String(req.params.verificationId));
  sendSuccess(res, { message: "Verification fetched successfully", data });
};

exports.getVerificationDocument = async (req, res) => {
  const { filePath, mimeType } = await service.getVerificationDocument(
    req.auth.userId,
    String(req.params.verificationId),
  );
  res.setHeader("Content-Type", mimeType);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(filePath);
};

exports.reviewVerification = async (req, res) => {
  const data = await service.reviewVerification(
    req.auth.userId,
    String(req.params.verificationId),
    req.body,
  );
  sendSuccess(res, { message: "Verification reviewed successfully", data });
};

exports.listReports = async (req, res) => {
  const data = await service.listReports(req.validatedQuery);
  sendSuccess(res, { message: "Reports fetched successfully", data });
};

exports.getReport = async (req, res) => {
  const data = await service.getReport(String(req.params.reportId));
  sendSuccess(res, { message: "Report fetched successfully", data });
};

exports.updateReportStatus = async (req, res) => {
  const data = await service.updateReportStatus(
    req.auth.userId,
    String(req.params.reportId),
    req.body,
  );
  sendSuccess(res, { message: "Report status updated successfully", data });
};

exports.listUsers = async (req, res) => {
  const data = await service.listUsers(req.validatedQuery);
  sendSuccess(res, { message: "Users fetched successfully", data });
};

exports.getUser = async (req, res) => {
  const data = await service.getUser(String(req.params.userId));
  sendSuccess(res, { message: "User fetched successfully", data });
};

exports.updateUserStatus = async (req, res) => {
  const data = await service.updateUserStatus(
    req.auth.userId,
    req.auth.role,
    String(req.params.userId),
    req.body,
  );
  sendSuccess(res, { message: "User status updated successfully", data });
};

exports.listAuditLogs = async (req, res) => {
  const data = await service.listAuditLogs(req.validatedQuery);
  sendSuccess(res, { message: "Audit logs fetched successfully", data });
};

exports.listAdminListings = async (req, res) => {
  const data = await service.listAdminListings(req.validatedQuery);
  sendSuccess(res, { message: "Admin listings fetched successfully", data });
};

exports.getAdminListing = async (req, res) => {
  const data = await service.getAdminListing(String(req.params.listingId));
  sendSuccess(res, { message: "Admin listing fetched successfully", data });
};

exports.moderateListing = async (req, res) => {
  const data = await service.moderateListing(req.auth.userId, String(req.params.listingId), req.body);
  sendSuccess(res, { message: "Listing moderation updated", data });
};

exports.listAdminListingReports = async (req, res) => {
  const data = await service.listAdminListingReports(req.validatedQuery);
  sendSuccess(res, { message: "Listing reports fetched successfully", data });
};

exports.updateAdminListingReportStatus = async (req, res) => {
  const data = await service.updateAdminListingReportStatus(
    req.auth.userId,
    String(req.params.reportId),
    req.body,
  );
  sendSuccess(res, { message: "Listing report status updated", data });
};

exports.createAmenity = async (req, res) => {
  const data = await service.createAmenity(req.auth.userId, req.body);
  sendSuccess(res, { status: 201, message: "Amenity created", data });
};

exports.updateAmenity = async (req, res) => {
  const data = await service.updateAmenity(req.auth.userId, Number(req.params.amenityId), req.body);
  sendSuccess(res, { message: "Amenity updated", data });
};

exports.listAssistedMatchingRequests = async (req, res) => {
  const data = await service.listAssistedMatchingRequests(req.validatedQuery);
  sendSuccess(res, { message: "Assisted matching requests fetched successfully", data });
};

exports.getAssistedMatchingRequest = async (req, res) => {
  const data = await service.getAssistedMatchingRequest(String(req.params.requestId));
  sendSuccess(res, { message: "Assisted matching request fetched successfully", data });
};

exports.updateAssistedMatchingRequest = async (req, res) => {
  const data = await service.updateAssistedMatchingRequest(
    req.auth.userId,
    String(req.params.requestId),
    req.body,
  );
  sendSuccess(res, { message: "Assisted matching request updated", data });
};
