"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { discoveryActionLimiter } = require("../../middlewares/rate-limit.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const { verificationUploadMiddleware } = require("../../utils/file-storage.js");
const controller = require("./verification.controller.js");
const { submitVerificationSchema } = require("./verification.validator.js");

const verificationRouter = Router();

verificationRouter.use(requireAuth);

verificationRouter.get("/me", controller.getMyVerification);
verificationRouter.post(
  "/submit",
  discoveryActionLimiter,
  verificationUploadMiddleware("document"),
  validate({ body: submitVerificationSchema }),
  controller.submitVerification,
);
verificationRouter.post(
  "/resubmit",
  discoveryActionLimiter,
  verificationUploadMiddleware("document"),
  validate({ body: submitVerificationSchema }),
  controller.resubmitVerification,
);

exports.verificationRouter = verificationRouter;
