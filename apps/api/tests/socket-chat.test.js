"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_http_1 = require("node:http");
const socket_io_client_1 = require("socket.io-client");
const vitest_1 = require("vitest");
const helpers_js_1 = require("./helpers.js");
const helpers_js_2 = require("./helpers.js");
const index_js_1 = require("../src/socket/index.js");
let httpServer;
let baseUrl;
(0, vitest_1.beforeAll)(async () => {
    httpServer = (0, node_http_1.createServer)(helpers_js_1.app);
    (0, index_js_1.initSocketServer)(httpServer);
    await new Promise((resolve) => {
        httpServer.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = httpServer.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
});
(0, vitest_1.afterAll)(async () => {
    await new Promise((resolve) => httpServer.close(() => resolve()));
});
function connectSocket(token) {
    return new Promise((resolve, reject) => {
        const client = (0, socket_io_client_1.io)(baseUrl, {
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
async function createMutualMatch(a, b) {
    await (0, helpers_js_2.act)(a, b, "LIKE");
    const res = await (0, helpers_js_2.act)(b, a, "LIKE");
    return res.body.data.match.conversationId;
}
(0, vitest_1.describe)("Phase 4A: Socket.IO Real-Time Chat", () => {
    (0, vitest_1.it)("rejects unauthenticated socket connections", async () => {
        await (0, vitest_1.expect)(connectSocket()).rejects.toThrow("AUTH_TOKEN_MISSING");
        await (0, vitest_1.expect)(connectSocket("not-a-jwt")).rejects.toThrow("AUTH_TOKEN_INVALID");
    });
    (0, vitest_1.it)("prevents non-participants from joining conversation rooms", async () => {
        const a = await (0, helpers_js_2.onboardedUser)();
        const b = await (0, helpers_js_2.onboardedUser)();
        const outsider = await (0, helpers_js_2.onboardedUser)();
        const conversationId = await createMutualMatch(a, b);
        const outsiderSocket = await connectSocket(outsider.token);
        const joinAck = await new Promise((resolve) => {
            outsiderSocket.emit("conversation:join", { conversationId }, resolve);
        });
        (0, vitest_1.expect)(joinAck.ok).toBe(false);
        (0, vitest_1.expect)(joinAck.code).toBe("NOT_FOUND");
        outsiderSocket.close();
    });
    (0, vitest_1.it)("delivers real-time messages, read receipts, typing indicators (only to other participant), and auto-stops typing on disconnect", async () => {
        const a = await (0, helpers_js_2.onboardedUser)();
        const b = await (0, helpers_js_2.onboardedUser)();
        const outsider = await (0, helpers_js_2.onboardedUser)();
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
        await new Promise((resolve) => sockA.emit("conversation:join", { conversationId }, () => resolve()));
        await new Promise((resolve) => sockB.emit("conversation:join", { conversationId }, () => resolve()));
        // Typing start reaches B, not A or outsider.
        const typingStartP = new Promise((resolve) => sockB.once("typing:start", resolve));
        sockA.emit("typing:start", { conversationId });
        const typingEvt = await typingStartP;
        (0, vitest_1.expect)(typingEvt.conversationId).toBe(conversationId);
        (0, vitest_1.expect)(typingEvt.userId).toBe(a.publicId);
        // Sending message delivers message:new to B and notification:new to B.
        const msgNewP = new Promise((resolve) => sockB.once("message:new", resolve));
        const notifNewP = new Promise((resolve) => sockB.once("notification:new", resolve));
        const sendAck = await new Promise((resolve) => sockA.emit("message:send", { conversationId, message: "Real-time hello!" }, resolve));
        (0, vitest_1.expect)(sendAck.ok).toBe(true);
        const msgEvt = await msgNewP;
        const notifEvt = await notifNewP;
        (0, vitest_1.expect)(msgEvt.message.messageContent).toBe("Real-time hello!");
        (0, vitest_1.expect)(msgEvt.message.senderId).toBe(a.publicId);
        (0, vitest_1.expect)(notifEvt.notification.type).toBe("NEW_MESSAGE");
        // Read receipt from B reaches A.
        const readEvtP = new Promise((resolve) => sockA.once("message:read", resolve));
        sockB.emit("message:read", { conversationId });
        const readEvt = await readEvtP;
        (0, vitest_1.expect)(readEvt.readerId).toBe(b.publicId);
        (0, vitest_1.expect)(readEvt.markedCount).toBe(1);
        // Auto-stop typing when A disconnects while typing.
        const typingStopOnDisconnectP = new Promise((resolve) => sockB.once("typing:stop", resolve));
        sockA.emit("typing:start", { conversationId });
        await new Promise((r) => setTimeout(r, 50));
        sockA.disconnect();
        const stopEvt = await typingStopOnDisconnectP;
        (0, vitest_1.expect)(stopEvt.userId).toBe(a.publicId);
        // Reconnection works with valid JWT.
        const sockAReconnected = await connectSocket(a.token);
        (0, vitest_1.expect)(sockAReconnected.connected).toBe(true);
        (0, vitest_1.expect)(outsiderReceivedMessage).toBe(false);
        (0, vitest_1.expect)(outsiderReceivedTyping).toBe(false);
        sockAReconnected.close();
        sockB.close();
        sockOutsider.close();
    });
});
