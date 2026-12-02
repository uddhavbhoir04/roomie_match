/**
 * Blocking. A block hides both users from each other everywhere (discovery, saved
 * profiles, matches, stats), ends any match (status "blocked") and removes saved
 * profiles in both directions. Unblocking removes the block only; an ended match stays ended.
 */
import { Op, QueryTypes } from "sequelize";

import { canonicalPair, Match, SavedProfile, sequelize, User, UserBlock } from "../../models/index.js";
import { AppError } from "../../utils/app-error.js";
import { displayName } from "../matching/profile-card.serializer.js";
import { findActiveUserId } from "../matching/subjects.repository.js";

const NOT_FOUND = "User not found";

export async function blockUser(userId: number, publicId: string) {
  const targetId = await findActiveUserId(publicId);
  if (targetId === userId) {
    throw AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't block yourself" }]);
  }
  if (targetId === null) throw AppError.notFound(NOT_FOUND);
  const [one, two] = canonicalPair(userId, targetId);

  return sequelize.transaction(async (transaction) => {
    // Same lock order as like/pass, so a block and a like on the same pair can't interleave.
    await sequelize.query("SELECT id FROM users WHERE id IN (:ids) ORDER BY id FOR UPDATE", {
      replacements: { ids: [one, two] },
      type: QueryTypes.SELECT,
      transaction,
    });
    const [, created] = await UserBlock.findOrCreate({
      where: { blockerUserId: userId, blockedUserId: targetId },
      defaults: { blockerUserId: userId, blockedUserId: targetId },
      transaction,
    });
    await Match.update(
      { status: "blocked", endedAt: new Date(), endedByUserId: userId },
      { where: { userOneId: one, userTwoId: two, status: { [Op.ne]: "blocked" } }, transaction },
    );
    await SavedProfile.destroy({
      where: {
        [Op.or]: [
          { userId, savedUserId: targetId },
          { userId: targetId, savedUserId: userId },
        ],
      },
      transaction,
    });
    return { created };
  });
}

export async function unblockUser(userId: number, publicId: string) {
  const target = await User.findOne({ where: { publicId }, attributes: ["id"] });
  const removed = target ? await UserBlock.destroy({ where: { blockerUserId: userId, blockedUserId: target.id } }) : 0;
  if (!removed) throw AppError.notFound("Block not found");
}

/** Users the requester has blocked: public id and display name only. */
export async function listBlocks(userId: number) {
  const blocks = await UserBlock.findAll({ where: { blockerUserId: userId }, order: [["createdAt", "DESC"]] });
  const users = await User.findAll({
    where: { id: { [Op.in]: blocks.map((b) => b.blockedUserId) } },
    attributes: ["id", "publicId", "fullName"],
  });
  const byId = new Map(users.map((u) => [Number(u.id), u]));
  return blocks.flatMap((b) => {
    const u = byId.get(Number(b.blockedUserId));
    return u ? [{ userId: u.publicId, displayName: displayName(u.fullName), blockedAt: b.createdAt.toISOString() }] : [];
  });
}
