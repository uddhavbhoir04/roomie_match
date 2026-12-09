"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const recommendationsService = require("./recommendations.service.js");

exports.listRecommendations = async (req, res) => {
  const data = await recommendationsService.getRecommendations(req.auth.userId, req.validatedQuery);
  sendSuccess(res, { message: "Recommendations fetched successfully", data });
};

exports.getCompatibility = async (req, res) => {
  const data = await recommendationsService.getCompatibilityDetails(
    req.auth.userId,
    String(req.params.userId),
  );
  sendSuccess(res, { message: "Compatibility details fetched successfully", data });
};

exports.postFeedback = async (req, res) => {
  const data = await recommendationsService.submitFeedback(req.auth.userId, req.body);
  sendSuccess(res, { message: "Recommendation feedback recorded", data });
};
