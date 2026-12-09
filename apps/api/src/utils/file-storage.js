"use strict";
const { createHash, randomUUID } = require("node:crypto");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const multer = require("multer");
const { env } = require("../config/env.js");
const { AppError } = require("./app-error.js");

const ALLOWED_TYPES = {
  "image/jpeg": { extensions: [".jpg", ".jpeg"], magic: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff },
  "image/png": { extensions: [".png"], magic: (buf) => buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 },
  "application/pdf": { extensions: [".pdf"], magic: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-" },
};

function getStorageRoot() {
  return path.resolve(env.VERIFICATION_STORAGE_DIR);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.VERIFICATION_MAX_FILE_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const entry = ALLOWED_TYPES[file.mimetype];
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!entry || !entry.extensions.includes(ext)) {
      return cb(AppError.unprocessable("Validation failed", [{ field: "document", message: "Only JPG, PNG, or PDF files are accepted" }]));
    }
    cb(null, true);
  },
});

function verificationUploadMiddleware(fieldName = "document") {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError(413, "PAYLOAD_TOO_LARGE", `Document must be at most ${env.VERIFICATION_MAX_FILE_MB} MB`));
        }
        return next(AppError.badRequest(err.message));
      }
      return next(err);
    });
  };
}

async function savePrivateVerificationFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw AppError.unprocessable("Validation failed", [{ field: "document", message: "Identity document file is required" }]);
  }
  const entry = ALLOWED_TYPES[file.mimetype];
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!entry || !entry.extensions.includes(ext) || !entry.magic(file.buffer)) {
    throw AppError.unprocessable("Validation failed", [
      { field: "document", message: "Invalid or corrupted file. Only valid JPG, PNG, or PDF documents are allowed" },
    ]);
  }

  const root = getStorageRoot();
  await fsp.mkdir(root, { recursive: true });
  const storageKey = `${randomUUID()}${ext}`;
  const fullPath = path.join(root, storageKey);
  await fsp.writeFile(fullPath, file.buffer, { mode: 0o600 });

  return {
    storageKey,
    mimeType: file.mimetype,
    sizeBytes: file.size,
  };
}

function resolvePrivateVerificationPath(storageKey) {
  const safeKey = path.basename(String(storageKey || ""));
  if (!safeKey || safeKey !== storageKey) {
    throw AppError.notFound("Document not found");
  }
  const root = getStorageRoot();
  const resolved = path.resolve(root, safeKey);
  if (!resolved.startsWith(root + path.sep)) {
    throw AppError.notFound("Document not found");
  }
  if (!fs.existsSync(resolved)) {
    throw AppError.notFound("Document not found");
  }
  return resolved;
}

async function deletePrivateVerificationFile(storageKey) {
  try {
    const resolved = resolvePrivateVerificationPath(storageKey);
    await fsp.unlink(resolved);
  } catch {
    // Ignore missing files during cleanup.
  }
}

exports.verificationUploadMiddleware = verificationUploadMiddleware;
exports.savePrivateVerificationFile = savePrivateVerificationFile;
exports.resolvePrivateVerificationPath = resolvePrivateVerificationPath;
exports.deletePrivateVerificationFile = deletePrivateVerificationFile;

/* ------------------------------------------------------------------ */
/* Property Listing Image Storage (Local Disk or Optional Cloudinary) */
/* ------------------------------------------------------------------ */

const LISTING_IMAGE_TYPES = {
  "image/jpeg": { extensions: [".jpg", ".jpeg"], magic: ALLOWED_TYPES["image/jpeg"].magic },
  "image/png": { extensions: [".png"], magic: ALLOWED_TYPES["image/png"].magic },
  "image/webp": {
    extensions: [".webp"],
    magic: (buf) => buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP",
  },
};

function getListingStorageRoot() {
  return path.resolve(env.LISTING_STORAGE_DIR);
}

const listingUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.LISTING_MAX_IMAGE_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const entry = LISTING_IMAGE_TYPES[file.mimetype];
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!entry || !entry.extensions.includes(ext)) {
      return cb(AppError.unprocessable("Validation failed", [{ field: "image", message: "Only JPG, PNG, or WEBP images are accepted" }]));
    }
    cb(null, true);
  },
});

