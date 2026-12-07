"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  UserRound,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ProfilePhoto } from "@/components/matching/profile-photo";
import { BlockDialog, ReportDialog } from "@/components/matching/safety-dialogs";
import { EmptyState, LinkButton } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useProfileActions } from "@/hooks/use-profile-actions";
import { useResource } from "@/hooks/use-resource";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { locationText } from "@/lib/roommate-display";
import { profileRoute, ROUTES } from "@/lib/routes";
import {
  emitJoinConversation,
  emitLeaveConversation,
  emitMarkRead,
  emitSendMessage,
  emitTypingStart,
  emitTypingStop,
  getChatSocket,
} from "@/lib/socket/chat-socket";
import type { ChatMessage } from "@/schemas/chat";
import {
  getConversation,
  getMessages,
  markConversationReadHttp,
  sendMessageHttp,
} from "@/services/chat.service";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";

interface LocalPendingMessage {
  clientMessageId: string;
  messageContent: string;
  createdAt: string;
  status: "sending" | "failed";
  errorText?: string;
}

function formatDateSeparator(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatThreadScreen({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const meId = useAuthStore((s) => s.user?.id ?? null);
  const socketStatus = useChatStore((s) => s.socketStatus);
  const { block, pending: actionPending } = useProfileActions();

  const convResource = useResource(conversationId, (signal) => getConversation(conversationId, signal));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingMessages, setPendingMessages] = useState<LocalPendingMessage[]>([]);
  const [historyStatus, setHistoryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [historyError, setHistoryError] = useState<unknown>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const markRead = useCallback(async () => {
    try {
      const socket = getChatSocket();
      if (socket?.connected) {
        emitMarkRead(conversationId);
      } else {
        await markConversationReadHttp(conversationId);
      }
      void useChatStore.getState().refreshCounts();
    } catch {
      // Non-blocking read receipt sync.
    }
  }, [conversationId]);

  const loadInitialHistory = useCallback(async () => {
    setHistoryStatus("loading");
    setHistoryError(null);
    try {
      const res = await getMessages(conversationId, { limit: 30 });
      setMessages(res.messages);
      setNextCursor(res.meta.nextCursor);
      setHasMore(res.meta.hasMore);
      setHistoryStatus("ready");
      if (res.messages.some((m) => m.senderId !== meId && !m.isRead)) {
        void markRead();
      }
    } catch (err) {
      setHistoryStatus("error");
      setHistoryError(err);
    }
  }, [conversationId, markRead, meId]);

  useEffect(() => {
    let cancelled = false;
    getMessages(conversationId, { limit: 30 })
      .then((res) => {
        if (cancelled) return;
        setMessages(res.messages);
        setNextCursor(res.meta.nextCursor);
        setHasMore(res.meta.hasMore);
        setHistoryStatus("ready");
        if (res.messages.some((m) => m.senderId !== meId && !m.isRead)) {
          void markRead();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setHistoryStatus("error");
        setHistoryError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, markRead, meId]);

  // Join Socket.IO conversation room and subscribe to real-time events.
  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;

    const join = () => {
      void emitJoinConversation(conversationId);
    };
    if (socket.connected) join();

    const onMessageNew = (payload: { message?: ChatMessage }) => {
      const msg = payload?.message;
      if (!msg || msg.conversationId !== conversationId) return;

      setMessages((prev) => {
        if (prev.some((m) => m.messageId === msg.messageId)) return prev;
        return [...prev, msg];
      });
      if (msg.clientMessageId) {
        setPendingMessages((prev) => prev.filter((p) => p.clientMessageId !== msg.clientMessageId));
      }
      if (msg.senderId !== meId) {
        setOtherTyping(false);
        void markRead();
      }
      setTimeout(scrollToBottom, 40);
    };

    const onMessageRead = (payload: { conversationId?: string; readerId?: string; readAt?: string }) => {
      if (!payload || payload.conversationId !== conversationId || payload.readerId === meId) return;
      const readAt = payload.readAt ?? new Date().toISOString();
      setMessages((prev) => prev.map((m) => (m.senderId === meId && !m.isRead ? { ...m, isRead: true, readAt } : m)));
    };

    const onTypingStart = (payload: { conversationId?: string; userId?: string }) => {
      if (payload?.conversationId === conversationId && payload.userId !== meId) {
        setOtherTyping(true);
      }
    };

    const onTypingStop = (payload: { conversationId?: string; userId?: string }) => {
      if (payload?.conversationId === conversationId && payload.userId !== meId) {
        setOtherTyping(false);
      }
    };

    socket.on("connect", join);
    socket.on("message:new", onMessageNew);
    socket.on("message:read", onMessageRead);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);

    return () => {
      if (isTypingRef.current) {
        emitTypingStop(conversationId);
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      emitLeaveConversation(conversationId);
      socket.off("connect", join);
      socket.off("message:new", onMessageNew);
      socket.off("message:read", onMessageRead);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
    };
  }, [conversationId, markRead, meId, scrollToBottom]);

  async function handleLoadOlder() {
    if (!nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await getMessages(conversationId, { cursor: nextCursor, limit: 30 });
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.messageId));
        const older = res.messages.filter((m) => !seen.has(m.messageId));
        return [...older, ...prev];
      });
      setNextCursor(res.meta.nextCursor);
      setHasMore(res.meta.hasMore);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingOlder(false);
    }
  }

  async function deliverMessage(text: string, clientMessageId: string) {
    try {
      const socket = getChatSocket();
      let saved: ChatMessage;
      if (socket?.connected) {
        const ack = await emitSendMessage({ conversationId, message: text, clientMessageId });
        if (ack.ok && ack.data?.message) {
          saved = ack.data.message;
        } else if (ack.code === "DISCONNECTED") {
          saved = await sendMessageHttp(conversationId, { message: text, clientMessageId });
        } else {
          throw new Error(ack.error ?? "Failed to send message");
        }
      } else {
        saved = await sendMessageHttp(conversationId, { message: text, clientMessageId });
      }

      setPendingMessages((prev) => prev.filter((p) => p.clientMessageId !== clientMessageId));
      setMessages((prev) => (prev.some((m) => m.messageId === saved.messageId) ? prev : [...prev, saved]));
      setTimeout(scrollToBottom, 40);
    } catch (err) {
      const msg = errorMessage(err);
      setPendingMessages((prev) =>
        prev.map((p) => (p.clientMessageId === clientMessageId ? { ...p, status: "failed", errorText: msg } : p)),
      );
      toast.error(msg);
    }
  }

  function handleSend() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed.length > 2000) {
      toast.error("Message must be at most 2000 characters.");
      return;
    }

    if (isTypingRef.current) {
      emitTypingStop(conversationId);
      isTypingRef.current = false;
    }

    const clientMessageId = crypto.randomUUID();
    setDraft("");
    setPendingMessages((prev) => [
      ...prev,
      { clientMessageId, messageContent: trimmed, createdAt: new Date().toISOString(), status: "sending" },
    ]);
    setTimeout(scrollToBottom, 40);
    void deliverMessage(trimmed, clientMessageId);
  }

  function handleRetry(item: LocalPendingMessage) {
    setPendingMessages((prev) =>
      prev.map((p) => (p.clientMessageId === item.clientMessageId ? { ...p, status: "sending", errorText: undefined } : p)),
    );
    void deliverMessage(item.messageContent, item.clientMessageId);
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    if (!isTypingRef.current && value.trim().length > 0) {
      emitTypingStart(conversationId);
      isTypingRef.current = true;
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        emitTypingStop(conversationId);
        isTypingRef.current = false;
      }
    }, 2000);
  }

  const groupedMessages = useMemo(() => {
    return messages.map((m, idx) => {
      const day = new Date(m.createdAt).toDateString();
      const prevDay = idx > 0 ? new Date(messages[idx - 1]!.createdAt).toDateString() : "";
      return { message: m, showDate: day !== prevDay };
    });
  }, [messages]);

  if (convResource.status === "loading") {
    return (
      <div role="status" aria-label="Loading conversation" className="mx-auto max-w-3xl animate-pulse space-y-4">
        <div className="h-16 rounded-3xl bg-white" />
        <div className="h-96 rounded-3xl bg-white" />
      </div>
    );
  }

  if (convResource.status === "error") {
    const notFound = convResource.error instanceof ApiError && (convResource.error.status === 404 || convResource.error.status === 422);
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState
          icon={notFound ? MessageCircle : RefreshCw}
          title={notFound ? "Conversation unavailable" : "We couldn't load this conversation"}
          actions={
            notFound ? (
              <LinkButton href={ROUTES.chat} variant="default">
                Back to messages
              </LinkButton>
            ) : (
              <Button size="lg" onClick={convResource.reload}>
                <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
              </Button>
            )
          }
        >
          <p>{notFound ? "This conversation may have been blocked or doesn't exist." : errorMessage(convResource.error)}</p>
        </EmptyState>
      </div>
    );
  }

  const conv = convResource.data;
  const other = conv.otherParticipant;
  const active = conv.matchStatus === "active";
  const locationsText = locationText(other);

  return (
    <div className="mx-auto flex h-[calc(100dvh-10.5rem)] max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-ink/5 lg:h-[calc(100dvh-7.5rem)]">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-white px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={ROUTES.chat}
            aria-label="Back to messages"
            className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sand hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <ProfilePhoto
            name={other.displayName}
            src={other.profileImage}
            alt={other.displayName}
            className="size-11 shrink-0 rounded-2xl"
            initialsClassName="text-base"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-heading text-base font-bold text-ink">{other.displayName}</h1>
              {!active ? <Badge variant="sand">Match ended</Badge> : null}
            </div>
            {locationsText ? (
              <p className="flex items-center gap-1 truncate text-xs text-ink-soft">
                <MapPin className="size-3 shrink-0" aria-hidden="true" />
                {locationsText}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button asChild variant="outline" size="sm">
            <Link href={profileRoute(other.userId)}>
              <UserRound data-icon="inline-start" aria-hidden="true" />
              <span className="hidden sm:inline">View profile</span>
            </Link>
          </Button>
          <ReportDialog userId={other.userId} name={other.displayName} triggerClassName="px-2.5 text-ink-soft" />
          <BlockDialog
            name={other.displayName}
            pending={actionPending[other.userId] === "BLOCK"}
            triggerClassName="px-2.5 text-ink-soft"
            onConfirm={async () => {
              const ok = await block(other);
              if (ok) router.replace(ROUTES.chat);
              return ok;
            }}
          />
        </div>
      </header>

      {/* Reconnecting / HTTP fallback banner */}
      {socketStatus === "disconnected" || socketStatus === "error" ? (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-border/60 bg-sand px-4 py-1.5 text-xs text-ink-soft"
        >
          <WifiOff className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Live updates reconnecting — messages still send securely over HTTPS.</span>
        </div>
      ) : null}

      {/* Message list */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-cream/60 px-4 py-4 sm:px-5">
        {hasMore ? (
          <div className="text-center">
            <Button type="button" variant="outline" size="sm" disabled={loadingOlder} onClick={handleLoadOlder}>
              {loadingOlder ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {loadingOlder ? "Loading older…" : "Load older messages"}
            </Button>
          </div>
        ) : null}

        {historyStatus === "loading" ? (
          <div className="flex h-full items-center justify-center text-sm text-ink-soft">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" /> Loading messages…
          </div>
        ) : historyStatus === "error" ? (
          <div className="rounded-2xl bg-white p-4 text-center text-sm">
            <p role="alert" className="text-destructive">
              {errorMessage(historyError)}
            </p>
            <Button size="sm" variant="outline" className="mt-2" onClick={loadInitialHistory}>
              Retry
            </Button>
          </div>
        ) : messages.length === 0 && pendingMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
              <MessageCircle className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-heading text-base font-bold text-ink">Say hello to {other.displayName}</p>
            <p className="mt-1 max-w-xs text-sm text-ink-soft">
              Break the ice by asking about their move-in timeline or preferred areas in {locationsText || "the city"}.
            </p>
          </div>
        ) : (
          <>
            {groupedMessages.map(({ message: m, showDate }) => {
              const mine = m.senderId === meId;
              return (
                <div key={m.messageId}>
                  {showDate ? (
                    <div className="my-3 flex items-center justify-center">
                      <span className="rounded-full bg-sand px-3 py-0.5 text-[11px] font-semibold text-ink-soft">
                        {formatDateSeparator(m.createdAt)}
                      </span>
                    </div>
                  ) : null}
                  <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs sm:max-w-[70%] ${
                        mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm bg-white text-ink ring-1 ring-ink/5"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.messageContent}</p>
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          mine ? "text-white/70" : "text-ink-soft"
                        }`}
                      >
                        <span>{formatMessageTime(m.createdAt)}</span>
                        {mine ? (
                          m.isRead ? (
                            <span className="inline-flex items-center gap-0.5 text-mint" aria-label="Read">
                              <CheckCheck className="size-3" aria-hidden="true" /> Read
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5" aria-label="Sent">
                              <Check className="size-3" aria-hidden="true" /> Sent
                            </span>
                          )
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {pendingMessages.map((p) => (
              <div key={p.clientMessageId} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-ink/85 px-3.5 py-2.5 text-sm text-white sm:max-w-[70%]">
                  <p className="whitespace-pre-wrap break-words">{p.messageContent}</p>
                  <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-white/80">
                    {p.status === "sending" ? (
                      <span>Sending…</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-coral">
                        <AlertCircle className="size-3" aria-hidden="true" /> Failed
                        <button
                          type="button"
                          onClick={() => handleRetry(p)}
                          className="inline-flex items-center gap-0.5 underline hover:text-white"
                        >
                          <RotateCcw className="size-3" aria-hidden="true" /> Retry
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {otherTyping ? (
              <div className="flex justify-start" aria-live="polite">
                <div className="rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-xs font-medium text-ink-soft ring-1 ring-ink/5">
                  {other.displayName} is typing…
                </div>
              </div>
            ) : null}
          </>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Composer */}
      {active ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-end gap-2 border-t border-border/70 bg-white p-3 sm:px-4"
        >
          <Textarea
            rows={1}
            maxLength={2000}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Message ${other.displayName}…`}
            aria-label={`Message ${other.displayName}`}
            className="max-h-32 min-h-11 resize-none rounded-2xl bg-cream/60 py-2.5"
          />
          <Button type="submit" size="lg" className="h-11 shrink-0 rounded-2xl px-4" disabled={!draft.trim()}>
            <Send className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Send</span>
          </Button>
        </form>
      ) : (
        <div className="border-t border-border/70 bg-sand px-4 py-3 text-center text-xs font-medium text-ink-soft">
          This match has ended, so new messages cannot be sent.
        </div>
      )}
    </div>
  );
}

export function ChatThreadRoute() {
  const { conversationId } = useParams<{ conversationId: string }>();
  return <ChatThreadScreen conversationId={conversationId} />;
}
