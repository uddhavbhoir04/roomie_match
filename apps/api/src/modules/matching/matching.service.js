"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFILE_UNAVAILABLE = void 0;
exports.requireCompleteViewer = requireCompleteViewer;
exports.resolveAvailableTarget = resolveAvailableTarget;
exports.compatibility = compatibility;
const app_error_js_1 = require("../../utils/app-error.js");
const hard_constraints_js_1 = require("./hard-constraints.js");
const scoring_js_1 = require("./scoring.js");
const subjects_repository_js_1 = require("./subjects.repository.js");
/** The same message for every "can't show this user" case, so responses can't be used to probe accounts. */
exports.PROFILE_UNAVAILABLE = "This profile is not available";
/** The requesting user, who must have a 100% complete profile to use discovery. */
async function requireCompleteViewer(userId) {
    const viewer = await (0, subjects_repository_js_1.loadSubject)(userId);
    if (!viewer || !(0, subjects_repository_js_1.isComplete)(viewer)) {
        throw app_error_js_1.AppError.forbidden("Complete your profile, lifestyle questionnaire and roommate preferences to discover roommates", "PROFILE_INCOMPLETE");
    }
    return viewer;
}
/**
 * Resolves a target by public id and checks it may be shown to `viewer`:
 * exists, active, complete, not the viewer, no block either way and — unless
 * `requireCompatible` is false — passes every hard constraint in both directions.
 * Every failure is the same 404.
 */
async function resolveAvailableTarget(viewer, publicId, { requireCompatible = true, transaction } = {}) {
    if (publicId === viewer.publicId) {
        throw app_error_js_1.AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't do this to your own profile" }]);
    }
    const id = await (0, subjects_repository_js_1.findActiveUserId)(publicId);
    const target = id === null ? null : await (0, subjects_repository_js_1.loadSubject)(id, transaction);
    if (!target ||
        !(0, subjects_repository_js_1.isComplete)(target) ||
        (await (0, subjects_repository_js_1.isBlockedEitherWay)(viewer.userId, target.userId, transaction)) ||
        (requireCompatible && (0, hard_constraints_js_1.hardConstraintViolations)(viewer, target).length > 0)) {
        throw app_error_js_1.AppError.notFound(exports.PROFILE_UNAVAILABLE);
    }
    return target;
}
function compatibility(viewer, other) {
    return (0, scoring_js_1.scoreCompatibility)(viewer, other);
}
