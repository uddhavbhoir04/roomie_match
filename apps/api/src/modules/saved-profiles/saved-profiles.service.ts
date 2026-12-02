import { QueryTypes } from "sequelize";

import { SavedProfile, sequelize } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { buildPagination, offsetOf } from "../../utils/pagination.js";
import { SAVED_VISIBLE_FROM_SQL } from "../discovery/discovery.service.js";
import { compatibility, requireCompleteViewer, resolveAvailableTarget } from "../matching/matching.service.js";
import { serializeProfileCard } from "../matching/profile-card.serializer.js";
import { findActiveUserId, loadSubject, loadSubjects } from "../matching/subjects.repository.js";

/** Saves a discoverable profile. Idempotent: saving twice keeps one row. */
export async function saveProfile(userId: number, publicId: string) {
  const viewer = await requireCompleteViewer(userId);
  const target = await resolveAvailableTarget(viewer, publicId);
  const [row, created] = await SavedProfile.findOrCreate({
    where: { userId, savedUserId: target.userId },
    defaults: { userId, savedUserId: target.userId },
  });
  return {
    created,
    saved: { savedAt: row.createdAt.toISOString(), user: serializeProfileCard(target, { compatibility: compatibility(viewer, target) }) },
  };
}

/** Saved profiles that are still visible: active, complete, not blocked either way. */
export async function listSaved(userId: number, page: number, limit: number) {
  const replacements = { me: userId, limit, offset: offsetOf(page, limit) };
  const [countRow] = await sequelize.query<{ total: number }>(`SELECT COUNT(*) AS total ${SAVED_VISIBLE_FROM_SQL}`, {
    replacements,
    type: QueryTypes.SELECT,
  });
  const rows = await sequelize.query<{ savedUserId: number; savedAt: Date }>(
    `SELECT s.saved_user_id AS savedUserId, s.created_at AS savedAt ${SAVED_VISIBLE_FROM_SQL}
      ORDER BY s.created_at DESC, s.id DESC LIMIT :limit OFFSET :offset`,
    { replacements, type: QueryTypes.SELECT },
  );

  const viewer = await loadSubject(userId);
  const subjects = await loadSubjects(rows.map((r) => Number(r.savedUserId)));
  const profiles = rows.flatMap((r) => {
    const s = subjects.get(Number(r.savedUserId));
    if (!s) return [];
    return [
      {
        savedAt: new Date(r.savedAt).toISOString(),
        user: serializeProfileCard(s, { compatibility: viewer ? compatibility(viewer, s) : undefined }),
      },
    ];
  });
  return { profiles, pagination: buildPagination(page, limit, Number(countRow?.total ?? 0)) };
}

/** Removes a saved profile. 404 if it wasn't saved (or the id is unknown) — same response either way. */
export async function removeSaved(userId: number, publicId: string) {
  const targetId = await findActiveUserId(publicId);
  const removed = targetId === null ? 0 : await SavedProfile.destroy({ where: { userId, savedUserId: targetId } });
  if (!removed) throw AppError.notFound("Saved profile not found");
}
