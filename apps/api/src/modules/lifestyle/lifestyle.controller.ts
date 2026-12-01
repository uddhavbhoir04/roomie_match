import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as lifestyleService from "./lifestyle.service.js";

export const createOrReplaceLifestyle: RequestHandler = async (req, res) => {
  const { lifestyle, created } = await lifestyleService.upsertLifestyle(req.auth!.userId, req.body);
  sendSuccess(res, {
    status: created ? 201 : 200,
    message: created ? "Lifestyle profile created successfully" : "Lifestyle profile saved successfully",
    data: { lifestyle },
  });
};

export const getMyLifestyle: RequestHandler = async (req, res) => {
  const lifestyle = await lifestyleService.getLifestyle(req.auth!.userId);
  sendSuccess(res, { message: "Lifestyle profile fetched successfully", data: { lifestyle } });
};

export const updateMyLifestyle: RequestHandler = async (req, res) => {
  const lifestyle = await lifestyleService.updateLifestyle(req.auth!.userId, req.body);
  sendSuccess(res, { message: "Lifestyle profile updated successfully", data: { lifestyle } });
};

export const savePreferences: RequestHandler = async (req, res) => {
  const preferences = await lifestyleService.savePreferences(req.auth!.userId, req.body);
  sendSuccess(res, { message: "Lifestyle preferences saved successfully", data: { preferences } });
};

export const getPreferences: RequestHandler = async (req, res) => {
  const preferences = await lifestyleService.getPreferences(req.auth!.userId);
  sendSuccess(res, { message: "Lifestyle preferences fetched successfully", data: { preferences } });
};
