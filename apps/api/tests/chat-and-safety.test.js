"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const vitest_1 = require("vitest");
const index_js_1 = require("../src/models/index.js");
const chat_service_js_1 = require("../src/modules/chat/chat.service.js");
const helpers_js_1 = require("./helpers.js");
async function createMutualMatch(a, b) {
    const first = await (0, helpers_js_1.act)(a, b, "LIKE");
    (0, vitest_1.expect)(first.status).toBe(200);
    const second = await (0, helpers_js_1.act)(b, a, "LIKE");
    (0, vitest_1.expect)(second.status).toBe(200);
    (0, vitest_1.expect)(second.body.data.isMatch).toBe(true);
    return {
        matchId: second.body.data.match.matchId,
        conversationId: second.body.data.match.conversationId,
    };
}
(0, vitest_1.describe)("Phase 4A: Chat, Notifications, and Safety APIs", () => {
    (0, vitest_1.it)("creates a conversation automatically on mutual match and prevents duplicates under concurrency", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const { matchId, conversationId } = await createMutualMatch(a, b);
        (0, vitest_1.expect)(conversationId).toBeTruthy();
        const matchRow = await index_js_1.Match.findOne({ where: { publicId: matchId } });
        (0, vitest_1.expect)(matchRow).not.toBeNull();
        const convs = await Promise.all([
            (0, chat_service_js_1.ensureConversationForMatch)(matchRow),
            (0, chat_service_js_1.ensureConversationForMatch)(matchRow),
            (0, chat_service_js_1.ensureConversationForMatch)(matchRow),
        ]);
        (0, vitest_1.expect)(new Set(convs.map((c) => c.publicId)).size).toBe(1);
        (0, vitest_1.expect)(await index_js_1.Conversation.count({ where: { matchId: Number(matchRow.id) } })).toBe(1);
    });
    (0, vitest_1.it)("blocks non-participants and unmatched users from accessing conversations or messages", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const outsider = await (0, helpers_js_1.onboardedUser)();
        const { conversationId, matchId } = await createMutualMatch(a, b);
        // Outsider cannot read conversation, read messages, or send messages (404 IDOR protection).
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/chat/conversations/${conversationId}`).set((0, helpers_js_1.bearer)(outsider.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/chat/conversations/${conversationId}/messages`).set((0, helpers_js_1.bearer)(outsider.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(outsider.token))
            .send({ message: "Hello" })).status).toBe(404);
        // Unmatching makes the conversation read-only (403 CONVERSATION_READ_ONLY on send).
        const unmatchRes = await (0, helpers_js_1.api)().delete(`/api/v1/matches/${matchId}`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(unmatchRes.status).toBe(200);
        const sendAfterUnmatch = await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(b.token))
            .send({ message: "Are you still there?" });
        (0, vitest_1.expect)(sendAfterUnmatch.status).toBe(403);
        (0, vitest_1.expect)(sendAfterUnmatch.body.code).toBe("CONVERSATION_READ_ONLY");
    });
    (0, vitest_1.it)("persists messages, supports idempotency, chronological pagination, read receipts, and unread counts", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const { conversationId } = await createMutualMatch(a, b);
        // Reject empty or whitespace-only messages.
        const emptyRes = await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "   " });
        (0, vitest_1.expect)(emptyRes.status).toBe(422);
        const clientMessageId = (0, node_crypto_1.randomUUID)();
        const m1 = await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "Hi! Saw your profile.", clientMessageId });
        (0, vitest_1.expect)(m1.status).toBe(201);
        (0, helpers_js_1.expectNoSecrets)(m1.body);
        // Retry with same clientMessageId returns the same message without duplicating.
        const m1Retry = await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "Hi! Saw your profile.", clientMessageId });
        (0, vitest_1.expect)(m1Retry.status).toBe(201);
        (0, vitest_1.expect)(m1Retry.body.data.message.messageId).toBe(m1.body.data.message.messageId);
        const m2 = await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "Are you still looking in Powai?" });
        (0, vitest_1.expect)(m2.status).toBe(201);
        // Loading conversation list shows unreadCount=2 for b, and does NOT mark messages as read.
        const listB = await (0, helpers_js_1.api)().get("/api/v1/chat/conversations").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(listB.status).toBe(200);
        (0, vitest_1.expect)(listB.body.data.totalUnreadCount).toBe(2);
        (0, vitest_1.expect)(listB.body.data.conversations[0].unreadCount).toBe(2);
        (0, helpers_js_1.expectNoSecrets)(listB.body);
        // Messages are returned in chronological order.
        const historyB = await (0, helpers_js_1.api)().get(`/api/v1/chat/conversations/${conversationId}/messages`).set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(historyB.status).toBe(200);
        (0, vitest_1.expect)(historyB.body.data.messages.map((m) => m.messageContent)).toEqual([
            "Hi! Saw your profile.",
            "Are you still looking in Powai?",
        ]);
        // Explicitly mark conversation as read.
        const readRes = await (0, helpers_js_1.api)().post(`/api/v1/chat/conversations/${conversationId}/read`).set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(readRes.status).toBe(200);
        (0, vitest_1.expect)(readRes.body.data.markedCount).toBe(2);
        const unreadAfter = await (0, helpers_js_1.api)().get("/api/v1/chat/unread-count").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(unreadAfter.status).toBe(200);
        (0, vitest_1.expect)(unreadAfter.body.data.totalUnreadCount).toBe(0);
    });
    (0, vitest_1.it)("hides conversation for one user without deleting shared history", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const { conversationId } = await createMutualMatch(a, b);
        await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "Hello!" });
        const delA = await (0, helpers_js_1.api)().delete(`/api/v1/chat/conversations/${conversationId}`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(delA.status).toBe(200);
        const listA = await (0, helpers_js_1.api)().get("/api/v1/chat/conversations").set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(listA.body.data.conversations).toHaveLength(0);
        // B still sees the conversation and message history.
        const listB = await (0, helpers_js_1.api)().get("/api/v1/chat/conversations").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(listB.body.data.conversations).toHaveLength(1);
    });
    (0, vitest_1.it)("creates private notifications for matches and messages and marks them read", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const { conversationId } = await createMutualMatch(a, b);
        await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ message: "Hey there!" });
        const notifB = await (0, helpers_js_1.api)().get("/api/v1/notifications").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(notifB.status).toBe(200);
        (0, vitest_1.expect)(notifB.body.data.unreadCount).toBe(2); // NEW_MATCH + NEW_MESSAGE
        const firstId = notifB.body.data.notifications[0].notificationId;
        // Another user cannot read B's notification.
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().patch(`/api/v1/notifications/${firstId}/read`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(404);
        const markOne = await (0, helpers_js_1.api)().patch(`/api/v1/notifications/${firstId}/read`).set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(markOne.status).toBe(200);
        (0, vitest_1.expect)(markOne.body.data.notification.isRead).toBe(true);
        const unreadCount = await (0, helpers_js_1.api)().get("/api/v1/notifications/unread-count").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(unreadCount.body.data.unreadCount).toBe(1);
        const markAll = await (0, helpers_js_1.api)().patch("/api/v1/notifications/read-all").set((0, helpers_js_1.bearer)(b.token));
        (0, vitest_1.expect)(markAll.status).toBe(200);
        (0, vitest_1.expect)(markAll.body.data.updatedCount).toBe(1);
    });
    (0, vitest_1.it)("enforces block and report safety rules", async () => {
        const a = await (0, helpers_js_1.onboardedUser)();
        const b = await (0, helpers_js_1.onboardedUser)();
        const { conversationId } = await createMutualMatch(a, b);
        // Self-report & self-block rejected.
        (0, vitest_1.expect)((await (0, helpers_js_1.api)()
            .post(`/api/v1/users/${a.publicId}/report`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ reason: "SPAM", description: "Trying to report myself here." })).status).toBe(422);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().post(`/api/v1/users/${a.publicId}/block`).set((0, helpers_js_1.bearer)(a.token))).status).toBe(422);
        // Report user B.
        const reportRes = await (0, helpers_js_1.api)()
            .post(`/api/v1/users/${b.publicId}/report`)
            .set((0, helpers_js_1.bearer)(a.token))
            .send({ reason: "INAPPROPRIATE_BEHAVIOUR", description: "The user sent inappropriate messages." });
        (0, vitest_1.expect)(reportRes.status).toBe(201);
        (0, vitest_1.expect)(reportRes.body.data.report.reason).toBe("INAPPROPRIATE_BEHAVIOUR");
        (0, vitest_1.expect)(await index_js_1.UserReport.count({ where: { reporterUserId: a.id, reportedUserId: b.id } })).toBe(1);
        // Block user B via /api/v1/users/:userId/block (prevents duplicate active blocks).
        const block1 = await (0, helpers_js_1.api)().post(`/api/v1/users/${b.publicId}/block`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(block1.status).toBe(201);
        const block2 = await (0, helpers_js_1.api)().post(`/api/v1/users/${b.publicId}/block`).set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(block2.status).toBe(200);
        const blockedList = await (0, helpers_js_1.api)().get("/api/v1/users/blocked").set((0, helpers_js_1.bearer)(a.token));
        (0, vitest_1.expect)(blockedList.status).toBe(200);
        (0, vitest_1.expect)(blockedList.body.data.blocks).toHaveLength(1);
        // Blocked users cannot communicate.
        (0, vitest_1.expect)((await (0, helpers_js_1.api)().get(`/api/v1/chat/conversations/${conversationId}`).set((0, helpers_js_1.bearer)(b.token))).status).toBe(404);
        (0, vitest_1.expect)((await (0, helpers_js_1.api)()
            .post(`/api/v1/chat/conversations/${conversationId}/messages`)
            .set((0, helpers_js_1.bearer)(b.token))
            .send({ message: "Can you see this?" })).status).toBe(404);
    });
});
