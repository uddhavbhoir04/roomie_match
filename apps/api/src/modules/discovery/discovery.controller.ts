import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as discoveryService from "./discovery.service.js";
import type { DiscoveryActionInput, DiscoveryQuery } from "./discovery.validator.js";

export const getDiscovery: RequestHandler = async (req, res) => {
  const data = await discoveryService.discover(req.auth!.userId, req.validatedQuery as DiscoveryQuery);
  sendSuccess(res, { message: "Discovery profiles fetched successfully", data });
};

export const getDiscoveryProfile: RequestHandler = async (req, res) => {
  const data = await discoveryService.viewProfile(req.auth!.userId, String(req.params.userId));
  sendSuccess(res, { message: "Profile fetched successfully", data });
};

export const postAction: RequestHandler = async (req, res) => {
  const data = await discoveryService.act(req.auth!.userId, req.body as DiscoveryActionInput);
  const message = data.isMatch ? "It's a match!" : data.action === "LIKE" ? "Profile liked" : "Profile passed";
  sendSuccess(res, { message, data });
};

export const getStats: RequestHandler = async (req, res) => {
  const data = await discoveryService.stats(req.auth!.userId);
  sendSuccess(res, { message: "Discovery stats fetched successfully", data });
};
