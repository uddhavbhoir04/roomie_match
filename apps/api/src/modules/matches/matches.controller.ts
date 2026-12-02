import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as matchesService from "./matches.service.js";
import type { ListMatchesQuery } from "./matches.validator.js";

const matchIdOf = (req: Parameters<RequestHandler>[0]) => String(req.params.matchId);

export const listMatches: RequestHandler = async (req, res) => {
  const data = await matchesService.listMatches(req.auth!.userId, req.validatedQuery as ListMatchesQuery);
  sendSuccess(res, { message: "Matches fetched successfully", data });
};

export const getMatch: RequestHandler = async (req, res) => {
  const data = await matchesService.getMatch(req.auth!.userId, matchIdOf(req));
  sendSuccess(res, { message: "Match fetched successfully", data });
};

export const deleteMatch: RequestHandler = async (req, res) => {
  const data = await matchesService.unmatch(req.auth!.userId, matchIdOf(req));
  sendSuccess(res, { message: "Unmatched successfully", data });
};
