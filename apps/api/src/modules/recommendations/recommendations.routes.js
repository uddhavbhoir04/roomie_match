"use strict";
const { Router } = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware.js");
const { validate } = require("../../middlewares/validate.middleware.js");
const controller = require("./recommendations.controller.js");
const {
  feedbackBody,
  recommendationsQuery,
  userIdParams,
} = require("./recommendations.validator.js");

const recommendationsRouter = Router();

recommendationsRouter.use(requireAuth);

recommendationsRouter.get(
  "/",
  validate({ query: recommendationsQuery }),
  controller.listRecommendations,
);
recommendationsRouter.get(
  "/:userId/compatibility",
  validate({ params: userIdParams }),
  controller.getCompatibility,
);
recommendationsRouter.post(
  "/feedback",
  validate({ body: feedbackBody }),
  controller.postFeedback,
);

exports.recommendationsRouter = recommendationsRouter;
