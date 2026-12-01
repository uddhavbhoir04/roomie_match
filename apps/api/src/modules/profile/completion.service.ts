import type { Transaction } from "sequelize";

import { LifestylePreference, LifestyleProfile, UserLocation, UserProfile } from "../../models/index.js";
import { serializeLifestyle } from "../lifestyle/lifestyle.serializer.js";
import { calculateCompletion, type CompletionResult } from "./completion.js";

/**
 * Recomputes the user's completion from stored data and persists the percentage.
 * The percentage is only ever written here — clients cannot set it.
 */
export async function refreshCompletion(userId: number, transaction?: Transaction): Promise<CompletionResult> {
  const [profile, location, lifestyle, preferenceCount] = await Promise.all([
    UserProfile.findOne({ where: { userId }, transaction }),
    UserLocation.findOne({ where: { userId }, transaction }),
    LifestyleProfile.findOne({ where: { userId }, transaction }),
    LifestylePreference.count({ where: { userId }, transaction }),
  ]);

  const result = calculateCompletion({
    values: {
      ...(profile?.get({ plain: true }) ?? {}),
      city: location?.city,
      preferredLocalities: location?.preferredLocalities,
      ...(lifestyle ? serializeLifestyle(lifestyle) : {}),
    },
    preferenceCount,
  });

  if (profile && profile.profileCompletionPercentage !== result.completionPercentage) {
    await profile.update({ profileCompletionPercentage: result.completionPercentage }, { transaction });
  } else if (!profile) {
    await UserProfile.create({ userId, profileCompletionPercentage: result.completionPercentage }, { transaction });
  }

  return result;
}
