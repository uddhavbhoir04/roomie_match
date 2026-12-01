import { sequelize } from "../database/sequelize.js";

import { LifestylePreference } from "./lifestyle-preference.js";
import { LifestyleProfile } from "./lifestyle-profile.js";
import { RefreshToken } from "./refresh-token.js";
import { User } from "./user.js";
import { UserLocation } from "./user-location.js";
import { UserProfile } from "./user-profile.js";

User.initModel(sequelize);
UserProfile.initModel(sequelize);
UserLocation.initModel(sequelize);
LifestyleProfile.initModel(sequelize);
LifestylePreference.initModel(sequelize);
RefreshToken.initModel(sequelize);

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

export { sequelize, User, UserProfile, UserLocation, LifestyleProfile, LifestylePreference, RefreshToken };
