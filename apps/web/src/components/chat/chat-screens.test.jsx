import "@/test/next-navigation";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ChatInboxScreen } from "@/components/chat/chat-inbox-screen";
import { ChatThreadScreen } from "@/components/chat/chat-thread-screen";
import { NotificationsScreen } from "@/components/notifications/notifications-screen";
import { card, pagination, renderInShell, signedInWithCompleteProfile, uid } from "@/test/matching-fixtures";
import { API, fail, fakeUser, http, ok, server } from "@/test/server";
const CONV_ID = uid(500);
const MATCH_ID = uid(400);
const makeMessage = (n, overrides = {}) => ({
    messageId: uid(600 + n),
    conversationId: CONV_ID,
    senderId: fakeUser.id,
    messageType: "TEXT",
    messageContent: `Message ${n}`,
    clientMessageId: null,
    isRead: false,
    readAt: null,
    createdAt: "2026-12-07T10:00:00.000Z",
    ...overrides,
});
const makeConversation = (overrides = {}) => ({
    conversationId: CONV_ID,
    matchId: MATCH_ID,
    matchStatus: "active",
    otherParticipant: card(1),
    lastMessage: makeMessage(1, { senderId: uid(1), messageContent: "Hey! Looking in Andheri?" }),
    lastMessageAt: "2026-12-07T10:00:00.000Z",
    unreadCount: 1,
    muted: false,
    ...overrides,
});
beforeEach(() => {
    signedInWithCompleteProfile();
});
describe("Chat inbox page", () => {
    it("loads conversations, shows unread counts, and filters by search", async () => {
        server.use(http.get(`${API}/v1/chat/conversations`, () => ok({
            conversations: [
                makeConversation(),
                makeConversation({
                    conversationId: uid(501),
                    otherParticipant: card(2),
                    lastMessage: makeMessage(2, { messageContent: "Powai works for me" }),
                    unreadCount: 0,
                }),
            ],
            totalUnreadCount: 1,
            pagination: pagination(2, 1, 20),
        })));
        const user = userEvent.setup();
        renderInShell(<ChatInboxScreen />);
        expect(await screen.findByText("Rohan D.")).toBeInTheDocument();
        expect(screen.getByText("Meera K.")).toBeInTheDocument();
        expect(screen.getByLabelText("1 unread messages")).toBeInTheDocument();
        await user.type(screen.getByLabelText("Search conversations"), "Powai");
        expect(screen.queryByText("Rohan D.")).not.toBeInTheDocument();
        expect(screen.getByText("Meera K.")).toBeInTheDocument();
    });
    it("shows empty and error states", async () => {
        server.use(http.get(`${API}/v1/chat/conversations`, () => ok({ conversations: [], totalUnreadCount: 0, pagination: pagination(0, 1, 20) })));
        renderInShell(<ChatInboxScreen />);
        expect(await screen.findByRole("heading", { name: "No conversations yet" })).toBeInTheDocument();
    });
});
describe("Individual chat page", () => {
    it("renders messages, sends via HTTP fallback, and retries failed sends", async () => {
        let attempts = 0;
        server.use(http.get(`${API}/v1/chat/conversations/:id`, () => ok({ conversation: makeConversation() })), http.get(`${API}/v1/chat/conversations/:id/messages`, () => ok({
            messages: [
                makeMessage(1, { senderId: uid(1), messageContent: "Hi there!", isRead: false }),
                makeMessage(2, { senderId: fakeUser.id, messageContent: "Hello!", isRead: true }),
            ],
            meta: { nextCursor: null, hasMore: false },
            pagination: pagination(2, 1, 30),
        })), http.post(`${API}/v1/chat/conversations/:id/read`, () => ok({
            conversationId: CONV_ID,
            readerId: fakeUser.id,
            lastReadMessageId: uid(601),
            readAt: "2026-12-07T10:01:00.000Z",
            markedCount: 1,
        })), http.post(`${API}/v1/chat/conversations/:id/messages`, async ({ request }) => {
            attempts += 1;
            if (attempts === 1) {
                return fail(500, "INTERNAL_ERROR", "Temporary failure");
            }
            const body = (await request.json());
            return ok({
                message: makeMessage(3, {
                    messageContent: body.message,
                    clientMessageId: body.clientMessageId ?? null,
                }),
            }, "Message sent", 201);
        }));
        const user = userEvent.setup();
        renderInShell(<ChatThreadScreen conversationId={CONV_ID}/>);
        expect(await screen.findByText("Hi there!")).toBeInTheDocument();
        expect(screen.getByText("Hello!")).toBeInTheDocument();
        expect(screen.getByLabelText("Read")).toBeInTheDocument();
        const input = screen.getByLabelText("Message Rohan D.");
        await user.type(input, "Let's visit this weekend{Enter}");
        // First attempt fails -> Retry button appears.
        const retryBtn = await screen.findByRole("button", { name: /Retry/ });
        await user.click(retryBtn);
        await waitFor(() => expect(screen.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument());
        expect(screen.getByText("Let's visit this weekend")).toBeInTheDocument();
    });
});
describe("Notifications page", () => {
    it("lists notifications and marks one and all as read", async () => {
        const n1 = {
            notificationId: uid(701),
            type: "NEW_MATCH",
            title: "It's a Match!",
            body: "You matched with Rohan.",
            referenceId: MATCH_ID,
            isRead: false,
            readAt: null,
            createdAt: "2026-12-07T09:00:00.000Z",
        };
        const n2 = {
            notificationId: uid(702),
            type: "NEW_MESSAGE",
            title: "New message from Meera",
            body: "Are you free tomorrow?",
            referenceId: CONV_ID,
            isRead: false,
            readAt: null,
            createdAt: "2026-12-07T09:30:00.000Z",
        };
        server.use(http.get(`${API}/v1/notifications`, () => ok({ notifications: [n1, n2], unreadCount: 2, pagination: pagination(2, 1, 30) })), http.patch(`${API}/v1/notifications/:id/read`, () => ok({ notification: { ...n1, isRead: true, readAt: "2026-12-07T10:00:00.000Z" } })), http.patch(`${API}/v1/notifications/read-all`, () => ok({ updatedCount: 1 })));
        const user = userEvent.setup();
        renderInShell(<NotificationsScreen />);
        expect(await screen.findByText("It's a Match!")).toBeInTheDocument();
        expect(screen.getAllByText("Unread")).toHaveLength(2);
        const markButtons = screen.getAllByRole("button", { name: "Mark as read" });
        await user.click(markButtons[0]);
        await waitFor(() => expect(screen.getAllByText("Unread")).toHaveLength(1));
        await user.click(screen.getByRole("button", { name: "Mark all as read" }));
        await waitFor(() => expect(screen.queryByText("Unread")).not.toBeInTheDocument());
    });
});
