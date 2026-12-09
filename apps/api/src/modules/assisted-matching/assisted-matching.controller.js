"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const assistedMatchingService = require("./assisted-matching.service.js");

exports.createRequest = async (req, res) => {
  const request = await assistedMatchingService.createRequest(req.auth.userId, req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: "Assisted matching request submitted",
    data: { request },
  });
};

exports.listMyRequests = async (req, res) => {
  const data = await assistedMatchingService.listMyRequests(req.auth.userId, req.validatedQuery);
  sendSuccess(res, { message: "Assisted matching requests fetched successfully", data });
};

exports.respondToRequest = async (req, res) => {
  const data = await assistedMatchingService.respondToSuggestion(
    req.auth.userId,
    String(req.params.requestId),
    req.body.decision,
  );
  sendSuccess(res, { message: "Response recorded", data });
};
