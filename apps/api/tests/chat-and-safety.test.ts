import { randomUUID } from "node:crypto";

import { describe, expect, it } from "vitest";

import { Conversation, Match, UserReport } from "../src/models/index.js";
import { ensureConversationForMatch } from "../src/modules/chat/chat.service.js";
import { act, api, bearer, expectNoSecrets, onboardedUser, type OnboardedUser } from "./helpers.js";

async function createMutualMatch(a: OnboardedUser, b: OnboardedUser) {
  const first = await act(a, b, "LIKE");
  expect(first.status).toBe(200);
  const second = await act(b, a, "LIKE");
  expect(second.status).toBe(200);
  expect(second.body.data.isMatch).toBe(true);
  return {
    matchId: second.body.data.match.matchId as string,
    conversationId: second.body.data.match.conversationId as string,
  };
}

describe("Phase 4A: Chat, Notifications, and Safety APIs", () => {
  it("creates a conversation automatically on mutual match and prevents duplicates under concurrency", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const { matchId, conversationId } = await createMutualMatch(a, b);
    expect(conversationId).toBeTruthy();

    const matchRow = await Match.findOne({ where: { publicId: matchId } });
    expect(matchRow).not.toBeNull();

    const convs = await Promise.all([
      ensureConversationForMatch(matchRow!),
      ensureConversationForMatch(matchRow!),
      ensureConversationForMatch(matchRow!),
    ]);
    expect(new Set(convs.map((c) => c.publicId)).size).toBe(1);
    expect(await Conversation.count({ where: { matchId: Number(matchRow!.id) } })).toBe(1);
  });

  it("blocks non-participants and unmatched users from accessing conversations or messages", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const outsider = await onboardedUser();
    const { conversationId, matchId } = await createMutualMatch(a, b);

    // Outsider cannot read conversation, read messages, or send messages (404 IDOR protection).
    expect((await api().get(`/api/v1/chat/conversations/${conversationId}`).set(bearer(outsider.token))).status).toBe(404);
    expect((await api().get(`/api/v1/chat/conversations/${conversationId}/messages`).set(bearer(outsider.token))).status).toBe(404);
    expect(
      (
        await api()
          .post(`/api/v1/chat/conversations/${conversationId}/messages`)
          .set(bearer(outsider.token))
          .send({ message: "Hello" })
      ).status,
    ).toBe(404);

    // Unmatching makes the conversation read-only (403 CONVERSATION_READ_ONLY on send).
    const unmatchRes = await api().delete(`/api/v1/matches/${matchId}`).set(bearer(a.token));
    expect(unmatchRes.status).toBe(200);

    const sendAfterUnmatch = await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(b.token))
      .send({ message: "Are you still there?" });
    expect(sendAfterUnmatch.status).toBe(403);
    expect(sendAfterUnmatch.body.code).toBe("CONVERSATION_READ_ONLY");
  });

  it("persists messages, supports idempotency, chronological pagination, read receipts, and unread counts", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const { conversationId } = await createMutualMatch(a, b);

    // Reject empty or whitespace-only messages.
    const emptyRes = await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "   " });
    expect(emptyRes.status).toBe(422);

    const clientMessageId = randomUUID();
    const m1 = await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "Hi! Saw your profile.", clientMessageId });
    expect(m1.status).toBe(201);
    expectNoSecrets(m1.body);

    // Retry with same clientMessageId returns the same message without duplicating.
    const m1Retry = await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "Hi! Saw your profile.", clientMessageId });
    expect(m1Retry.status).toBe(201);
    expect(m1Retry.body.data.message.messageId).toBe(m1.body.data.message.messageId);

    const m2 = await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "Are you still looking in Powai?" });
    expect(m2.status).toBe(201);

    // Loading conversation list shows unreadCount=2 for b, and does NOT mark messages as read.
    const listB = await api().get("/api/v1/chat/conversations").set(bearer(b.token));
    expect(listB.status).toBe(200);
    expect(listB.body.data.totalUnreadCount).toBe(2);
    expect(listB.body.data.conversations[0].unreadCount).toBe(2);
    expectNoSecrets(listB.body);

    // Messages are returned in chronological order.
    const historyB = await api().get(`/api/v1/chat/conversations/${conversationId}/messages`).set(bearer(b.token));
    expect(historyB.status).toBe(200);
    expect(historyB.body.data.messages.map((m: { messageContent: string }) => m.messageContent)).toEqual([
      "Hi! Saw your profile.",
      "Are you still looking in Powai?",
    ]);

    // Explicitly mark conversation as read.
    const readRes = await api().post(`/api/v1/chat/conversations/${conversationId}/read`).set(bearer(b.token));
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.markedCount).toBe(2);

    const unreadAfter = await api().get("/api/v1/chat/unread-count").set(bearer(b.token));
    expect(unreadAfter.status).toBe(200);
    expect(unreadAfter.body.data.totalUnreadCount).toBe(0);
  });

  it("hides conversation for one user without deleting shared history", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const { conversationId } = await createMutualMatch(a, b);

    await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "Hello!" });

    const delA = await api().delete(`/api/v1/chat/conversations/${conversationId}`).set(bearer(a.token));
    expect(delA.status).toBe(200);

    const listA = await api().get("/api/v1/chat/conversations").set(bearer(a.token));
    expect(listA.body.data.conversations).toHaveLength(0);

    // B still sees the conversation and message history.
    const listB = await api().get("/api/v1/chat/conversations").set(bearer(b.token));
    expect(listB.body.data.conversations).toHaveLength(1);
  });

  it("creates private notifications for matches and messages and marks them read", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const { conversationId } = await createMutualMatch(a, b);

    await api()
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set(bearer(a.token))
      .send({ message: "Hey there!" });

    const notifB = await api().get("/api/v1/notifications").set(bearer(b.token));
    expect(notifB.status).toBe(200);
    expect(notifB.body.data.unreadCount).toBe(2); // NEW_MATCH + NEW_MESSAGE
    const firstId = notifB.body.data.notifications[0].notificationId as string;

    // Another user cannot read B's notification.
    expect((await api().patch(`/api/v1/notifications/${firstId}/read`).set(bearer(a.token))).status).toBe(404);

    const markOne = await api().patch(`/api/v1/notifications/${firstId}/read`).set(bearer(b.token));
    expect(markOne.status).toBe(200);
    expect(markOne.body.data.notification.isRead).toBe(true);

    const unreadCount = await api().get("/api/v1/notifications/unread-count").set(bearer(b.token));
    expect(unreadCount.body.data.unreadCount).toBe(1);

    const markAll = await api().patch("/api/v1/notifications/read-all").set(bearer(b.token));
    expect(markAll.status).toBe(200);
    expect(markAll.body.data.updatedCount).toBe(1);
  });

  it("enforces block and report safety rules", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const { conversationId } = await createMutualMatch(a, b);

    // Self-report & self-block rejected.
    expect(
      (
        await api()
          .post(`/api/v1/users/${a.publicId}/report`)
          .set(bearer(a.token))
          .send({ reason: "SPAM", description: "Trying to report myself here." })
      ).status,
    ).toBe(422);
    expect((await api().post(`/api/v1/users/${a.publicId}/block`).set(bearer(a.token))).status).toBe(422);

    // Report user B.
    const reportRes = await api()
      .post(`/api/v1/users/${b.publicId}/report`)
      .set(bearer(a.token))
      .send({ reason: "INAPPROPRIATE_BEHAVIOUR", description: "The user sent inappropriate messages." });
    expect(reportRes.status).toBe(201);
    expect(reportRes.body.data.report.reason).toBe("INAPPROPRIATE_BEHAVIOUR");
    expect(await UserReport.count({ where: { reporterUserId: a.id, reportedUserId: b.id } })).toBe(1);

    // Block user B via /api/v1/users/:userId/block (prevents duplicate active blocks).
    const block1 = await api().post(`/api/v1/users/${b.publicId}/block`).set(bearer(a.token));
    expect(block1.status).toBe(201);
    const block2 = await api().post(`/api/v1/users/${b.publicId}/block`).set(bearer(a.token));
    expect(block2.status).toBe(200);

    const blockedList = await api().get("/api/v1/users/blocked").set(bearer(a.token));
    expect(blockedList.status).toBe(200);
    expect(blockedList.body.data.blocks).toHaveLength(1);

    // Blocked users cannot communicate.
    expect((await api().get(`/api/v1/chat/conversations/${conversationId}`).set(bearer(b.token))).status).toBe(404);
    expect(
      (
        await api()
          .post(`/api/v1/chat/conversations/${conversationId}/messages`)
          .set(bearer(b.token))
          .send({ message: "Can you see this?" })
      ).status,
    ).toBe(404);
  });
});
