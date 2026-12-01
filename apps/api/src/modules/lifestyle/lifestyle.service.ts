import { LifestylePreference, LifestyleProfile, sequelize } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { refreshCompletion } from "../profile/completion.service.js";
import {
  serializeLifestyle,
  serializePreference,
  toSqlTime,
  type LifestyleDto,
  type PreferenceDto,
} from "./lifestyle.serializer.js";
import type { CreateLifestyleInput, SavePreferencesInput, UpdateLifestyleInput } from "./lifestyle.validator.js";

/** API (camelCase, "HH:mm") → model attributes. Only fields present in the input are included. */
function toModelPatch(input: CreateLifestyleInput | UpdateLifestyleInput) {
  const { sleepTime, wakeUpTime, ...rest } = input;
  return {
    ...rest,
    ...(sleepTime !== undefined ? { sleepTime: toSqlTime(sleepTime) } : {}),
    ...(wakeUpTime !== undefined ? { wakeupTime: toSqlTime(wakeUpTime) } : {}),
  };
}

export async function getLifestyle(userId: number): Promise<LifestyleDto> {
  const lifestyle = await LifestyleProfile.findOne({ where: { userId } });
  if (!lifestyle) throw AppError.notFound("Lifestyle profile not found. Create it with POST /api/v1/lifestyle");
  return serializeLifestyle(lifestyle);
}

/** POST — creates the lifestyle profile, or replaces all answers if it already exists. */
export async function upsertLifestyle(userId: number, input: CreateLifestyleInput): Promise<{ lifestyle: LifestyleDto; created: boolean }> {
  return sequelize.transaction(async (transaction) => {
    const patch = {
      temperaturePreference: null,
      hobbies: null,
      ...toModelPatch(input),
    };
    const existing = await LifestyleProfile.findOne({ where: { userId }, transaction, lock: transaction.LOCK.UPDATE });
    const lifestyle = existing
      ? await existing.update(patch, { transaction })
      : await LifestyleProfile.create({ userId, ...patch }, { transaction });
    await refreshCompletion(userId, transaction);
    return { lifestyle: serializeLifestyle(lifestyle), created: !existing };
  });
}

/** PUT — partial update of an existing lifestyle profile. */
export async function updateLifestyle(userId: number, input: UpdateLifestyleInput): Promise<LifestyleDto> {
  return sequelize.transaction(async (transaction) => {
    const lifestyle = await LifestyleProfile.findOne({ where: { userId }, transaction, lock: transaction.LOCK.UPDATE });
    if (!lifestyle) throw AppError.notFound("Lifestyle profile not found. Create it with POST /api/v1/lifestyle");
    await lifestyle.update(toModelPatch(input), { transaction });
    await refreshCompletion(userId, transaction);
    return serializeLifestyle(lifestyle);
  });
}

/** Ordered by ENUM definition order (MySQL sorts ENUMs by index), i.e. questionnaire order. */
export async function getPreferences(userId: number): Promise<PreferenceDto[]> {
  const rows = await LifestylePreference.findAll({ where: { userId }, order: [["preferenceKey", "ASC"]] });
  return rows.map(serializePreference);
}

/** Upserts each provided preference by key. Keys not in the request are left unchanged. */
export async function savePreferences(userId: number, input: SavePreferencesInput): Promise<PreferenceDto[]> {
  await sequelize.transaction(async (transaction) => {
    for (const p of input.preferences) {
      const values = {
        preferenceValue: p.preferenceValue,
        importanceLevel: p.importanceLevel,
        isNonNegotiable: p.isNonNegotiable,
      };
      const existing = await LifestylePreference.findOne({
        where: { userId, preferenceKey: p.preferenceKey },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (existing) await existing.update(values, { transaction });
      else await LifestylePreference.create({ userId, preferenceKey: p.preferenceKey, ...values }, { transaction });
    }
    await refreshCompletion(userId, transaction);
  });
  return getPreferences(userId);
}
