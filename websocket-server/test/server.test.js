import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";

import jwt from "jsonwebtoken";
import { io as createClient } from "socket.io-client";

import { createRealtimeServer } from "../server.js";

const SECRET = "test-secret";

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent);
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeoutMs);
    const onEvent = (payload) => {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, onEvent);
      resolve(payload);
    };
    socket.on(event, onEvent);
  });
}

function tokenFor(subject) {
  return jwt.sign({ sub: subject, role: "student" }, SECRET, { algorithm: "HS256", expiresIn: "1h" });
}

async function startFixture() {
  const httpServer = createServer();
  const realtime = createRealtimeServer({ httpServer, secret: SECRET, intervalMs: 20 });
  httpServer.on("request", (request, response) => {
    if (realtime.handleInternalQuota(request, response)) return;
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "ok" }));
    }
  });
  httpServer.listen(0);
  await once(httpServer, "listening");
  const { port } = httpServer.address();
  return {
    url: `http://127.0.0.1:${port}`,
    async close() {
      await realtime.close();
      httpServer.close();
      await once(httpServer, "close");
    },
  };
}

function connect(url, token) {
  const socket = createClient(url, {
    auth: token ? { token } : {},
    transports: ["websocket"],
  });
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function sendChat(socket, message) {
  return new Promise((resolve) => socket.emit("chat:send", { message }, resolve));
}

test("presence, authenticated chat, public quota, and interval snapshots", async (t) => {
  const fixture = await startFixture();
  const clients = [];
  t.after(async () => {
    clients.forEach((client) => client.close());
    await fixture.close();
  });

  const guest = await connect(fixture.url);
  clients.push(guest);
  const guestChat = await sendChat(guest, "guest message");
  assert.deepEqual(guestChat, { ok: false, error: "authentication_required" });

  const studentA = await connect(fixture.url, tokenFor("student-a"));
  clients.push(studentA);
  const presenceTwo = waitForEvent(studentA, "presence:update", (payload) => payload.online_users === 2);
  const studentADuplicate = await connect(fixture.url, tokenFor("student-a"));
  clients.push(studentADuplicate);
  const studentB = await connect(fixture.url, tokenFor("student-b"));
  clients.push(studentB);
  assert.equal((await presenceTwo).online_users, 2);

  const receivedMessage = waitForEvent(studentB, "chat:message");
  const chatResult = await sendChat(studentA, "Halo dari A");
  const message = await receivedMessage;
  assert.equal(chatResult.ok, true);
  assert.equal(message.message, "Halo dari A");
  assert.match(message.user_id, /^user-[a-f0-9]{10}$/);
  assert.ok(message.timestamp);
  assert.equal(message.token, undefined);

  const quotaA = waitForEvent(studentA, "quota:update", (payload) => payload.resource_id === "event-1");
  const quotaB = waitForEvent(studentB, "quota:update", (payload) => payload.resource_id === "event-1");
  const quotaResponse = await fetch(`${fixture.url}/internal/quota-update`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-secret": SECRET },
    body: JSON.stringify({ resource_type: "event", resource_id: "event-1", remaining_quota: 42, announced: true }),
  });
  assert.equal(quotaResponse.status, 202);
  assert.equal((await quotaA).remaining_quota, 42);
  assert.equal((await quotaB).remaining_quota, 42);

  const hiddenResponse = await fetch(`${fixture.url}/internal/quota-update`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-secret": SECRET },
    body: JSON.stringify({ resource_type: "recruitment_division", resource_id: "division-1", remaining_quota: 4, accepted_count: 2, announced: false }),
  });
  assert.equal(hiddenResponse.status, 422);

  const unauthorizedResponse = await fetch(`${fixture.url}/internal/quota-update`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-secret": "wrong-secret" },
    body: JSON.stringify({ resource_type: "event", resource_id: "event-1", remaining_quota: 1, announced: true }),
  });
  assert.equal(unauthorizedResponse.status, 401);

  const tick = await waitForEvent(studentA, "server:tick");
  assert.ok(tick.generated_at);
  assert.equal(tick.quotas.some((item) => item.resource_id === "event-1"), true);

  for (let index = 0; index < 51; index += 1) await sendChat(studentA, `message ${index}`);
  const historyClient = createClient(fixture.url, { transports: ["websocket"], autoConnect: false });
  const historyPromise = waitForEvent(historyClient, "chat:history");
  const historyConnected = once(historyClient, "connect");
  clients.push(historyClient);
  historyClient.connect();
  await historyConnected;
  assert.equal((await historyPromise).length, 50);

  const presenceOne = waitForEvent(studentA, "presence:update", (payload) => payload.online_users === 2);
  historyClient.close();
  assert.equal((await presenceOne).online_users, 2);

  const invalid = createClient(fixture.url, { auth: { token: "invalid" }, transports: ["websocket"] });
  const invalidError = await new Promise((resolve) => invalid.once("connect_error", resolve));
  assert.equal(invalidError.message, "invalid token");
  invalid.close();
});
