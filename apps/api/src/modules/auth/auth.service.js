"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
exports.getMe = getMe;
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const jwt_js_1 = require("../../utils/jwt.js");
const password_js_1 = require("../../utils/password.js");
const token_service_js_1 = require("./token.service.js");
const user_serializer_js_1 = require("./user.serializer.js");
function buildResult(user, refreshToken) {
    const { token, expiresIn } = (0, jwt_js_1.signAccessToken)(user.publicId);
    return { user: (0, user_serializer_js_1.serializeUser)(user), accessToken: token, tokenType: "Bearer", expiresIn, refreshToken };
}
function conflictFor(fields) {
    if (fields.length === 1 && fields[0].field === "email") {
        return app_error_js_1.AppError.conflict("An account with this email already exists", "EMAIL_TAKEN", fields);
    }
    if (fields.length === 1 && fields[0].field === "phone") {
        return app_error_js_1.AppError.conflict("An account with this phone number already exists", "PHONE_TAKEN", fields);
    }
    return app_error_js_1.AppError.conflict("An account with these details already exists", "CONFLICT", fields);
}
async function register(input, meta) {
    // paranoid:false — soft-deleted accounts still hold their email/phone until anonymised.
    const [emailOwner, phoneOwner] = await Promise.all([
        index_js_1.User.findOne({ where: { email: input.email }, paranoid: false, attributes: ["id"] }),
        input.phone ? index_js_1.User.findOne({ where: { phone: input.phone }, paranoid: false, attributes: ["id"] }) : null,
    ]);
    const taken = [];
    if (emailOwner)
        taken.push({ field: "email", message: "Email is already registered" });
    if (phoneOwner)
        taken.push({ field: "phone", message: "Phone number is already registered" });
    if (taken.length)
        throw conflictFor(taken);
    const passwordHash = await (0, password_js_1.hashPassword)(input.password);
    try {
        const { user, refresh } = await index_js_1.sequelize.transaction(async (transaction) => {
            const user = await index_js_1.User.create({ fullName: input.fullName, email: input.email, phone: input.phone, passwordHash }, { transaction });
            await index_js_1.UserProfile.create({ userId: user.id }, { transaction });
            const refresh = await (0, token_service_js_1.issueRefreshToken)(user.id, meta, { transaction });
            return { user, refresh };
        });
        // Reload through the default scope so defaults (publicId, timestamps) are present and the hash is excluded.
        const fresh = await index_js_1.User.findByPk(user.id);
        return buildResult(fresh, refresh.raw);
    }
    catch (error) {
        // Two concurrent registrations can both pass the pre-check; the unique index decides.
        if (error instanceof sequelize_1.UniqueConstraintError) {
            const fields = error.errors.map((e) => e.path?.includes("phone")
                ? { field: "phone", message: "Phone number is already registered" }
                : { field: "email", message: "Email is already registered" });
            throw conflictFor(fields);
        }
        throw error;
    }
}
async function login(input, meta) {
    const user = await index_js_1.User.scope("withPassword").findOne({ where: { email: input.email } });
    // Same message and similar timing whether the email is unknown or the password is wrong.
    const valid = await (0, password_js_1.verifyPassword)(input.password, user?.passwordHash);
    if (!user || !valid) {
        throw app_error_js_1.AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
    }
    if (user.accountStatus !== "active") {
        throw app_error_js_1.AppError.forbidden("This account is not active. Contact support.", "ACCOUNT_SUSPENDED");
    }
    await user.update({ lastLoginAt: new Date() });
    const refresh = await (0, token_service_js_1.issueRefreshToken)(user.id, meta);
    return buildResult(user, refresh.raw);
}
async function refresh(rawRefreshToken, meta) {
    if (!rawRefreshToken) {
        throw app_error_js_1.AppError.unauthorized("No active session. Please log in.", "REFRESH_TOKEN_INVALID");
    }
    const { user, raw } = await (0, token_service_js_1.rotateRefreshToken)(rawRefreshToken, meta);
    return buildResult(user, raw);
}
async function logout(rawRefreshToken) {
    if (!rawRefreshToken)
        return { sessionRevoked: false };
    return { sessionRevoked: await (0, token_service_js_1.revokeSessionByRawToken)(rawRefreshToken) };
}
async function getMe(userId) {
    const user = await index_js_1.User.findByPk(userId);
    if (!user)
        throw app_error_js_1.AppError.notFound("User not found");
    return (0, user_serializer_js_1.serializeUser)(user);
}
