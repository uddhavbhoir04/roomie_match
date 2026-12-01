import type { InferAttributes, Transaction } from "sequelize";

import { SUPPORTED_LOCATIONS, isSupportedLocality, type CitySlug } from "../../config/locations.js";
import { sequelize, User, UserLocation, UserProfile } from "../../models/index.js";
import { AppError, type FieldError } from "../../utils/app-error.js";
import { refreshCompletion } from "./completion.service.js";
import type { CompletionResult } from "./completion.js";
import type { CreateProfileInput, UpdateProfileInput } from "./profile.validator.js";
import { serializeProfile, type ProfileDto } from "./profile.serializer.js";

const PROFILE_FIELDS = [
  "profileImage",
  "age",
  "gender",
  "occupation",
  "companyName",
  "bio",
  "foodPreference",
  "roomRequirement",
  "moveInDate",
  "budgetMin",
  "budgetMax",
] as const;

async function loadUser(userId: number): Promise<User> {
  const user = await User.findByPk(userId);
  if (!user) throw AppError.notFound("User not found");
  return user;
}

export async function getProfile(userId: number): Promise<ProfileDto> {
  const [user, profile, location] = await Promise.all([
    loadUser(userId),
    UserProfile.findOne({ where: { userId } }),
    UserLocation.findOne({ where: { userId } }),
  ]);
  return serializeProfile(user, profile, location);
}

export async function getCompletion(userId: number): Promise<CompletionResult> {
  return refreshCompletion(userId);
}

/**
 * Shared write path for POST (full) and PUT (partial).
 * Ownership is implicit: the userId always comes from the verified access token.
 */
export async function saveProfile(userId: number, input: CreateProfileInput | UpdateProfileInput): Promise<ProfileDto> {
  await sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) throw AppError.notFound("User not found");

    const [profile] = await UserProfile.findOrCreate({ where: { userId }, defaults: { userId }, transaction });
    const location = await UserLocation.findOne({ where: { userId }, transaction });

    // Budget must stay ordered even when only one side is updated.
    const nextMin = input.budgetMin ?? profile.budgetMin;
    const nextMax = input.budgetMax ?? profile.budgetMax;
    if (nextMin != null && nextMax != null && nextMin > nextMax) {
      throw AppError.unprocessable("Validation failed", [
        { field: input.budgetMin !== undefined ? "budgetMin" : "budgetMax", message: "budgetMin must be less than or equal to budgetMax" },
      ]);
    }

    if (input.fullName !== undefined) {
      await user.update({ fullName: input.fullName }, { transaction });
    }

    const profilePatch = Object.fromEntries(
      PROFILE_FIELDS.filter((field) => input[field] !== undefined).map((field) => [field, input[field]]),
    ) as Partial<InferAttributes<UserProfile>>;
    if (Object.keys(profilePatch).length) await profile.update(profilePatch, { transaction });

    await saveLocation(userId, location, input, transaction);
    await refreshCompletion(userId, transaction);
  });

  return getProfile(userId);
}

async function saveLocation(
  userId: number,
  existing: UserLocation | null,
  input: CreateProfileInput | UpdateProfileInput,
  transaction: Transaction,
) {
  const touched = ["city", "preferredLocalities", "latitude", "longitude"].some(
    (k) => input[k as keyof typeof input] !== undefined,
  );
  if (!touched) return;

  const city = (input.city ?? existing?.city) as CitySlug | undefined;
  // Changing city invalidates old localities, so require new ones alongside it.
  const localities =
    input.preferredLocalities ?? (input.city && input.city !== existing?.city ? undefined : existing?.preferredLocalities);

  const errors: FieldError[] = [];
  if (!city) errors.push({ field: "city", message: "City is required to save a location" });
  if (!localities?.length) {
    errors.push({ field: "preferredLocalities", message: "Choose at least one locality for this city" });
  }
  if (city && localities) {
    const unknown = localities.filter((l) => !isSupportedLocality(city, l));
    if (unknown.length) {
      const supported = Object.keys(SUPPORTED_LOCATIONS[city].localities).join(", ");
      errors.push({
        field: "preferredLocalities",
        message: `Unsupported locality for ${city}: ${unknown.join(", ")}. Supported: ${supported}`,
      });
    }
  }
  if (errors.length) throw AppError.unprocessable("Validation failed", errors);

  const patch = {
    city: city!,
    preferredLocalities: localities!,
    ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
    ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
  };

  if (existing) await existing.update(patch, { transaction });
  else await UserLocation.create({ userId, ...patch }, { transaction });
}
