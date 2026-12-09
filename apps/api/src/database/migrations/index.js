"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrations = void 0;
const _20261201000100_create_users_js_1 = require("./20261201000100-create-users.js");
const _20261201000200_create_user_profiles_js_1 = require("./20261201000200-create-user-profiles.js");
const _20261201000300_create_user_locations_js_1 = require("./20261201000300-create-user-locations.js");
const _20261201000400_create_lifestyle_profiles_js_1 = require("./20261201000400-create-lifestyle-profiles.js");
const _20261201000500_create_lifestyle_preferences_js_1 = require("./20261201000500-create-lifestyle-preferences.js");
const _20261201000600_create_refresh_tokens_js_1 = require("./20261201000600-create-refresh-tokens.js");
const _20261202000100_create_user_likes_js_1 = require("./20261202000100-create-user-likes.js");
const _20261202000200_create_matches_js_1 = require("./20261202000200-create-matches.js");
const _20261202000300_create_user_saved_profiles_js_1 = require("./20261202000300-create-user-saved-profiles.js");
const _20261202000400_create_user_blocks_and_profile_views_js_1 = require("./20261202000400-create-user-blocks-and-profile-views.js");
const _20261203000100_create_conversations_js_1 = require("./20261203000100-create-conversations.js");
const _20261203000200_create_messages_js_1 = require("./20261203000200-create-messages.js");
const _20261203000300_create_conversation_user_settings_js_1 = require("./20261203000300-create-conversation-user-settings.js");
const _20261203000400_create_user_notifications_js_1 = require("./20261203000400-create-user-notifications.js");
const _20261203000500_create_user_reports_js_1 = require("./20261203000500-create-user-reports.js");
const _20261204000100_update_users_js_1 = require("./20261204000100-update-users-for-phase5a.js");
const _20261204000200_create_email_tokens_js_1 = require("./20261204000200-create-email-verification-tokens.js");
const _20261204000300_create_user_verifications_js_1 = require("./20261204000300-create-user-verifications.js");
const _20261204000400_update_user_reports_js_1 = require("./20261204000400-update-user-reports-for-moderation.js");
const _20261204000500_create_admin_audit_logs_js_1 = require("./20261204000500-create-admin-audit-logs.js");
const _20261205000100_create_property_listings_js_1 = require("./20261205000100-create-property-listings.js");
const _20261205000200_create_property_listing_images_js_1 = require("./20261205000200-create-property-listing-images.js");
const _20261205000300_create_property_amenities_js_1 = require("./20261205000300-create-property-amenities-and-join.js");
const _20261205000400_create_saved_listings_js_1 = require("./20261205000400-create-saved-property-listings.js");
const _20261205000500_create_listing_reports_js_1 = require("./20261205000500-create-property-listing-reports.js");
const _20261205000600_create_listing_enquiries_js_1 = require("./20261205000600-create-listing-enquiries.js");
const _20261206000100_create_recommendation_feedback_js_1 = require("./20261206000100-create-recommendation-feedback.js");
const _20261206000200_create_assisted_matching_requests_js_1 = require("./20261206000200-create-assisted-matching-requests.js");
const _20261207000100_create_membership_plans_js_1 = require("./20261207000100-create-membership-plans.js");
const _20261207000200_create_membership_subscriptions_js_1 = require("./20261207000200-create-membership-subscriptions.js");
const _20261207000300_create_plan_entitlements_js_1 = require("./20261207000300-create-plan-entitlements.js");
const _20261207000400_create_membership_usage_js_1 = require("./20261207000400-create-membership-usage.js");
const _20261207000500_create_membership_audit_logs_js_1 = require("./20261207000500-create-membership-audit-logs.js");
/**
 * Ordered registry of migrations. Append new entries; never edit or reorder applied ones.
 * An explicit list (instead of a glob) works identically under tsx and compiled dist/.
 */
exports.migrations = [
    { name: "20261201000100-create-users", ..._20261201000100_create_users_js_1.migration },
    { name: "20261201000200-create-user-profiles", ..._20261201000200_create_user_profiles_js_1.migration },
    { name: "20261201000300-create-user-locations", ..._20261201000300_create_user_locations_js_1.migration },
    { name: "20261201000400-create-lifestyle-profiles", ..._20261201000400_create_lifestyle_profiles_js_1.migration },
    { name: "20261201000500-create-lifestyle-preferences", ..._20261201000500_create_lifestyle_preferences_js_1.migration },
    { name: "20261201000600-create-refresh-tokens", ..._20261201000600_create_refresh_tokens_js_1.migration },
    { name: "20261202000100-create-user-likes", ..._20261202000100_create_user_likes_js_1.migration },
    { name: "20261202000200-create-matches", ..._20261202000200_create_matches_js_1.migration },
    { name: "20261202000300-create-user-saved-profiles", ..._20261202000300_create_user_saved_profiles_js_1.migration },
    { name: "20261202000400-create-user-blocks-and-profile-views", ..._20261202000400_create_user_blocks_and_profile_views_js_1.migration },
    { name: "20261203000100-create-conversations", ..._20261203000100_create_conversations_js_1.migration },
    { name: "20261203000200-create-messages", ..._20261203000200_create_messages_js_1.migration },
    { name: "20261203000300-create-conversation-user-settings", ..._20261203000300_create_conversation_user_settings_js_1.migration },
    { name: "20261203000400-create-user-notifications", ..._20261203000400_create_user_notifications_js_1.migration },
    { name: "20261203000500-create-user-reports", ..._20261203000500_create_user_reports_js_1.migration },
    { name: "20261204000100-update-users-for-phase5a", ..._20261204000100_update_users_js_1.migration },
    { name: "20261204000200-create-email-verification-tokens", ..._20261204000200_create_email_tokens_js_1.migration },
    { name: "20261204000300-create-user-verifications", ..._20261204000300_create_user_verifications_js_1.migration },
    { name: "20261204000400-update-user-reports-for-moderation", ..._20261204000400_update_user_reports_js_1.migration },
    { name: "20261204000500-create-admin-audit-logs", ..._20261204000500_create_admin_audit_logs_js_1.migration },
    { name: "20261205000100-create-property-listings", ..._20261205000100_create_property_listings_js_1.migration },
    { name: "20261205000200-create-property-listing-images", ..._20261205000200_create_property_listing_images_js_1.migration },
    { name: "20261205000300-create-property-amenities-and-join", ..._20261205000300_create_property_amenities_js_1.migration },
    { name: "20261205000400-create-saved-property-listings", ..._20261205000400_create_saved_listings_js_1.migration },
    { name: "20261205000500-create-property-listing-reports", ..._20261205000500_create_listing_reports_js_1.migration },
    { name: "20261205000600-create-listing-enquiries", ..._20261205000600_create_listing_enquiries_js_1.migration },
    { name: "20261206000100-create-recommendation-feedback", ..._20261206000100_create_recommendation_feedback_js_1.migration },
    { name: "20261206000200-create-assisted-matching-requests", ..._20261206000200_create_assisted_matching_requests_js_1.migration },
    { name: "20261207000100-create-membership-plans", ..._20261207000100_create_membership_plans_js_1.migration },
    { name: "20261207000200-create-membership-subscriptions", ..._20261207000200_create_membership_subscriptions_js_1.migration },
    { name: "20261207000300-create-plan-entitlements", ..._20261207000300_create_plan_entitlements_js_1.migration },
    { name: "20261207000400-create-membership-usage", ..._20261207000400_create_membership_usage_js_1.migration },
    { name: "20261207000500-create-membership-audit-logs", ..._20261207000500_create_membership_audit_logs_js_1.migration },
];
