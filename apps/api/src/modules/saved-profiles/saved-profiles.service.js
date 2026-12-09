"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveProfile = saveProfile;
exports.listSaved = listSaved;
exports.removeSaved = removeSaved;
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const pagination_js_1 = require("../../utils/pagination.js");
const discovery_service_js_1 = require("../discovery/discovery.service.js");
const matching_service_js_1 = require("../matching/matching.service.js");
const profile_card_serializer_js_1 = require("../matching/profile-card.serializer.js");
const subjects_repository_js_1 = require("../matching/subjects.repository.js");
/** Saves a discoverable profile. Idempotent: saving twice keeps one row. */
async function saveProfile(userId, publicId) {
    const viewer = await (0, matching_service_js_1.requireCompleteViewer)(userId);
    const target = await (0, matching_service_js_1.resolveAvailableTarget)(viewer, publicId);
    const [row, created] = await index_js_1.SavedProfile.findOrCreate({
        where: { userId, savedUserId: target.userId },
        defaults: { userId, savedUserId: target.userId },
    });
    return {
        created,
        saved: { savedAt: row.createdAt.toISOString(), user: (0, profile_card_serializer_js_1.serializeProfileCard)(target, { compatibility: (0, matching_service_js_1.compatibility)(viewer, target) }) },
    };
}
/** Saved profiles that are still visible: active, complete, not blocked either way. */
async function listSaved(userId, page, limit) {
    const replacements = { me: userId, limit, offset: (0, pagination_js_1.offsetOf)(page, limit) };
    const [countRow] = await index_js_1.sequelize.query(`SELECT COUNT(*) AS total ${discovery_service_js_1.SAVED_VISIBLE_FROM_SQL}`, {
        replacements,
        type: sequelize_1.QueryTypes.SELECT,
    });
    const rows = await index_js_1.sequelize.query(`SELECT s.saved_user_id AS savedUserId, s.created_at AS savedAt ${discovery_service_js_1.SAVED_VISIBLE_FROM_SQL}
      ORDER BY s.created_at DESC, s.id DESC LIMIT :limit OFFSET :offset`, { replacements, type: sequelize_1.QueryTypes.SELECT });
    const viewer = await (0, subjects_repository_js_1.loadSubject)(userId);
    const subjects = await (0, subjects_repository_js_1.loadSubjects)(rows.map((r) => Number(r.savedUserId)));
    const profiles = rows.flatMap((r) => {
        const s = subjects.get(Number(r.savedUserId));
        if (!s)
            return [];
        return [
            {
                savedAt: new Date(r.savedAt).toISOString(),
                user: (0, profile_card_serializer_js_1.serializeProfileCard)(s, { compatibility: viewer ? (0, matching_service_js_1.compatibility)(viewer, s) : undefined }),
            },
        ];
    });
    return { profiles, pagination: (0, pagination_js_1.buildPagination)(page, limit, Number(countRow?.total ?? 0)) };
}
/** Removes a saved profile. 404 if it wasn't saved (or the id is unknown) — same response either way. */
async function removeSaved(userId, publicId) {
    const targetId = await (0, subjects_repository_js_1.findActiveUserId)(publicId);
    const removed = targetId === null ? 0 : await index_js_1.SavedProfile.destroy({ where: { userId, savedUserId: targetId } });
    if (!removed)
        throw app_error_js_1.AppError.notFound("Saved profile not found");
}
