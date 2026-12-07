import { sequelize } from "../database/sequelize.js";

import { Conversation } from "./conversation.js";
import { ConversationUserSetting } from "./conversation-user-setting.js";
import { LifestylePreference } from "./lifestyle-preference.js";
import { LifestyleProfile } from "./lifestyle-profile.js";
import { canonicalPair, Match } from "./match.js";
import { Message, type MessageType } from "./message.js";
import { ProfileView } from "./profile-view.js";
import { RefreshToken } from "./refresh-token.js";
import { SavedProfile } from "./saved-profile.js";
import { User } from "./user.js";
import { UserBlock } from "./user-block.js";
import { UserLike } from "./user-like.js";
import { UserLocation } from "./user-location.js";
import { UserNotification, type NotificationType } from "./user-notification.js";
import { UserProfile } from "./user-profile.js";
import { UserReport } from "./user-report.js";

User.initModel(sequelize);
UserProfile.initModel(sequelize);
UserLocation.initModel(sequelize);
LifestyleProfile.initModel(sequelize);
LifestylePreference.initModel(sequelize);
RefreshToken.initModel(sequelize);
UserLike.initModel(sequelize);
Match.initModel(sequelize);
SavedProfile.initModel(sequelize);
UserBlock.initModel(sequelize);
ProfileView.initModel(sequelize);
Conversation.initModel(sequelize);
Message.initModel(sequelize);
ConversationUserSetting.initModel(sequelize);
UserNotification.initModel(sequelize);
UserReport.initModel(sequelize);

User.hasOne(UserProfile, { foreignKey: "userId", as: "profile", onDelete: "CASCADE" });
UserProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasOne(UserLocation, { foreignKey: "userId", as: "location", onDelete: "CASCADE" });
UserLocation.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasOne(LifestyleProfile, { foreignKey: "userId", as: "lifestyle", onDelete: "CASCADE" });
LifestyleProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(LifestylePreference, { foreignKey: "userId", as: "preferences", onDelete: "CASCADE" });
LifestylePreference.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(RefreshToken, { foreignKey: "userId", as: "refreshTokens", onDelete: "CASCADE" });
RefreshToken.belongsTo(User, { foreignKey: "userId", as: "user" });

// Phase 3 tables are queried by id (no eager-loading associations needed); FKs live in the migrations.

export {
  canonicalPair,
  sequelize,
  User,
  UserProfile,
  UserLocation,
  LifestyleProfile,
  LifestylePreference,
  RefreshToken,
  UserLike,
  Match,
  SavedProfile,
  UserBlock,
  ProfileView,
  Conversation,
  Message,
  ConversationUserSetting,
  UserNotification,
  UserReport,
};
export type { MessageType, NotificationType };
