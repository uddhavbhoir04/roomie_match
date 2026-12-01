import type { User } from "../../models/index.js";

/** The only shape in which a user leaves the API. Never includes the password hash or internal id. */
export interface SafeUserDto {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  accountStatus: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  createdAt: string;
}

export function serializeUser(user: User): SafeUserDto {
  return {
    id: user.publicId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    accountStatus: user.accountStatus,
    isEmailVerified: Boolean(user.isEmailVerified),
    isPhoneVerified: Boolean(user.isPhoneVerified),
    createdAt: user.createdAt.toISOString(),
  };
}
