"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const { resolveListingImagePath } = require("../../utils/file-storage.js");
const service = require("./listings.service.js");

exports.getAmenities = async (_req, res) => {
  const data = await service.getActiveAmenities();
  sendSuccess(res, { message: "Amenities fetched successfully", data });
};

exports.serveListingImage = (req, res) => {
  const filePath = resolveListingImagePath(String(req.params.filename));
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(filePath);
};

exports.listPublicListings = async (req, res) => {
  const data = await service.listPublicListings(req.validatedQuery);
  sendSuccess(res, { message: "Listings fetched successfully", data });
};

exports.listMyListings = async (req, res) => {
  const data = await service.listMyListings(req.auth.userId, req.validatedQuery);
  sendSuccess(res, { message: "Your listings fetched successfully", data });
};

exports.getListingDetails = async (req, res) => {
  const data = await service.getListingDetails(String(req.params.listingId), req.auth);
  sendSuccess(res, { message: "Listing fetched successfully", data });
};

exports.createListing = async (req, res) => {
  const data = await service.createListing(req.auth.userId, req.body);
  sendSuccess(res, { status: 201, message: "Listing created and submitted for moderation", data });
};

exports.updateListing = async (req, res) => {
  const data = await service.updateListing(
    req.auth.userId,
    req.auth.role,
    String(req.params.listingId),
    req.body,
  );
  sendSuccess(res, { message: "Listing updated successfully", data });
};

exports.deleteListing = async (req, res) => {
  await service.deleteListing(req.auth.userId, req.auth.role, String(req.params.listingId));
  sendSuccess(res, { message: "Listing deleted successfully" });
};

exports.addListingImage = async (req, res) => {
  const data = await service.addListingImage(
    req.auth.userId,
    req.auth.role,
    String(req.params.listingId),
    req.file,
  );
  sendSuccess(res, { status: 201, message: "Listing image uploaded successfully", data });
};

exports.deleteListingImage = async (req, res) => {
  await service.deleteListingImage(
    req.auth.userId,
    req.auth.role,
    String(req.params.listingId),
    String(req.params.imageId),
  );
  sendSuccess(res, { message: "Listing image removed successfully" });
};

exports.reorderListingImages = async (req, res) => {
  const data = await service.reorderListingImages(
    req.auth.userId,
    req.auth.role,
    String(req.params.listingId),
    req.body.imageIds,
  );
  sendSuccess(res, { message: "Listing images reordered successfully", data });
};

exports.reportListing = async (req, res) => {
  const data = await service.reportListing(req.auth.userId, String(req.params.listingId), req.body);
  sendSuccess(res, { status: 201, message: "Listing report submitted", data });
};

exports.enquireListing = async (req, res) => {
  const data = await service.enquireListing(req.auth.userId, String(req.params.listingId), req.body);
  sendSuccess(res, { status: 201, message: "Enquiry sent to listing owner", data });
};
