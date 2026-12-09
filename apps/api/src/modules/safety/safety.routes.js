"use strict";
const { Router } = require("express");
const { sendSuccess } = require("../../utils/api-response.js");

const GUIDELINES = [
  {
    id: "meet-in-public",
    title: "Meet in public places first",
    description: "Always schedule first meetings at a busy cafe, coworking space, or public transit hub during daytime.",
  },
  {
    id: "inform-trusted-contact",
    title: "Inform a trusted contact",
    description: "Share the time, location, and basic details of your meetup or flat visit with a friend or family member.",
  },
  {
    id: "no-advance-payments",
    title: "Avoid advance payments to strangers",
    description: "Never transfer booking amounts, token money, or security deposits before inspecting the flat and verifying agreements.",
  },
  {
    id: "protect-credentials",
    title: "Never share passwords or OTPs",
    description: "RoomieMatch staff will never ask for your password, OTP, UPI PIN, or bank verification codes.",
  },
  {
    id: "inspect-accommodation",
    title: "Inspect the accommodation in person",
    description: "Visit the flat, check the room, utilities, and society rules, and review the 11-month leave-and-license terms before paying.",
  },
  {
    id: "report-suspicious-behaviour",
    title: "Report suspicious behaviour immediately",
    description: "Use the in-app Report and Block tools if someone asks for money, pressures you, or behaves inappropriately.",
  },
];

const safetyRouter = Router();

safetyRouter.get("/guidelines", (_req, res) => {
  sendSuccess(res, {
    message: "Safety guidelines fetched successfully",
    data: { guidelines: GUIDELINES },
  });
});

exports.safetyRouter = safetyRouter;
