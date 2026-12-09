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
];
