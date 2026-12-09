"use strict";
const request = require("supertest");
const { beforeEach, describe, expect, it } = require("vitest");
const { app } = require("../src/app.js");
const {
  MembershipAuditLog,
  MembershipSubscription,
  User,
} = require("../src/models/index.js");
const {
  assignMembership,
  checkFeatureLimit,
  consumeFeatureUsage,
  expireMemberships,
  getUserMembership,
  hasFeatureAccess,
} = require("../src/modules/membership/membership.service.js");
const { membershipPlansSeeder } = require("../src/database/seeders/20261207000100-seed-membership-plans.js");
const { registerUser } = require("./helpers.js");

describe("Phase 8A Monetization & Membership", () => {
  beforeEach(async () => {
    await membershipPlansSeeder.up();
  });

  it("treats new users as effective FREE membership", async () => {
    const { user, accessToken } = await registerUser({ email: "free.user@example.com" });
    const res = await request(app)
      .get("/api/v1/membership/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.plan.planCode).toBe("FREE");
    expect(res.body.data.isPremium).toBe(false);
    expect(await hasFeatureAccess(user.id, "ADVANCED_DISCOVERY_FILTERS")).toBe(false);
    expect(await hasFeatureAccess(user.id, "MEMBERSHIP_INSIGHTS")).toBe(true);
  });

  it("supports admin plan editing, manual assignment, usage limits, expiry fallback, and revocation", async () => {
    const { user: regular, accessToken: userToken } = await registerUser({
      email: "member.user@example.com",
    });
    const { user: adminUser, accessToken: adminToken } = await registerUser({
      email: "admin.member@example.com",
    });
    await User.update({ role: "admin" }, { where: { id: adminUser.id } });

    // Non-admin blocked from admin endpoints
    const forbidden = await request(app)
      .get("/api/v1/admin/membership/plans")
      .set("Authorization", `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    // Admin fetches plans and assigns PREMIUM
    const plansRes = await request(app)
      .get("/api/v1/admin/membership/plans")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(plansRes.status).toBe(200);
    const premiumPlan = plansRes.body.data.plans.find((p) => p.planCode === "PREMIUM");
    expect(premiumPlan).toBeTruthy();

    const assignRes = await request(app)
      .post(`/api/v1/admin/membership/users/${regular.publicId}/assign`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        planId: premiumPlan.planId,
        durationDays: 30,
        reason: "Beta tester grant",
      });
    expect(assignRes.status).toBe(201);
    expect(assignRes.body.data.subscription.source).toBe("ADMIN");

    // Audit log recorded
    const audit = await MembershipAuditLog.findOne({
      where: { userId: regular.id, action: "ADMIN_ASSIGNED_MEMBERSHIP" },
    });
    expect(audit).toBeTruthy();

    // Feature access & usage limit enforcement (ASSISTED_MATCHING_PRIORITY limit = 3)
    expect(await hasFeatureAccess(regular.id, "ADVANCED_DISCOVERY_FILTERS")).toBe(true);
    await consumeFeatureUsage(regular.id, "ASSISTED_MATCHING_PRIORITY");
    await consumeFeatureUsage(regular.id, "ASSISTED_MATCHING_PRIORITY");
    await consumeFeatureUsage(regular.id, "ASSISTED_MATCHING_PRIORITY");
    const limitStatus = await checkFeatureLimit(regular.id, "ASSISTED_MATCHING_PRIORITY");
    expect(limitStatus.allowed).toBe(false);
    await expect(
      consumeFeatureUsage(regular.id, "ASSISTED_MATCHING_PRIORITY"),
    ).rejects.toMatchObject({ code: "FEATURE_LIMIT_EXCEEDED" });

    // Expired subscription falls back to FREE
    await MembershipSubscription.update(
      { expiresAt: new Date(Date.now() - 60_000) },
      { where: { userId: regular.id, status: "ACTIVE" } },
    );
    const expiryRun = await expireMemberships();
    expect(expiryRun.expiredCount).toBeGreaterThanOrEqual(1);
    const afterExpiry = await getUserMembership(regular.id);
    expect(afterExpiry.plan.planCode).toBe("FREE");
    expect(afterExpiry.isPremium).toBe(false);

    // Re-assign and test user cancellation
    await assignMembership(regular.id, premiumPlan.id, {
      durationDays: 10,
      reason: "Re-grant",
      adminUserId: adminUser.id,
    });
    const cancelRes = await request(app)
      .post("/api/v1/membership/cancel")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ reason: "No longer needed" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("CANCELLED");

    const afterCancel = await getUserMembership(regular.id);
    expect(afterCancel.plan.planCode).toBe("FREE");
  });
});
