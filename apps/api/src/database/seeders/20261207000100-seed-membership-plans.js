"use strict";
const { Op } = require("sequelize");
const { MembershipPlan, PlanEntitlement, sequelize } = require("../../models/index.js");

const PLANS = [
  {
    planCode: "FREE",
    planName: "Free",
    description: "Core RoomieMatch discovery, mutual-match chat, safety tools, and property browsing.",
    billingInterval: "FREE",
    priceAmount: 0,
    currency: "INR",
    durationDays: null,
    isActive: true,
    displayOrder: 1,
    entitlements: [
      { featureCode: "ADVANCED_DISCOVERY_FILTERS", isEnabled: false, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "ENHANCED_COMPATIBILITY_INSIGHTS", isEnabled: false, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "PROFILE_VISIBILITY_BOOST", isEnabled: false, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "FEATURED_PROPERTY_LISTING", isEnabled: false, limitValue: 0, limitPeriod: "MONTHLY" },
      { featureCode: "ASSISTED_MATCHING_PRIORITY", isEnabled: false, limitValue: 1, limitPeriod: "MONTHLY" },
      { featureCode: "MEMBERSHIP_INSIGHTS", isEnabled: true, limitValue: null, limitPeriod: "NONE" },
    ],
  },
  {
    planCode: "PREMIUM",
    planName: "Premium",
    description: "Optional membership with advanced discovery filters, enhanced compatibility insights, and priority assisted matching. Pricing is configurable by administrators.",
    billingInterval: "MONTHLY",
    priceAmount: 0,
    currency: "INR",
    durationDays: 30,
    isActive: false,
    displayOrder: 2,
    entitlements: [
      { featureCode: "ADVANCED_DISCOVERY_FILTERS", isEnabled: true, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "ENHANCED_COMPATIBILITY_INSIGHTS", isEnabled: true, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "PROFILE_VISIBILITY_BOOST", isEnabled: true, limitValue: null, limitPeriod: "NONE" },
      { featureCode: "FEATURED_PROPERTY_LISTING", isEnabled: true, limitValue: 2, limitPeriod: "MONTHLY" },
      { featureCode: "ASSISTED_MATCHING_PRIORITY", isEnabled: true, limitValue: 3, limitPeriod: "MONTHLY" },
      { featureCode: "MEMBERSHIP_INSIGHTS", isEnabled: true, limitValue: null, limitPeriod: "NONE" },
    ],
  },
];

exports.membershipPlansSeeder = {
  async up() {
    await sequelize.transaction(async (transaction) => {
      for (const spec of PLANS) {
        const { entitlements, ...planData } = spec;
        const [plan] = await MembershipPlan.findOrCreate({
          where: { planCode: planData.planCode },
          defaults: planData,
          transaction,
        });
        for (const ent of entitlements) {
          await PlanEntitlement.findOrCreate({
            where: { planId: plan.id, featureCode: ent.featureCode },
            defaults: { planId: plan.id, ...ent },
            transaction,
          });
        }
      }
    });
  },
  async down() {
    await MembershipPlan.destroy({
      where: { planCode: { [Op.in]: ["FREE", "PREMIUM"] } },
    });
  },
};
