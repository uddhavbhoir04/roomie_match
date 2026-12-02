import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as blocksService from "./blocks.service.js";

export const blockUser: RequestHandler = async (req, res) => {
  const { created } = await blocksService.blockUser(req.auth!.userId, String(req.params.userId));
  sendSuccess(res, { status: created ? 201 : 200, message: created ? "User blocked" : "User already blocked" });
};

export const unblockUser: RequestHandler = async (req, res) => {
  await blocksService.unblockUser(req.auth!.userId, String(req.params.userId));
  sendSuccess(res, { message: "User unblocked" });
};

export const listBlocks: RequestHandler = async (req, res) => {
  const blocks = await blocksService.listBlocks(req.auth!.userId);
  sendSuccess(res, { message: "Blocked users fetched successfully", data: { blocks } });
};
