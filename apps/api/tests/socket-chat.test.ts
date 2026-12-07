import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";

import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { app as expressApp } from "./helpers.js";
import { act, onboardedUser, type OnboardedUser } from "./helpers.js";
import { initSocketServer } from "../src/socket/index.js";

let httpServer: HttpServer;
let baseUrl: string;

beforeAll(async () => {
  httpServer = createServer(expressApp);
  initSocketServer(httpServer);
  await new Promise<void>((resolve) => {
    httpServer.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
});

function connectSocket(token?: string): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const client = ioClient(baseUrl, {
      auth: token ? { token } : undefined,
      transports: ["websocket"],
      reconnection: false,
    });
    client.once("connect", () => resolve(client));
    client.once("connect_error", (err) => {
      client.close();
      reject(err);
    });
  });
}

async function createMutualMatch(a: OnboardedUser, b: OnboardedUser) {
  await act(a, b, "LIKE");
  const res = await act(b, a, "LIKE");
  return res.body.data.match.conversationId as string;
}

describe("Phase 4A: Socket.IO Real-Time Chat", () => {
  it("rejects unauthenticated socket connections", async () => {
    await expect(connectSocket()).rejects.toThrow("AUTH_TOKEN_MISSING");
    await expect(connectSocket("not-a-jwt")).rejects.toThrow("AUTH_TOKEN_INVALID");
  });

  it("prevents non-participants from joining conversation rooms", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const outsider = await onboardedUser();
    const conversationId = await createMutualMatch(a, b);

    const outsiderSocket = await connectSocket(outsider.token);
    const joinAck = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      outsiderSocket.emit("conversation:join", { conversationId }, resolve);
    });
    expect(joinAck.ok).toBe(false);
    expect(joinAck.code).toBe("NOT_FOUND");
    outsiderSocket.close();
  });

  it("delivers real-time messages, read receipts, typing indicators (only to other participant), and auto-stops typing on disconnect", async () => {
    const a = await onboardedUser();
    const b = await onboardedUser();
    const outsider = await onboardedUser();
    const conversationId = await createMutualMatch(a, b);

    const sockA = await connectSocket(a.token);
    const sockB = await connectSocket(b.token);
    const sockOutsider = await connectSocket(outsider.token);

    let outsiderReceivedMessage = false;
    let outsiderReceivedTyping = false;
    sockOutsider.on("message:new", () => {
      outsiderReceivedMessage = true;
    });
    sockOutsider.on("typing:start", () => {
      outsiderReceivedTyping = true;
    });

    await new Promise<void>((resolve) => sockA.emit("conversation:join", { conversationId }, () => resolve()));
    await new Promise<void>((resolve) => sockB.emit("conversation:join", { conversationId }, () => resolve()));

    // Typing start reaches B, not A or outsider.
    const typingStartP = new Promise<{ conversationId: string; userId: string }>((resolve) =>
      sockB.once("typing:start", resolve),
    );
    sockA.emit("typing:start", { conversationId });
    const typingEvt = await typingStartP;
    expect(typingEvt.conversationId).toBe(conversationId);
    expect(typingEvt.userId).toBe(a.publicId);

    // Sending message delivers message:new to B and notification:new to B.
    const msgNewP = new Promise<{ message: { messageContent: string; senderId: string } }>((resolve) =>
      sockB.once("message:new", resolve),
    );
    const notifNewP = new Promise<{ notification: { type: string } }>((resolve) =>
      sockB.once("notification:new", resolve),
    );
    const sendAck = await new Promise<{ ok: boolean }>((resolve) =>
      sockA.emit("message:send", { conversationId, message: "Real-time hello!" }, resolve),
    );
    expect(sendAck.ok).toBe(true);
    const msgEvt = await msgNewP;
    const notifEvt = await notifNewP;
    expect(msgEvt.message.messageContent).toBe("Real-time hello!");
    expect(msgEvt.message.senderId).toBe(a.publicId);
    expect(notifEvt.notification.type).toBe("NEW_MESSAGE");

    // Read receipt from B reaches A.
    const readEvtP = new Promise<{ conversationId: string; readerId: string; markedCount: number }>((resolve) =>
      sockA.once("message:read", resolve),
    );
    sockB.emit("message:read", { conversationId });
    const readEvt = await readEvtP;
    expect(readEvt.readerId).toBe(b.publicId);
    expect(readEvt.markedCount).toBe(1);

    // Auto-stop typing when A disconnects while typing.
    const typingStopOnDisconnectP = new Promise<{ conversationId: string; userId: string }>((resolve) =>
      sockB.once("typing:stop", resolve),
    );
    sockA.emit("typing:start", { conversationId });
    await new Promise((r) => setTimeout(r, 50));
    sockA.disconnect();
    const stopEvt = await typingStopOnDisconnectP;
    expect(stopEvt.userId).toBe(a.publicId);

    // Reconnection works with valid JWT.
    const sockAReconnected = await connectSocket(a.token);
    expect(sockAReconnected.connected).toBe(true);

    expect(outsiderReceivedMessage).toBe(false);
    expect(outsiderReceivedTyping).toBe(false);

    sockAReconnected.close();
    sockB.close();
    sockOutsider.close();
  });
});
