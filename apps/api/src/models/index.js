"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ListingEnquiry = exports.PropertyListingReport = exports.SavedPropertyListing = exports.PropertyListingAmenity = exports.PropertyAmenity = exports.PropertyListingImage = exports.PropertyListing = exports.AdminAuditLog = exports.UserVerification = exports.EmailVerificationToken = exports.UserReport = exports.UserNotification = exports.ConversationUserSetting = exports.Message = exports.Conversation = exports.ProfileView = exports.UserBlock = exports.SavedProfile = exports.Match = exports.UserLike = exports.RefreshToken = exports.LifestylePreference = exports.LifestyleProfile = exports.UserLocation = exports.UserProfile = exports.User = exports.sequelize = exports.canonicalPair = void 0;
const sequelize_js_1 = require("../database/sequelize.js");
Object.defineProperty(exports, "sequelize", { enumerable: true, get: function () { return sequelize_js_1.sequelize; } });
const conversation_js_1 = require("./conversation.js");
Object.defineProperty(exports, "Conversation", { enumerable: true, get: function () { return conversation_js_1.Conversation; } });
const conversation_user_setting_js_1 = require("./conversation-user-setting.js");
Object.defineProperty(exports, "ConversationUserSetting", { enumerable: true, get: function () { return conversation_user_setting_js_1.ConversationUserSetting; } });
const lifestyle_preference_js_1 = require("./lifestyle-preference.js");
Object.defineProperty(exports, "LifestylePreference", { enumerable: true, get: function () { return lifestyle_preference_js_1.LifestylePreference; } });
const lifestyle_profile_js_1 = require("./lifestyle-profile.js");
Object.defineProperty(exports, "LifestyleProfile", { enumerable: true, get: function () { return lifestyle_profile_js_1.LifestyleProfile; } });
const match_js_1 = require("./match.js");
Object.defineProperty(exports, "canonicalPair", { enumerable: true, get: function () { return match_js_1.canonicalPair; } });
Object.defineProperty(exports, "Match", { enumerable: true, get: function () { return match_js_1.Match; } });
const message_js_1 = require("./message.js");
Object.defineProperty(exports, "Message", { enumerable: true, get: function () { return message_js_1.Message; } });
const profile_view_js_1 = require("./profile-view.js");
Object.defineProperty(exports, "ProfileView", { enumerable: true, get: function () { return profile_view_js_1.ProfileView; } });
const refresh_token_js_1 = require("./refresh-token.js");
Object.defineProperty(exports, "RefreshToken", { enumerable: true, get: function () { return refresh_token_js_1.RefreshToken; } });
const saved_profile_js_1 = require("./saved-profile.js");
Object.defineProperty(exports, "SavedProfile", { enumerable: true, get: function () { return saved_profile_js_1.SavedProfile; } });
const user_js_1 = require("./user.js");
Object.defineProperty(exports, "User", { enumerable: true, get: function () { return user_js_1.User; } });
const user_block_js_1 = require("./user-block.js");
Object.defineProperty(exports, "UserBlock", { enumerable: true, get: function () { return user_block_js_1.UserBlock; } });
const user_like_js_1 = require("./user-like.js");
Object.defineProperty(exports, "UserLike", { enumerable: true, get: function () { return user_like_js_1.UserLike; } });
const user_location_js_1 = require("./user-location.js");
Object.defineProperty(exports, "UserLocation", { enumerable: true, get: function () { return user_location_js_1.UserLocation; } });
const user_notification_js_1 = require("./user-notification.js");
Object.defineProperty(exports, "UserNotification", { enumerable: true, get: function () { return user_notification_js_1.UserNotification; } });
const user_profile_js_1 = require("./user-profile.js");
Object.defineProperty(exports, "UserProfile", { enumerable: true, get: function () { return user_profile_js_1.UserProfile; } });
const user_report_js_1 = require("./user-report.js");
Object.defineProperty(exports, "UserReport", { enumerable: true, get: function () { return user_report_js_1.UserReport; } });
const email_verification_token_js_1 = require("./email-verification-token.js");
Object.defineProperty(exports, "EmailVerificationToken", { enumerable: true, get: function () { return email_verification_token_js_1.EmailVerificationToken; } });
const user_verification_js_1 = require("./user-verification.js");
Object.defineProperty(exports, "UserVerification", { enumerable: true, get: function () { return user_verification_js_1.UserVerification; } });
const admin_audit_log_js_1 = require("./admin-audit-log.js");
Object.defineProperty(exports, "AdminAuditLog", { enumerable: true, get: function () { return admin_audit_log_js_1.AdminAuditLog; } });
const property_listing_js_1 = require("./property-listing.js");
Object.defineProperty(exports, "PropertyListing", { enumerable: true, get: function () { return property_listing_js_1.PropertyListing; } });
const property_listing_image_js_1 = require("./property-listing-image.js");
Object.defineProperty(exports, "PropertyListingImage", { enumerable: true, get: function () { return property_listing_image_js_1.PropertyListingImage; } });
const property_amenity_js_1 = require("./property-amenity.js");
Object.defineProperty(exports, "PropertyAmenity", { enumerable: true, get: function () { return property_amenity_js_1.PropertyAmenity; } });
const property_listing_amenity_js_1 = require("./property-listing-amenity.js");
Object.defineProperty(exports, "PropertyListingAmenity", { enumerable: true, get: function () { return property_listing_amenity_js_1.PropertyListingAmenity; } });
const saved_property_listing_js_1 = require("./saved-property-listing.js");
Object.defineProperty(exports, "SavedPropertyListing", { enumerable: true, get: function () { return saved_property_listing_js_1.SavedPropertyListing; } });
const property_listing_report_js_1 = require("./property-listing-report.js");
Object.defineProperty(exports, "PropertyListingReport", { enumerable: true, get: function () { return property_listing_report_js_1.PropertyListingReport; } });
const listing_enquiry_js_1 = require("./listing-enquiry.js");
Object.defineProperty(exports, "ListingEnquiry", { enumerable: true, get: function () { return listing_enquiry_js_1.ListingEnquiry; } });
const recommendation_feedback_js_1 = require("./recommendation-feedback.js");
Object.defineProperty(exports, "RecommendationFeedback", { enumerable: true, get: function () { return recommendation_feedback_js_1.RecommendationFeedback; } });
const assisted_matching_request_js_1 = require("./assisted-matching-request.js");
Object.defineProperty(exports, "AssistedMatchingRequest", { enumerable: true, get: function () { return assisted_matching_request_js_1.AssistedMatchingRequest; } });
const membership_plan_js_1 = require("./membership-plan.js");
Object.defineProperty(exports, "MembershipPlan", { enumerable: true, get: function () { return membership_plan_js_1.MembershipPlan; } });
const membership_subscription_js_1 = require("./membership-subscription.js");
Object.defineProperty(exports, "MembershipSubscription", { enumerable: true, get: function () { return membership_subscription_js_1.MembershipSubscription; } });
const plan_entitlement_js_1 = require("./plan-entitlement.js");
Object.defineProperty(exports, "PlanEntitlement", { enumerable: true, get: function () { return plan_entitlement_js_1.PlanEntitlement; } });
const membership_usage_js_1 = require("./membership-usage.js");
Object.defineProperty(exports, "MembershipUsage", { enumerable: true, get: function () { return membership_usage_js_1.MembershipUsage; } });
const membership_audit_log_js_1 = require("./membership-audit-log.js");
Object.defineProperty(exports, "MembershipAuditLog", { enumerable: true, get: function () { return membership_audit_log_js_1.MembershipAuditLog; } });
user_js_1.User.initModel(sequelize_js_1.sequelize);
user_profile_js_1.UserProfile.initModel(sequelize_js_1.sequelize);
user_location_js_1.UserLocation.initModel(sequelize_js_1.sequelize);
lifestyle_profile_js_1.LifestyleProfile.initModel(sequelize_js_1.sequelize);
lifestyle_preference_js_1.LifestylePreference.initModel(sequelize_js_1.sequelize);
refresh_token_js_1.RefreshToken.initModel(sequelize_js_1.sequelize);
user_like_js_1.UserLike.initModel(sequelize_js_1.sequelize);
match_js_1.Match.initModel(sequelize_js_1.sequelize);
saved_profile_js_1.SavedProfile.initModel(sequelize_js_1.sequelize);
user_block_js_1.UserBlock.initModel(sequelize_js_1.sequelize);
profile_view_js_1.ProfileView.initModel(sequelize_js_1.sequelize);
conversation_js_1.Conversation.initModel(sequelize_js_1.sequelize);
message_js_1.Message.initModel(sequelize_js_1.sequelize);
conversation_user_setting_js_1.ConversationUserSetting.initModel(sequelize_js_1.sequelize);
user_notification_js_1.UserNotification.initModel(sequelize_js_1.sequelize);
user_report_js_1.UserReport.initModel(sequelize_js_1.sequelize);
email_verification_token_js_1.EmailVerificationToken.initModel(sequelize_js_1.sequelize);
user_verification_js_1.UserVerification.initModel(sequelize_js_1.sequelize);
admin_audit_log_js_1.AdminAuditLog.initModel(sequelize_js_1.sequelize);
property_listing_js_1.PropertyListing.initModel(sequelize_js_1.sequelize);
property_listing_image_js_1.PropertyListingImage.initModel(sequelize_js_1.sequelize);
property_amenity_js_1.PropertyAmenity.initModel(sequelize_js_1.sequelize);
property_listing_amenity_js_1.PropertyListingAmenity.initModel(sequelize_js_1.sequelize);
saved_property_listing_js_1.SavedPropertyListing.initModel(sequelize_js_1.sequelize);
property_listing_report_js_1.PropertyListingReport.initModel(sequelize_js_1.sequelize);
listing_enquiry_js_1.ListingEnquiry.initModel(sequelize_js_1.sequelize);
recommendation_feedback_js_1.RecommendationFeedback.initModel(sequelize_js_1.sequelize);
assisted_matching_request_js_1.AssistedMatchingRequest.initModel(sequelize_js_1.sequelize);
membership_plan_js_1.MembershipPlan.initModel(sequelize_js_1.sequelize);
membership_subscription_js_1.MembershipSubscription.initModel(sequelize_js_1.sequelize);
plan_entitlement_js_1.PlanEntitlement.initModel(sequelize_js_1.sequelize);
membership_usage_js_1.MembershipUsage.initModel(sequelize_js_1.sequelize);
membership_audit_log_js_1.MembershipAuditLog.initModel(sequelize_js_1.sequelize);
user_js_1.User.hasOne(user_profile_js_1.UserProfile, { foreignKey: "userId", as: "profile", onDelete: "CASCADE" });
user_profile_js_1.UserProfile.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });
user_js_1.User.hasOne(user_location_js_1.UserLocation, { foreignKey: "userId", as: "location", onDelete: "CASCADE" });
user_location_js_1.UserLocation.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });
user_js_1.User.hasOne(lifestyle_profile_js_1.LifestyleProfile, { foreignKey: "userId", as: "lifestyle", onDelete: "CASCADE" });
lifestyle_profile_js_1.LifestyleProfile.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });
user_js_1.User.hasMany(lifestyle_preference_js_1.LifestylePreference, { foreignKey: "userId", as: "preferences", onDelete: "CASCADE" });
lifestyle_preference_js_1.LifestylePreference.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });
user_js_1.User.hasMany(refresh_token_js_1.RefreshToken, { foreignKey: "userId", as: "refreshTokens", onDelete: "CASCADE" });
refresh_token_js_1.RefreshToken.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });

