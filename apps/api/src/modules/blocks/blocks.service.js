"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blockUser = blockUser;
exports.unblockUser = unblockUser;
exports.listBlocks = listBlocks;
/**
 * Blocking. A block hides both users from each other everywhere (discovery, saved
 * profiles, matches, stats), ends any match (status "blocked") and removes saved
 * profiles in both directions. Unblocking removes the block only; an ended match stays ended.
 */
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const app_error_js_1 = require("../../utils/app-error.js");
const profile_card_serializer_js_1 = require("../matching/profile-card.serializer.js");
const subjects_repository_js_1 = require("../matching/subjects.repository.js");
const NOT_FOUND = "User not found";
async function blockUser(userId, publicId) {
    const targetId = await (0, subjects_repository_js_1.findActiveUserId)(publicId);
    if (targetId === userId) {
        throw app_error_js_1.AppError.unprocessable("Validation failed", [{ field: "userId", message: "You can't block yourself" }]);
    }
    if (targetId === null)
        throw app_error_js_1.AppError.notFound(NOT_FOUND);
    const [one, two] = (0, index_js_1.canonicalPair)(userId, targetId);
    return index_js_1.sequelize.transaction(async (transaction) => {
        // Same lock order as like/pass, so a block and a like on the same pair can't interleave.
        await index_js_1.sequelize.query("SELECT id FROM users WHERE id IN (:ids) ORDER BY id FOR UPDATE", {
            replacements: { ids: [one, two] },
            type: sequelize_1.QueryTypes.SELECT,
            transaction,
        });
        const [, created] = await index_js_1.UserBlock.findOrCreate({
            where: { blockerUserId: userId, blockedUserId: targetId },
            defaults: { blockerUserId: userId, blockedUserId: targetId },
            transaction,
        });
        await index_js_1.Match.update({ status: "blocked", endedAt: new Date(), endedByUserId: userId }, { where: { userOneId: one, userTwoId: two, status: { [sequelize_1.Op.ne]: "blocked" } }, transaction });
        await index_js_1.SavedProfile.destroy({
            where: {
                [sequelize_1.Op.or]: [
                    { userId, savedUserId: targetId },
                    { userId: targetId, savedUserId: userId },
                ],
            },
            transaction,
        });
        return { created };
    });
}
async function unblockUser(userId, publicId) {
    const target = await index_js_1.User.findOne({ where: { publicId }, attributes: ["id"] });
    const removed = target ? await index_js_1.UserBlock.destroy({ where: { blockerUserId: userId, blockedUserId: target.id } }) : 0;
    if (!removed)
        throw app_error_js_1.AppError.notFound("Block not found");
}
/** Users the requester has blocked: public id and display name only. */
async function listBlocks(userId) {
    const blocks = await index_js_1.UserBlock.findAll({ where: { blockerUserId: userId }, order: [["createdAt", "DESC"]] });
    const users = await index_js_1.User.findAll({
        where: { id: { [sequelize_1.Op.in]: blocks.map((b) => b.blockedUserId) } },
        attributes: ["id", "publicId", "fullName"],
    });
    const byId = new Map(users.map((u) => [Number(u.id), u]));
    return blocks.flatMap((b) => {
        const u = byId.get(Number(b.blockedUserId));
        return u ? [{ userId: u.publicId, displayName: (0, profile_card_serializer_js_1.displayName)(u.fullName), blockedAt: b.createdAt.toISOString() }] : [];
    });
}
