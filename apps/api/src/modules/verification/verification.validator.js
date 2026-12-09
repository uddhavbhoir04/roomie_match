"use strict";
const { z } = require("zod");
const { DOCUMENT_TYPES } = require("../../models/user-verification.js");

exports.submitVerificationSchema = z.strictObject({
  documentType: z.enum(DOCUMENT_TYPES, {
    error: `documentType must be one of: ${DOCUMENT_TYPES.join(", ")}`,
  }),
});
