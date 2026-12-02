import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as savedService from "./saved-profiles.service.js";

export const saveProfile: RequestHandler = async (req, res) => {
  const { created, saved } = await savedService.saveProfile(req.auth!.userId, String(req.params.userId));
  sendSuccess(res, {
    status: created ? 201 : 200,
    message: created ? "Profile saved" : "Profile already saved",
    data: saved,
  });
};

export const listSaved: RequestHandler = async (req, res) => {
  const { page, limit } = req.validatedQuery as { page: number; limit: number };
  const data = await savedService.listSaved(req.auth!.userId, page, limit);
  sendSuccess(res, { message: "Saved profiles fetched successfully", data });
};

export const removeSaved: RequestHandler = async (req, res) => {
  await savedService.removeSaved(req.auth!.userId, String(req.params.userId));
  sendSuccess(res, { message: "Saved profile removed" });
};
