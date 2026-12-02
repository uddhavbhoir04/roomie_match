/**
 * Matching service: the entry point other modules use for viewers, target
 * availability and compatibility. Scores are always computed here, server-side.
 */
import type { Transaction } from "sequelize";

import { AppError } from "../../utils/app-error.js";
import { hardConstraintViolations } from "./hard-constraints.js";
import type { CompatibilityResult, MatchSubject } from "./matching.types.js";
import { scoreCompatibility } from "./scoring.js";
import { findActiveUserId, isBlockedEitherWay, isComplete, loadSubject } from "./subjects.repository.js";

/** The same message for every "can't show this user" case, so responses can't be used to probe accounts. */
export const PROFILE_UNAVAILABLE = "This profile is not available";

/** The requesting user, who must have a 100% complete profile to use discovery. */
export async function requireCompleteViewer(userId: number): Promise<MatchSubject> {
  const viewer = await loadSubject(userId);
  if (!viewer || !isComplete(viewer)) {
    throw AppError.forbidden(
      "Complete your profile, lifestyle questionnaire and roommate preferences to discover roommates",
      "PROFILE_INCOMPLETE",
    );
  }
  return viewer;
}

/**
 * Resolves a target by public id and checks it may be shown to `viewer`:
 * exists, active, complete, not the viewer, no block either way and — unless
 * `requireCompatible` is false — passes every hard constraint in both directions.
 * Every failure is the same 404.
 */
export async function resolveAvailableTarget(
  viewer: MatchSubject,
  publicId: string,
  { requireCompatible = true, transaction }: { requireCompatible?: boolean; transaction?: Transaction } = {},
): Promise<MatchSubject> {
  if (publicId === viewer.publicId) {
    throw AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't do this to your own profile" }]);
  }
  const id = await findActiveUserId(publicId);
  const target = id === null ? null : await loadSubject(id, transaction);
  if (
    !target ||
    !isComplete(target) ||
    (await isBlockedEitherWay(viewer.userId, target.userId, transaction)) ||
    (requireCompatible && hardConstraintViolations(viewer, target).length > 0)
  ) {
    throw AppError.notFound(PROFILE_UNAVAILABLE);
  }
  return target;
}

export function compatibility(viewer: MatchSubject, other: MatchSubject): CompatibilityResult {
  return scoreCompatibility(viewer, other);
}
