"use strict";
const nodemailer = require("nodemailer");
const { env, isProduction, isTest } = require("../config/env.js");
const { logger } = require("../config/logger.js");

let transporter = null;
let testOutbox = [];

function getTransporter() {
  if (!env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

/**
 * Sends an email verification link using configured free-tier SMTP, or falls back to
 * a safe development-only logger when no SMTP provider is configured.
 * Never exposes tokens or links in production logs or API responses.
 */
async function sendVerificationEmail({ to, fullName, verifyUrl }) {
  const firstName = fullName.trim().split(/\s+/)[0] || "there";
  const subject = "Verify your RoomieMatch email address";
  const text = [
    `Hi ${firstName},`,
    "",
    "Please verify your email address for RoomieMatch by opening the link below:",
    verifyUrl,
    "",
    `This link expires in ${env.EMAIL_VERIFICATION_TTL_HOURS} hours.`,
    "If you didn't create a RoomieMatch account, you can safely ignore this email.",
  ].join("\n");

  if (isTest) {
    testOutbox.push({ to, subject, text, verifyUrl });
    return { delivered: true, mode: "test" };
  }

  const smtp = getTransporter();
  if (smtp) {
    await smtp.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
    });
    return { delivered: true, mode: "smtp" };
  }

  if (!isProduction) {
    logger.info({ to, verifyUrl }, "DEV ONLY: Email verification link generated (no SMTP_HOST configured)");
    return { delivered: false, mode: "dev-log" };
  }

  logger.warn({ to }, "SMTP_HOST is not configured; verification email could not be sent");
  return { delivered: false, mode: "unconfigured" };
}

function getTestOutbox() {
  return testOutbox;
}

function clearTestOutbox() {
  testOutbox = [];
}

exports.sendVerificationEmail = sendVerificationEmail;
exports.getTestOutbox = getTestOutbox;
exports.clearTestOutbox = clearTestOutbox;