// Phase 6A: Property listings associations
user_js_1.User.hasMany(property_listing_js_1.PropertyListing, { foreignKey: "ownerId", as: "listings", onDelete: "CASCADE" });
property_listing_js_1.PropertyListing.belongsTo(user_js_1.User, { foreignKey: "ownerId", as: "owner" });
property_listing_js_1.PropertyListing.hasMany(property_listing_image_js_1.PropertyListingImage, { foreignKey: "listingId", as: "images", onDelete: "CASCADE" });
property_listing_image_js_1.PropertyListingImage.belongsTo(property_listing_js_1.PropertyListing, { foreignKey: "listingId", as: "listing" });
property_listing_js_1.PropertyListing.belongsToMany(property_amenity_js_1.PropertyAmenity, {
  through: property_listing_amenity_js_1.PropertyListingAmenity,
  foreignKey: "listingId",
  otherKey: "amenityId",
  as: "amenities",
});
property_amenity_js_1.PropertyAmenity.belongsToMany(property_listing_js_1.PropertyListing, {
  through: property_listing_amenity_js_1.PropertyListingAmenity,
  foreignKey: "amenityId",
  otherKey: "listingId",
  as: "listings",
});

// Phase 7A: Recommendation feedback & assisted matching associations
assisted_matching_request_js_1.AssistedMatchingRequest.belongsTo(user_js_1.User, { foreignKey: "requesterId", as: "requester" });
assisted_matching_request_js_1.AssistedMatchingRequest.belongsTo(user_js_1.User, { foreignKey: "suggestedUserId", as: "suggestedUser" });
assisted_matching_request_js_1.AssistedMatchingRequest.belongsTo(user_js_1.User, { foreignKey: "assignedAdminId", as: "assignedAdmin" });

// Phase 8A: Membership & Entitlements associations
membership_plan_js_1.MembershipPlan.hasMany(plan_entitlement_js_1.PlanEntitlement, { foreignKey: "planId", as: "entitlements", onDelete: "CASCADE" });
plan_entitlement_js_1.PlanEntitlement.belongsTo(membership_plan_js_1.MembershipPlan, { foreignKey: "planId", as: "plan" });
membership_plan_js_1.MembershipPlan.hasMany(membership_subscription_js_1.MembershipSubscription, { foreignKey: "planId", as: "subscriptions" });
membership_subscription_js_1.MembershipSubscription.belongsTo(membership_plan_js_1.MembershipPlan, { foreignKey: "planId", as: "plan" });
user_js_1.User.hasMany(membership_subscription_js_1.MembershipSubscription, { foreignKey: "userId", as: "subscriptions", onDelete: "CASCADE" });
membership_subscription_js_1.MembershipSubscription.belongsTo(user_js_1.User, { foreignKey: "userId", as: "user" });
