"use strict";
const { z } = require("zod");

exports.cancelMembershipBody = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});