function listingImageUploadMiddleware(fieldName = "image") {
  return (req, res, next) => {
    listingUpload.single(fieldName)(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError(413, "PAYLOAD_TOO_LARGE", `Image must be at most ${env.LISTING_MAX_IMAGE_MB} MB`));
        }
        return next(AppError.badRequest(err.message));
      }
      return next(err);
    });
  };
}

function parseCloudinaryUrl() {
  if (!env.CLOUDINARY_URL) return null;
  try {
    const u = new URL(env.CLOUDINARY_URL);
    if (u.protocol !== "cloudinary:" || !u.username || !u.password || !u.hostname) return null;
    return { cloudName: u.hostname, apiKey: decodeURIComponent(u.username), apiSecret: decodeURIComponent(u.password) };
  } catch {
    return null;
  }
}

async function saveListingImageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw AppError.unprocessable("Validation failed", [{ field: "image", message: "Listing image file is required" }]);
  }
  const entry = LISTING_IMAGE_TYPES[file.mimetype];
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!entry || !entry.extensions.includes(ext) || !entry.magic(file.buffer)) {
    throw AppError.unprocessable("Validation failed", [
      { field: "image", message: "Invalid or corrupted image. Only valid JPG, PNG, or WEBP files are allowed" },
    ]);
  }

  const cld = parseCloudinaryUrl();
  if (cld) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "roomiematch/listings";
    const signature = createHash("sha1")
      .update(`folder=${folder}&timestamp=${timestamp}${cld.apiSecret}`)
      .digest("hex");
    const form = new FormData();
    form.append("file", new Blob([file.buffer], { type: file.mimetype }), `listing${ext}`);
    form.append("api_key", cld.apiKey);
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cld.cloudName}/image/upload`, { method: "POST", body: form });
    if (!res.ok) {
      throw new AppError(502, "SERVICE_UNAVAILABLE", "Could not upload image to Cloudinary");
    }
    const data = await res.json();
    return { storageKey: String(data.public_id), imageUrl: String(data.secure_url) };
  }

  const root = getListingStorageRoot();
  await fsp.mkdir(root, { recursive: true });
  const storageKey = `${randomUUID()}${ext}`;
  const fullPath = path.join(root, storageKey);
  await fsp.writeFile(fullPath, file.buffer, { mode: 0o644 });
  return {
    storageKey,
    imageUrl: `/api/v1/listings/images/${storageKey}`,
  };
}

function resolveListingImagePath(filename) {
  const safeName = path.basename(String(filename || ""));
  if (!safeName || safeName !== filename) {
    throw AppError.notFound("Image not found");
  }
  const root = getListingStorageRoot();
  const resolved = path.resolve(root, safeName);
  if (!resolved.startsWith(root + path.sep) || !fs.existsSync(resolved)) {
    throw AppError.notFound("Image not found");
  }
  return resolved;
}

async function deleteListingImageFile(storageKey) {
  if (!storageKey) return;
  const cld = parseCloudinaryUrl();
  if (cld && storageKey.includes("/")) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = createHash("sha1")
        .update(`public_id=${storageKey}&timestamp=${timestamp}${cld.apiSecret}`)
        .digest("hex");
      const form = new FormData();
      form.append("public_id", storageKey);
      form.append("api_key", cld.apiKey);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);
      await fetch(`https://api.cloudinary.com/v1_1/${cld.cloudName}/image/destroy`, { method: "POST", body: form });
    } catch {
      // Best-effort cleanup.
    }
    return;
  }
  try {
    const resolved = resolveListingImagePath(storageKey);
    await fsp.unlink(resolved);
  } catch {
    // Ignore missing files.
  }
}

exports.listingImageUploadMiddleware = listingImageUploadMiddleware;
exports.saveListingImageFile = saveListingImageFile;
exports.resolveListingImagePath = resolveListingImagePath;
exports.deleteListingImageFile = deleteListingImageFile;
