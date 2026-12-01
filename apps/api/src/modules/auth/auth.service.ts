import { UniqueConstraintError } from "sequelize";

import { sequelize, User, UserProfile } from "../../models/index.js";
import { AppError, type FieldError } from "../../utils/app-error.js";
import { signAccessToken } from "../../utils/jwt.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import type { LoginInput, RegisterInput } from "./auth.validator.js";
import { issueRefreshToken, revokeSessionByRawToken, rotateRefreshToken, type ClientMeta } from "./token.service.js";
import { serializeUser, type SafeUserDto } from "./user.serializer.js";

export interface AuthResult {
  user: SafeUserDto;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  /** Raw refresh token — set as an httpOnly cookie by the controller, never put in a JSON body. */
  refreshToken: string;
}

function buildResult(user: User, refreshToken: string): AuthResult {
  const { token, expiresIn } = signAccessToken(user.publicId);
  return { user: serializeUser(user), accessToken: token, tokenType: "Bearer", expiresIn, refreshToken };
}

function conflictFor(fields: FieldError[]) {
  if (fields.length === 1 && fields[0]!.field === "email") {
    return AppError.conflict("An account with this email already exists", "EMAIL_TAKEN", fields);
  }
  if (fields.length === 1 && fields[0]!.field === "phone") {
    return AppError.conflict("An account with this phone number already exists", "PHONE_TAKEN", fields);
  }
  return AppError.conflict("An account with these details already exists", "CONFLICT", fields);
}

export async function register(input: RegisterInput, meta: ClientMeta): Promise<AuthResult> {
  // paranoid:false — soft-deleted accounts still hold their email/phone until anonymised.
  const [emailOwner, phoneOwner] = await Promise.all([
    User.findOne({ where: { email: input.email }, paranoid: false, attributes: ["id"] }),
    input.phone ? User.findOne({ where: { phone: input.phone }, paranoid: false, attributes: ["id"] }) : null,
  ]);
  const taken: FieldError[] = [];
  if (emailOwner) taken.push({ field: "email", message: "Email is already registered" });
  if (phoneOwner) taken.push({ field: "phone", message: "Phone number is already registered" });
  if (taken.length) throw conflictFor(taken);

  const passwordHash = await hashPassword(input.password);

  try {
    const { user, refresh } = await sequelize.transaction(async (transaction) => {
      const user = await User.create(
        { fullName: input.fullName, email: input.email, phone: input.phone, passwordHash },
        { transaction },
      );
      await UserProfile.create({ userId: user.id }, { transaction });
      const refresh = await issueRefreshToken(user.id, meta, { transaction });
      return { user, refresh };
    });
    // Reload through the default scope so defaults (publicId, timestamps) are present and the hash is excluded.
    const fresh = await User.findByPk(user.id);
    return buildResult(fresh!, refresh.raw);
  } catch (error) {
    // Two concurrent registrations can both pass the pre-check; the unique index decides.
    if (error instanceof UniqueConstraintError) {
      const fields = error.errors.map((e) =>
        e.path?.includes("phone")
          ? { field: "phone", message: "Phone number is already registered" }
          : { field: "email", message: "Email is already registered" },
      );
      throw conflictFor(fields);
    }
    throw error;
  }
}

export async function login(input: LoginInput, meta: ClientMeta): Promise<AuthResult> {
  const user = await User.scope("withPassword").findOne({ where: { email: input.email } });

  // Same message and similar timing whether the email is unknown or the password is wrong.
  const valid = await verifyPassword(input.password, user?.passwordHash);
  if (!user || !valid) {
    throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  }
  if (user.accountStatus !== "active") {
    throw AppError.forbidden("This account is not active. Contact support.", "ACCOUNT_SUSPENDED");
  }

  await user.update({ lastLoginAt: new Date() });
  const refresh = await issueRefreshToken(user.id, meta);
  return buildResult(user, refresh.raw);
}

export async function refresh(rawRefreshToken: string | undefined, meta: ClientMeta): Promise<AuthResult> {
  if (!rawRefreshToken) {
    throw AppError.unauthorized("No active session. Please log in.", "REFRESH_TOKEN_INVALID");
  }
  const { user, raw } = await rotateRefreshToken(rawRefreshToken, meta);
  return buildResult(user, raw);
}

export async function logout(rawRefreshToken: string | undefined): Promise<{ sessionRevoked: boolean }> {
  if (!rawRefreshToken) return { sessionRevoked: false };
  return { sessionRevoked: await revokeSessionByRawToken(rawRefreshToken) };
}

export async function getMe(userId: number): Promise<SafeUserDto> {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.notFound("User not found");
  return serializeUser(user);
}
