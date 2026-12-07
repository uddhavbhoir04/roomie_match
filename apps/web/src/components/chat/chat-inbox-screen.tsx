"use client";

import Link from "next/link";
import { MessageCircle, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ProfilePhoto } from "@/components/matching/profile-photo";
import { EmptyState, LinkButton, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { getChatSocket } from "@/lib/socket/chat-socket";
import { chatRoute, ROUTES } from "@/lib/routes";
import type { ChatMessage, ConversationSummary } from "@/schemas/chat";
import { getConversations } from "@/services/chat.service";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";

function formatShortTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ChatInboxScreen() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const [search, setSearch] = useState("");
  const resource = useResource("chat-conversations", (signal) => getConversations(1, 50, signal));

  const totalUnread = resource.status === "ready" ? resource.data.totalUnreadCount : null;
  useEffect(() => {
    if (totalUnread !== null) {
      useChatStore.getState().setUnreadMessagesCount(totalUnread);
    }
  }, [totalUnread]);

  // Listen for real-time updates to keep inbox previews & unread badges fresh.
  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;

    const onUpdated = (payload: {
      conversationId?: string;
      lastMessage?: ChatMessage;
      lastMessageAt?: string;
      unreadCount?: number;
    }) => {
      if (!payload?.conversationId) return;
      resource.setData((prev) => {
        const idx = prev.conversations.findIndex((c) => c.conversationId === payload.conversationId);
        if (idx === -1) {
          void resource.reload();
          return prev;
        }
        const next = [...prev.conversations];
        const target = next[idx]!;
        const isIncoming = payload.lastMessage && payload.lastMessage.senderId !== userId;
        const nextUnread =
          typeof payload.unreadCount === "number"
            ? payload.unreadCount
            : isIncoming
              ? target.unreadCount + 1
              : target.unreadCount;

        next[idx] = {
          ...target,
          lastMessage: payload.lastMessage ?? target.lastMessage,
          lastMessageAt: payload.lastMessageAt ?? target.lastMessageAt,
          unreadCount: nextUnread,
        };
        next.sort((a, b) => {
          const ta = a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0;
          const tb = b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0;
          return tb - ta;
        });
        const totalUnreadCount = next.reduce((sum, c) => sum + c.unreadCount, 0);
        return { ...prev, conversations: next, totalUnreadCount };
      });
    };

    socket.on("conversation:updated", onUpdated);
    return () => {
      socket.off("conversation:updated", onUpdated);
    };
  }, [resource, userId]);

  const filtered = useMemo(() => {
    if (resource.status !== "ready") return [];
    const q = search.trim().toLowerCase();
    if (!q) return resource.data.conversations;
    return resource.data.conversations.filter(
      (c) =>
        c.otherParticipant.displayName.toLowerCase().includes(q) ||
        (c.lastMessage?.messageContent.toLowerCase().includes(q) ?? false),
    );
  }, [resource, search]);

  if (resource.status === "loading") {
    return (
      <div>
        <PageHeading title="Messages" description="Chat with your mutual roommate matches." />
        <ListSkeleton label="Loading conversations" />
      </div>
    );
  }

  if (resource.status === "error") {
    return (
      <div>
        <PageHeading title="Messages" description="Chat with your mutual roommate matches." />
        <EmptyState
          icon={RefreshCw}
          title="We couldn't load your conversations"
          actions={
            <Button size="lg" onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      </div>
    );
  }

  const total = resource.data.conversations.length;

  return (
    <div>
      <PageHeading
        title="Messages"
        description="Coordinate move-in dates, budgets, and flat visits with your matches."
      />

      {total > 0 ? (
        <div className="mb-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              aria-label="Search conversations"
              className="h-11 rounded-2xl bg-white pl-10"
            />
          </div>
        </div>
      ) : null}

      {total === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          actions={
            <LinkButton href={ROUTES.matches} variant="default">
              View your matches
            </LinkButton>
          }
        >
          <p>When you mutually match with someone, a conversation opens here automatically so you can say hello.</p>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching conversations"
          actions={
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          }
        >
          <p>Try searching by your match&apos;s name or message keywords.</p>
        </EmptyState>
      ) : (
        <ul className="space-y-3" aria-label="Conversations">
          {filtered.map((conv) => (
            <ConversationRow key={conv.conversationId} conversation={conv} meId={userId} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ConversationRow({ conversation: c, meId }: { conversation: ConversationSummary; meId: string | null }) {
  const other = c.otherParticipant;
  const preview = c.lastMessage
    ? `${c.lastMessage.senderId === meId ? "You: " : ""}${c.lastMessage.messageContent}`
    : "Matched! Say hello to start the conversation.";

  return (
    <li>
      <Link
        href={chatRoute(c.conversationId)}
        className="flex items-center gap-3.5 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5 transition-shadow outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ProfilePhoto
          name={other.displayName}
          src={other.profileImage}
          alt={other.displayName}
          className="size-14 shrink-0 rounded-2xl"
          initialsClassName="text-lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-heading text-base font-bold text-ink">{other.displayName}</span>
              {c.matchStatus !== "active" ? <Badge variant="sand">Ended</Badge> : null}
            </div>
            <span className="shrink-0 text-xs text-ink-soft">
              {formatShortTime(c.lastMessageAt)}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className={c.unreadCount > 0 ? "truncate text-sm font-semibold text-ink" : "truncate text-sm text-ink-soft"}>
              {preview}
            </p>
            {c.unreadCount > 0 ? (
              <span
                aria-label={`${c.unreadCount} unread messages`}
                className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-coral px-1.5 py-0.5 text-xs font-bold text-white"
              >
                {c.unreadCount > 99 ? "99+" : c.unreadCount}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </li>
  );
}
