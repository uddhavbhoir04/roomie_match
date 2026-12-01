import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as profileService from "./profile.service.js";

export const createOrUpdateProfile: RequestHandler = async (req, res) => {
  const profile = await profileService.saveProfile(req.auth!.userId, req.body);
  sendSuccess(res, { message: "Profile saved successfully", data: { profile } });
};

export const getMyProfile: RequestHandler = async (req, res) => {
  const profile = await profileService.getProfile(req.auth!.userId);
  sendSuccess(res, { message: "Profile fetched successfully", data: { profile } });
};

export const updateMyProfile: RequestHandler = async (req, res) => {
  const profile = await profileService.saveProfile(req.auth!.userId, req.body);
  sendSuccess(res, { message: "Profile updated successfully", data: { profile } });
};

export const getProfileCompletion: RequestHandler = async (req, res) => {
  const completion = await profileService.getCompletion(req.auth!.userId);
  sendSuccess(res, { message: "Profile completion calculated", data: completion });
};
