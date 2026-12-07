import { Op, QueryTypes, type Transaction } from "sequelize";

import {
  canonicalPair,
  Conversation,
  ConversationUserSetting,
  Match,
  Message,
  sequelize,
  User,
  type MessageType,
} from "../../models/index.js";
import { conversationRoom, emitToConversation, emitToUser } from "../../socket/realtime.js";
import { AppError } from "../../utils/app-error.js";
import { buildPagination, offsetOf } from "../../utils/pagination.js";
import { serializeProfileCard } from "../matching/profile-card.serializer.js";
import { isBlockedEitherWay, loadSubject, loadSubjects } from "../matching/subjects.repository.js";
import { createNotification } from "../notifications/notifications.service.js";
import type { ListConversationsQuery, ListMessagesQuery, SendMessageInput } from "./chat.validator.js";

const CONV_NOT_FOUND = "Conversation not found";
function sanitizeMessageText(raw: string): string {
  let cleaned = "";
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0;
    const isUnsafeControl =
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0b ||
      code === 0x0c ||
      (code >= 0x0e && code <= 0x1f) ||
      code === 0x7f;
    if (!isUnsafeControl) cleaned += ch;
  }
  return cleaned.trim();
}

export interface MessageDto {
  messageId: string;
  conversationId: string;
  senderId: string;
  messageType: MessageType;
  messageContent: string;
  clientMessageId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

function serializeMessage(m: Message, conversationPublicId: string, senderPublicId: string): MessageDto {
  return {
    messageId: m.publicId,
    conversationId: conversationPublicId,
    senderId: senderPublicId,
    messageType: m.messageType,
    messageContent: m.messageContent,
    clientMessageId: m.clientMessageId ?? null,
    isRead: Boolean(m.isRead),
    readAt: m.readAt ? m.readAt.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
  };
}

/**
 * Ensures a Conversation + both ConversationUserSetting rows exist for a Match.
 * Safe under concurrent calls: uses `findOrCreate` backed by `uq_conversations_match_id`.
 */
export async function ensureConversationForMatch(match: Match, transaction?: Transaction): Promise<Conversation> {
  const [one, two] = canonicalPair(Number(match.userOneId), Number(match.userTwoId));
  const [conv] = await Conversation.findOrCreate({
    where: { matchId: Number(match.id) },
    defaults: { matchId: Number(match.id), userOneId: one, userTwoId: two },
    transaction,
  });
  await Promise.all([
    ConversationUserSetting.findOrCreate({
      where: { conversationId: Number(conv.id), userId: one },
      defaults: { conversationId: Number(conv.id), userId: one },
      transaction,
    }),
    ConversationUserSetting.findOrCreate({
      where: { conversationId: Number(conv.id), userId: two },
      defaults: { conversationId: Number(conv.id), userId: two },
      transaction,
    }),
  ]);
  return conv;
}

const otherParticipantId = (c: Conversation, me: number) =>
  Number(Number(c.userOneId) === me ? c.userTwoId : c.userOneId);

/**
 * Loads a conversation if `userId` is a participant, the match is not blocked,
 * neither user has blocked the other, and the counterpart is active.
 */
async function loadAuthorizedConversation(userId: number, conversationPublicId: string, transaction?: Transaction) {
  const conv = await Conversation.findOne({
    where: {
      publicId: conversationPublicId,
      [Op.or]: [{ userOneId: userId }, { userTwoId: userId }],
    },
    transaction,
  });
  if (!conv) throw AppError.notFound(CONV_NOT_FOUND);

  const match = await Match.findByPk(Number(conv.matchId), { transaction });
  if (!match || match.status === "blocked") {
    throw AppError.notFound(CONV_NOT_FOUND);
  }

  const otherId = otherParticipantId(conv, userId);
  if (await isBlockedEitherWay(userId, otherId, transaction)) {
    throw AppError.notFound(CONV_NOT_FOUND);
  }

  const [meUser, otherUser] = await Promise.all([
    User.findByPk(userId, { attributes: ["id", "publicId", "accountStatus", "fullName"], transaction }),
    User.findOne({
      where: { id: otherId, accountStatus: "active" },
      attributes: ["id", "publicId", "accountStatus", "fullName"],
      transaction,
    }),
  ]);
  if (!meUser || !otherUser) {
    throw AppError.notFound(CONV_NOT_FOUND);
  }

  return { conv, match, meUser, otherUser };
}

/** Used by Socket.IO room authorization and typing indicators. */
export async function canAccessConversation(userId: number, conversationPublicId: string): Promise<boolean> {
  try {
    await loadAuthorizedConversation(userId, conversationPublicId);
    return true;
  } catch {
    return false;
  }
}

export async function listConversations(userId: number, q: ListConversationsQuery) {
  const whereSql = `
    FROM conversations c
    JOIN matches m ON m.id = c.match_id AND m.status <> 'blocked'
    JOIN users o ON o.id = IF(c.user_one_id = :me, c.user_two_id, c.user_one_id)
                AND o.deleted_at IS NULL AND o.account_status = 'active'
    LEFT JOIN conversation_user_settings s ON s.conversation_id = c.id AND s.user_id = :me
   WHERE (c.user_one_id = :me OR c.user_two_id = :me)
     AND s.hidden_at IS NULL
     AND NOT EXISTS (
       SELECT 1 FROM user_blocks b
        WHERE (b.blocker_user_id = :me AND b.blocked_user_id = o.id)
           OR (b.blocker_user_id = o.id AND b.blocked_user_id = :me)
     )`;

  const [countRow] = await sequelize.query<{ total: number }>(`SELECT COUNT(*) AS total ${whereSql}`, {
    replacements: { me: userId },
    type: QueryTypes.SELECT,
  });

  const rows = await sequelize.query<{ id: number }>(
    `SELECT c.id ${whereSql}
      ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.id DESC
      LIMIT :limit OFFSET :offset`,
    {
      replacements: { me: userId, limit: q.limit, offset: offsetOf(q.page, q.limit) },
      type: QueryTypes.SELECT,
    },
  );

  const convIds = rows.map((r) => Number(r.id));
  const conversations = convIds.length ? await Conversation.findAll({ where: { id: { [Op.in]: convIds } } }) : [];
  const byId = new Map(conversations.map((c) => [Number(c.id), c]));

  const matchIds = conversations.map((c) => Number(c.matchId));
  const matches = matchIds.length ? await Match.findAll({ where: { id: { [Op.in]: matchIds } } }) : [];
  const matchById = new Map(matches.map((m) => [Number(m.id), m]));

  const lastMessageIds = conversations.map((c) => c.lastMessageId).filter((id): id is number => id != null);
  const lastMessages = lastMessageIds.length ? await Message.findAll({ where: { id: { [Op.in]: lastMessageIds } } }) : [];
  const msgById = new Map(lastMessages.map((m) => [Number(m.id), m]));

  const otherIds = conversations.map((c) => otherParticipantId(c, userId));
  const subjects = await loadSubjects(otherIds);

  const unreadRows = convIds.length
    ? await sequelize.query<{ conversation_id: number; unread_count: number }>(
        `SELECT conversation_id, COUNT(*) AS unread_count
           FROM messages
          WHERE conversation_id IN (:convIds)
            AND sender_id <> :me
            AND is_read = FALSE
            AND deleted_at IS NULL
          GROUP BY conversation_id`,
        { replacements: { convIds, me: userId }, type: QueryTypes.SELECT },
      )
    : [];
  const unreadByConv = new Map(unreadRows.map((r) => [Number(r.conversation_id), Number(r.unread_count)]));

  const settings = convIds.length
    ? await ConversationUserSetting.findAll({ where: { conversationId: { [Op.in]: convIds }, userId } })
    : [];
  const settingByConv = new Map(settings.map((s) => [Number(s.conversationId), s]));

  const meUser = await User.findByPk(userId, { attributes: ["publicId"] });
  const items = convIds.flatMap((id) => {
    const conv = byId.get(id);
    if (!conv) return [];
    const match = matchById.get(Number(conv.matchId));
    const otherId = otherParticipantId(conv, userId);
    const other = subjects.get(otherId);
    if (!match || !other) return [];
    const lastMsg = conv.lastMessageId ? msgById.get(Number(conv.lastMessageId)) : undefined;
    const senderPub =
      lastMsg && Number(lastMsg.senderId) === userId ? (meUser?.publicId ?? "") : other.publicId;
    const setting = settingByConv.get(id);

    return [
      {
        conversationId: conv.publicId,
        matchId: match.publicId,
        matchStatus: match.status,
        otherParticipant: serializeProfileCard(other, { matched: true }),
        lastMessage: lastMsg ? serializeMessage(lastMsg, conv.publicId, senderPub) : null,
        lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : null,
        unreadCount: unreadByConv.get(id) ?? 0,
        muted: Boolean(setting?.muted),
      },
    ];
  });

  const { totalUnreadCount } = await getTotalUnreadCount(userId);

  return {
    conversations: items,
    totalUnreadCount,
    pagination: buildPagination(q.page, q.limit, Number(countRow?.total ?? 0)),
  };
}

export async function getTotalUnreadCount(userId: number) {
  const [row] = await sequelize.query<{ total: number }>(
    `SELECT COUNT(*) AS total
       FROM messages msg
       JOIN conversations c ON c.id = msg.conversation_id
       JOIN matches m ON m.id = c.match_id AND m.status <> 'blocked'
       JOIN users o ON o.id = IF(c.user_one_id = :me, c.user_two_id, c.user_one_id)
                   AND o.deleted_at IS NULL AND o.account_status = 'active'
      WHERE (c.user_one_id = :me OR c.user_two_id = :me)
        AND msg.sender_id <> :me
        AND msg.is_read = FALSE
        AND msg.deleted_at IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM user_blocks b
           WHERE (b.blocker_user_id = :me AND b.blocked_user_id = o.id)
              OR (b.blocker_user_id = o.id AND b.blocked_user_id = :me)
        )`,
    { replacements: { me: userId }, type: QueryTypes.SELECT },
  );
  return { totalUnreadCount: Number(row?.total ?? 0) };
}

export async function getConversation(userId: number, conversationPublicId: string) {
  const { conv, match, meUser, otherUser } = await loadAuthorizedConversation(userId, conversationPublicId);
  const other = await loadSubject(Number(otherUser.id));
  if (!other) throw AppError.notFound(CONV_NOT_FOUND);

  const [lastMsg, unreadCount, setting] = await Promise.all([
    conv.lastMessageId ? Message.findByPk(Number(conv.lastMessageId)) : Promise.resolve(null),
    Message.count({
      where: {
        conversationId: Number(conv.id),
        senderId: { [Op.ne]: userId },
        isRead: false,
      },
    }),
    ConversationUserSetting.findOne({ where: { conversationId: Number(conv.id), userId } }),
  ]);

  const senderPub = lastMsg && Number(lastMsg.senderId) === userId ? meUser.publicId : other.publicId;

  return {
    conversation: {
      conversationId: conv.publicId,
      matchId: match.publicId,
      matchStatus: match.status,
      otherParticipant: serializeProfileCard(other, { matched: true }),
      lastMessage: lastMsg ? serializeMessage(lastMsg, conv.publicId, senderPub) : null,
      lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : null,
      unreadCount,
      muted: Boolean(setting?.muted),
      createdAt: conv.createdAt.toISOString(),
    },
  };
}

export async function listMessages(userId: number, conversationPublicId: string, q: ListMessagesQuery) {
  const { conv, meUser, otherUser } = await loadAuthorizedConversation(userId, conversationPublicId);

  const total = await Message.count({ where: { conversationId: Number(conv.id) } });
  const where = {
    conversationId: Number(conv.id),
    ...(q.cursor ? { id: { [Op.lt]: q.cursor } } : {}),
  };
  const offset = q.cursor ? 0 : offsetOf(q.page, q.limit);

  // Fetch newest-first for pagination window, then reverse to chronological order (oldest -> newest).
  const rows = await Message.findAll({
    where,
    order: [["id", "DESC"]],
    limit: q.limit,
    offset,
  });
  const chronological = [...rows].reverse();
  const oldestId = chronological[0] ? Number(chronological[0].id) : null;
  const hasMore = q.cursor
    ? oldestId !== null && (await Message.count({ where: { conversationId: Number(conv.id), id: { [Op.lt]: oldestId } } })) > 0
    : offset + rows.length < total;

  const senderMap = new Map<number, string>([
    [Number(meUser.id), meUser.publicId],
    [Number(otherUser.id), otherUser.publicId],
  ]);

  return {
    messages: chronological.map((m) => serializeMessage(m, conv.publicId, senderMap.get(Number(m.senderId)) ?? "")),
    meta: {
      nextCursor: hasMore && oldestId !== null ? String(oldestId) : null,
      hasMore,
    },
    pagination: buildPagination(q.page, q.limit, total),
  };
}

export async function sendMessage(userId: number, conversationPublicId: string, input: SendMessageInput) {
  const content = sanitizeMessageText(input.message);
  if (!content) {
    throw AppError.unprocessable("Validation failed", [{ field: "message", message: "Message cannot be empty" }]);
  }

  const result = await sequelize.transaction(async (transaction) => {
    const { conv, match, meUser, otherUser } = await loadAuthorizedConversation(
      userId,
      conversationPublicId,
      transaction,
    );
    if (match.status !== "active") {
      throw AppError.forbidden("You can no longer send messages in an ended match", "CONVERSATION_READ_ONLY");
    }

    if (input.clientMessageId) {
      const existing = await Message.findOne({
        where: {
          conversationId: Number(conv.id),
          senderId: userId,
          clientMessageId: input.clientMessageId,
        },
        transaction,
      });
      if (existing) {
        return {
          message: serializeMessage(existing, conv.publicId, meUser.publicId),
          duplicate: true,
          recipientId: Number(otherUser.id),
          recipientPublicId: otherUser.publicId,
          senderPublicId: meUser.publicId,
          senderName: meUser.fullName,
          conversationPublicId: conv.publicId,
        };
      }
    }

    const msg = await Message.create(
      {
        conversationId: Number(conv.id),
        senderId: userId,
        messageType: "TEXT",
        messageContent: content,
        clientMessageId: input.clientMessageId ?? null,
      },
      { transaction },
    );
    await msg.reload({ transaction });

    await conv.update({ lastMessageId: Number(msg.id), lastMessageAt: msg.createdAt }, { transaction });
    // Unhide conversation for both participants if either had removed it from inbox.
    await ConversationUserSetting.update(
      { hiddenAt: null },
      { where: { conversationId: Number(conv.id), hiddenAt: { [Op.ne]: null } }, transaction },
    );

    return {
      message: serializeMessage(msg, conv.publicId, meUser.publicId),
      duplicate: false,
      recipientId: Number(otherUser.id),
      recipientPublicId: otherUser.publicId,
      senderPublicId: meUser.publicId,
      senderName: meUser.fullName,
      conversationPublicId: conv.publicId,
    };
  });

  if (!result.duplicate) {
    const preview = result.message.messageContent.slice(0, 120);
    await createNotification({
      userId: result.recipientId,
      recipientPublicId: result.recipientPublicId,
      type: "NEW_MESSAGE",
      title: `New message from ${result.senderName.split(" ")[0]}`,
      body: preview,
      referenceId: result.conversationPublicId,
    });

    emitToConversation(result.conversationPublicId, "message:new", { message: result.message });
    emitToUser(result.senderPublicId, "conversation:updated", {
      conversationId: result.conversationPublicId,
      lastMessage: result.message,
      lastMessageAt: result.message.createdAt,
    });
    emitToUser(result.recipientPublicId, "conversation:updated", {
      conversationId: result.conversationPublicId,
      lastMessage: result.message,
      lastMessageAt: result.message.createdAt,
    });
  }

  return { message: result.message };
}

export async function markConversationRead(userId: number, conversationPublicId: string) {
  const { conv, meUser, otherUser } = await loadAuthorizedConversation(userId, conversationPublicId);
  const now = new Date();

  const [markedCount] = await Message.update(
    { isRead: true, readAt: now },
    {
      where: {
        conversationId: Number(conv.id),
        senderId: { [Op.ne]: userId },
        isRead: false,
      },
    },
  );

  const latest = await Message.findOne({
    where: { conversationId: Number(conv.id) },
    order: [["id", "DESC"]],
    attributes: ["id", "publicId"],
  });

  if (latest) {
    await ConversationUserSetting.upsert({
      conversationId: Number(conv.id),
      userId,
      lastReadMessageId: Number(latest.id),
    });
  }

  const payload = {
    conversationId: conv.publicId,
    readerId: meUser.publicId,
    lastReadMessageId: latest?.publicId ?? null,
    readAt: now.toISOString(),
    markedCount,
  };

  if (markedCount > 0) {
    emitToConversation(conv.publicId, "message:read", payload);
    emitToUser(otherUser.publicId, "message:read", payload);
    emitToUser(meUser.publicId, "conversation:updated", {
      conversationId: conv.publicId,
      unreadCount: 0,
    });
  }

  return payload;
}

/**
 * Hides a conversation from the requester's inbox without deleting shared history
 * for the other participant. Reappears automatically if a new message arrives.
 */
export async function hideConversation(userId: number, conversationPublicId: string) {
  const { conv } = await loadAuthorizedConversation(userId, conversationPublicId);
  await ConversationUserSetting.upsert({
    conversationId: Number(conv.id),
    userId,
    hiddenAt: new Date(),
  });
}

export { conversationRoom };
