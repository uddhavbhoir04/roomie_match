"use strict";
const { UserVerification } = require("../../models/index.js");
const { AppError } = require("../../utils/app-error.js");
const {
  deletePrivateVerificationFile,
  savePrivateVerificationFile,
} = require("../../utils/file-storage.js");

const VERIFICATION_DISCLAIMER =
  "Document verification confirms only that a submitted document was reviewed by RoomieMatch; it does not guarantee a complete identity or background check.";

/** Serializes verification for the submitting user — never includes `documentStorageKey`. */
function serializeUserVerification(v) {
  return {
    verificationId: v.publicId,
    verificationType: v.verificationType,
    status: v.status,
    documentType: v.documentType,
    submittedAt: v.submittedAt.toISOString(),
    reviewedAt: v.reviewedAt ? v.reviewedAt.toISOString() : null,
    rejectionReason: v.rejectionReason ?? null,
  };
}

async function getMyVerification(userId) {
  const latest = await UserVerification.findOne({
    where: { userId },
    order: [["id", "DESC"]],
  });
  return {
    status: latest ? latest.status : "NOT_SUBMITTED",
    verification: latest ? serializeUserVerification(latest) : null,
    disclaimer: VERIFICATION_DISCLAIMER,
  };
}

async function submitVerification(userId, { documentType }, file) {
  const existing = await UserVerification.findOne({
    where: { userId },
    order: [["id", "DESC"]],
  });
  if (existing && (existing.status === "PENDING" || existing.status === "APPROVED")) {
    throw AppError.conflict(
      existing.status === "APPROVED"
        ? "Your identity is already verified"
        : "You already have a verification submission pending review",
    );
  }
  if (existing && (existing.status === "REJECTED" || existing.status === "RESUBMISSION_REQUIRED")) {
    throw AppError.conflict("Please use the resubmit endpoint to submit a new document");
  }

  const saved = await savePrivateVerificationFile(file);
  try {
    const created = await UserVerification.create({
      userId,
      verificationType: "IDENTITY",
      status: "PENDING",
      documentStorageKey: saved.storageKey,
      documentType,
      documentMimeType: saved.mimeType,
      documentSizeBytes: saved.sizeBytes,
    });
    await created.reload();
    return {
      status: created.status,
      verification: serializeUserVerification(created),
      disclaimer: VERIFICATION_DISCLAIMER,
    };
  } catch (err) {
    await deletePrivateVerificationFile(saved.storageKey);
    throw err;
  }
}

async function resubmitVerification(userId, { documentType }, file) {
  const existing = await UserVerification.findOne({
    where: { userId },
    order: [["id", "DESC"]],
  });
  if (!existing) {
    throw AppError.conflict("No previous verification found. Please submit a verification first");
  }
  if (existing.status !== "REJECTED" && existing.status !== "RESUBMISSION_REQUIRED") {
    throw AppError.conflict("Resubmission is only allowed after a rejection or resubmission request");
  }

  const saved = await savePrivateVerificationFile(file);
  try {
    const created = await UserVerification.create({
      userId,
      verificationType: "IDENTITY",
      status: "PENDING",
      documentStorageKey: saved.storageKey,
      documentType,
      documentMimeType: saved.mimeType,
      documentSizeBytes: saved.sizeBytes,
    });
    await created.reload();
    return {
      status: created.status,
      verification: serializeUserVerification(created),
      disclaimer: VERIFICATION_DISCLAIMER,
    };
  } catch (err) {
    await deletePrivateVerificationFile(saved.storageKey);
    throw err;
  }
}

exports.VERIFICATION_DISCLAIMER = VERIFICATION_DISCLAIMER;
exports.serializeUserVerification = serializeUserVerification;
exports.getMyVerification = getMyVerification;
exports.submitVerification = submitVerification;
exports.resubmitVerification = resubmitVerification;
