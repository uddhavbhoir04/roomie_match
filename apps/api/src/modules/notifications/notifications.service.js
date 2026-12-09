"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeNotification = serializeNotification;
exports.createNotification = createNotification;
exports.listNotifications = listNotifications;
exports.getUnreadCount = getUnreadCount;
exports.markNotificationRead = markNotificationRead;
exports.markAllNotificationsRead = markAllNotificationsRead;
const sequelize_1 = require("sequelize");
const index_js_1 = require("../../models/index.js");
const realtime_js_1 = require("../../socket/realtime.js");
const app_error_js_1 = require("../../utils/app-error.js");
const pagination_js_1 = require("../../utils/pagination.js");
function serializeNotification(n) {
    return {
        notificationId: n.publicId,
        type: n.type,
        title: n.title,
        body: n.body,
        referenceId: n.referenceId,
        isRead: Boolean(n.isRead),
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
    };
}
/**
 * Creates a private in-app notification for `userId` and emits `notification:new`
 * to that user's personal Socket.IO room if connected.
 */
async function createNotification(input, transaction) {
    const row = await index_js_1.UserNotification.create({
        userId: input.userId,
        type: input.type,
        title: input.title.slice(0, 150),
        body: input.body.slice(0, 500),
        referenceId: input.referenceId ?? null,
    }, { transaction });
    await row.reload({ transaction });
    const dto = serializeNotification(row);
    let publicId = input.recipientPublicId;
    if (!publicId && !transaction) {
        const user = await index_js_1.User.findByPk(input.userId, { attributes: ["publicId"] });
        publicId = user?.publicId;
    }
    if (publicId && !transaction) {
        (0, realtime_js_1.emitToUser)(publicId, "notification:new", { notification: dto });
    }
    return dto;
}
async function listNotifications(userId, q) {
    const where = {
        userId,
        ...(q.unreadOnly ? { isRead: false } : {}),
    };
    const { rows, count } = await index_js_1.UserNotification.findAndCountAll({
        where,
        order: [["id", "DESC"]],
        limit: q.limit,
        offset: (0, pagination_js_1.offsetOf)(q.page, q.limit),
    });
    const unreadCount = await index_js_1.UserNotification.count({ where: { userId, isRead: false } });
    return {
        notifications: rows.map(serializeNotification),
        unreadCount,
        pagination: (0, pagination_js_1.buildPagination)(q.page, q.limit, count),
    };
}
async function getUnreadCount(userId) {
    const unreadCount = await index_js_1.UserNotification.count({ where: { userId, isRead: false } });
    return { unreadCount };
}
async function markNotificationRead(userId, notificationId) {
    const notification = await index_js_1.UserNotification.findOne({
        where: { publicId: notificationId, userId },
    });
    if (!notification) {
        throw app_error_js_1.AppError.notFound("Notification not found");
    }
    if (!notification.isRead) {
        await notification.update({ isRead: true, readAt: new Date() });
        await notification.reload();
    }
    return { notification: serializeNotification(notification) };
}
async function markAllNotificationsRead(userId) {
    const now = new Date();
    const [updatedCount] = await index_js_1.UserNotification.update({ isRead: true, readAt: now }, { where: { userId, isRead: false, id: { [sequelize_1.Op.gt]: 0 } } });
    return { updatedCount };
}
