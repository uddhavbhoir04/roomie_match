"use strict";
const { sendSuccess } = require("../../utils/api-response.js");
const service = require("./verification.service.js");

exports.getMyVerification = async (req, res) => {
  const data = await service.getMyVerification(req.auth.userId);
  sendSuccess(res, { message: "Verification status fetched successfully", data });
};

exports.submitVerification = async (req, res) => {
  const data = await service.submitVerification(req.auth.userId, req.body, req.file);
  sendSuccess(res, { status: 201, message: "Verification document submitted for review", data });
};

exports.resubmitVerification = async (req, res) => {
  const data = await service.resubmitVerification(req.auth.userId, req.body, req.file);
  sendSuccess(res, { status: 201, message: "Verification document resubmitted for review", data });
};
