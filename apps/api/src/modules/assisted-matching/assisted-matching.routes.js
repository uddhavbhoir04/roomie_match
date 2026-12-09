"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const controller = require("./assisted-matching.controller.js");
const {
  createAssistedRequestBody,
  listMyAssistedRequestsQuery,
  requestIdParams,
  respondAssistedRequestBody,
} = require("./assisted-matching.validator.js");

const assistedMatchingRouter = Router();

assistedMatchingRouter.use(requireAuth);

assistedMatchingRouter.post(
  "/requests",
  validate({ body: createAssistedRequestBody }),
  controller.createRequest,
);
assistedMatchingRouter.get(
  "/requests/me",
  validate({ query: listMyAssistedRequestsQuery }),
  controller.listMyRequests,
);
assistedMatchingRouter.post(
  "/requests/:requestId/respond",
  validate({ params: requestIdParams, body: respondAssistedRequestBody }),
  controller.respondToRequest,
);

exports.assistedMatchingRouter = assistedMatchingRouter;
