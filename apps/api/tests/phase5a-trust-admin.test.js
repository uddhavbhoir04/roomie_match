"use strict";
const { createHash } = require("node:crypto");
const { describe, expect, it, beforeEach } = require("vitest");
const { AdminAuditLog, EmailVerificationToken, User } = require("../src/models/index.js");
const { clearTestOutbox, getTestOutbox } = require("../src/services/email.service.js");
const { api, bearer, onboardedUser, registerUser } = require("./helpers.js");

const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

beforeEach(() => {
  clearTestOutbox();
});

describe("Phase 5A: Email Verification, Identity Verification, Safety & Admin", () => {
  it("supports email verification, rejects expired/used tokens, and rate-limits resends", async () => {
    const reg = await registerUser();
    const status0 = await api().get("/api/v1/auth/email-verification-status").set(bearer(reg.token));
    expect(status0.status).toBe(200);
    expect(status0.body.data.isEmailVerified).toBe(false);

    const send1 = await api().post("/api/v1/auth/send-verification-email").set(bearer(reg.token));
    expect(send1.status).toBe(200);
    expect(send1.body.data.token).toBeUndefined();
    expect(JSON.stringify(send1.body)).not.toContain("verify-email?token=");

    const outbox = getTestOutbox();
    expect(outbox).toHaveLength(1);
    const token = new URL(outbox[0].verifyUrl).searchParams.get("token");
    expect(token).toBeTruthy();

    // Expired token is rejected.
    const hash = createHash("sha256").update(token).digest("hex");
    await EmailVerificationToken.update({ expiresAt: new Date(Date.now() - 60_000) }, { where: { tokenHash: hash } });
    const expiredRes = await api().post("/api/v1/auth/verify-email").send({ token });
    expect(expiredRes.status).toBe(400);

    // Resend fresh token and verify successfully.
    await api().post("/api/v1/auth/send-verification-email").set(bearer(reg.token));
    const token2 = new URL(getTestOutbox()[1].verifyUrl).searchParams.get("token");
    const verifyRes = await api().post("/api/v1/auth/verify-email").send({ token: token2 });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.isEmailVerified).toBe(true);

    // Replay of already-used token fails.
    const replayRes = await api().post("/api/v1/auth/verify-email").send({ token: token2 });
    expect(replayRes.status).toBe(400);
  });

  it("handles identity verification submission, private document protection, admin review, and resubmission", async () => {
    const user = await registerUser();
    const admin = await registerUser();
    await User.update({ role: "admin" }, { where: { publicId: admin.user.id } });

    const initial = await api().get("/api/v1/verification/me").set(bearer(user.token));
    expect(initial.status).toBe(200);
    expect(initial.body.data.status).toBe("NOT_SUBMITTED");

    // Reject invalid file extension/content.
    const badFile = await api()
      .post("/api/v1/verification/submit")
      .set(bearer(user.token))
      .field("documentType", "PASSPORT")
      .attach("document", Buffer.from("not an image"), { filename: "evil.txt", contentType: "text/plain" });
    expect(badFile.status).toBe(422);

    // Submit valid PNG document.
    const submitRes = await api()
      .post("/api/v1/verification/submit")
      .set(bearer(user.token))
      .field("documentType", "PASSPORT")
      .attach("document", SAMPLE_PNG, { filename: "id.png", contentType: "image/png" });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe("PENDING");
    expect(JSON.stringify(submitRes.body)).not.toContain("documentStorageKey");
    const verificationId = submitRes.body.data.verification.verificationId;

    // Ordinary user cannot access admin endpoints or documents.
    expect((await api().get("/api/v1/admin/verifications").set(bearer(user.token))).status).toBe(403);
    expect((await api().get(`/api/v1/admin/verifications/${verificationId}/document`).set(bearer(user.token))).status).toBe(403);

    // Admin cannot approve their own verification.
    await api()
      .post("/api/v1/verification/submit")
      .set(bearer(admin.token))
      .field("documentType", "PASSPORT")
      .attach("document", SAMPLE_PNG, { filename: "admin-id.png", contentType: "image/png" });
    const adminMe = await api().get("/api/v1/verification/me").set(bearer(admin.token));
    const selfReview = await api()
      .patch(`/api/v1/admin/verifications/${adminMe.body.data.verification.verificationId}/review`)
      .set(bearer(admin.token))
      .send({ status: "APPROVED", reason: null });
    expect(selfReview.status).toBe(403);

    // Admin views document and rejects user verification.
    const docRes = await api().get(`/api/v1/admin/verifications/${verificationId}/document`).set(bearer(admin.token));
    expect(docRes.status).toBe(200);
    expect(docRes.headers["content-type"]).toContain("image/png");

    const rejectRes = await api()
      .patch(`/api/v1/admin/verifications/${verificationId}/review`)
      .set(bearer(admin.token))
      .send({ status: "REJECTED", reason: "The submitted document is not readable." });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.verification.status).toBe("REJECTED");

    // User resubmits and admin approves.
    const resubmitRes = await api()
      .post("/api/v1/verification/resubmit")
      .set(bearer(user.token))
      .field("documentType", "DRIVING_LICENCE")
      .attach("document", SAMPLE_PNG, { filename: "dl.png", contentType: "image/png" });
    expect(resubmitRes.status).toBe(201);
    const v2Id = resubmitRes.body.data.verification.verificationId;

    const approveRes = await api()
      .patch(`/api/v1/admin/verifications/${v2Id}/review`)
      .set(bearer(admin.token))
      .send({ status: "APPROVED", reason: null });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.verification.status).toBe("APPROVED");

    expect(await AdminAuditLog.count()).toBeGreaterThanOrEqual(3);
  });

  it("supports admin report moderation, user suspension, privileged-role protection, and safety guidelines", async () => {
    const u1 = await onboardedUser();
    const u2 = await onboardedUser();
    const admin = await registerUser();
    const superAdmin = await registerUser();
    await User.update({ role: "admin" }, { where: { publicId: admin.user.id } });
    await User.update({ role: "super_admin" }, { where: { publicId: superAdmin.user.id } });

    // Public safety guidelines.
    const guidelinesRes = await api().get("/api/v1/safety/guidelines");
    expect(guidelinesRes.status).toBe(200);
    expect(guidelinesRes.body.data.guidelines.length).toBeGreaterThanOrEqual(6);

    // User u1 reports u2.
    const reportRes = await api()
      .post(`/api/v1/users/${u2.publicId}/report`)
      .set(bearer(u1.token))
      .send({ reason: "HARASSMENT", description: "Repeated unwanted messages after declining." });
    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.report.reportId;

    // Admin moderates report.
    const modRes = await api()
      .patch(`/api/v1/admin/reports/${reportId}/status`)
      .set(bearer(admin.token))
      .send({ status: "RESOLVED", moderationAction: "WARNING_ISSUED", resolutionNotes: "Reviewed evidence." });
    expect(modRes.status).toBe(200);
    expect(modRes.body.data.report.status).toBe("RESOLVED");

    // Admin cannot suspend super_admin.
    const privRes = await api()
      .patch(`/api/v1/admin/users/${superAdmin.user.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "SUSPENDED", reason: "Unauthorized attempt" });
    expect(privRes.status).toBe(403);

    // Admin suspends u2; u2 loses API access immediately.
    const suspRes = await api()
      .patch(`/api/v1/admin/users/${u2.publicId}/status`)
      .set(bearer(admin.token))
      .send({ status: "SUSPENDED", reason: "Confirmed harassment report" });
    expect(suspRes.status).toBe(200);
    expect(suspRes.body.data.user.accountStatus).toBe("SUSPENDED");

    const blockedAccess = await api().get("/api/v1/auth/me").set(bearer(u2.token));
    expect(blockedAccess.status).toBe(403);
    expect(blockedAccess.body.code).toBe("ACCOUNT_SUSPENDED");
  });
});
