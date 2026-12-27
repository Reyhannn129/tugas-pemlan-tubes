import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";
import jwt from "jsonwebtoken";
import { io as createClient } from "socket.io-client";
import { createRealtimeServer } from "../server.js";

const SECRET = "test-secret";

test("accepts authenticated internal notifications and broadcasts them", async (t) => {
  const httpServer = createServer();
  const realtime = createRealtimeServer({ httpServer, secret: SECRET, intervalMs: 1000 });
  httpServer.on("request", (request, response) => {
    if (!realtime.handleInternalNotification(request, response)) {
      response.writeHead(404);
      response.end();
    }
  });
  httpServer.listen(0);
  await once(httpServer, "listening");
  const { port } = httpServer.address();
  const token = jwt.sign({ sub: "user-1", role: "student" }, SECRET, { algorithm: "HS256" });
  const socket = createClient(`http://127.0.0.1:${port}`, { auth: { token }, transports: ["websocket"] });

  t.after(async () => {
    socket.disconnect();
    await realtime.close();
    if (httpServer.listening) await new Promise((resolve) => httpServer.close(resolve));
  });
  await new Promise((resolve) => socket.on("connect", resolve));
  const received = new Promise((resolve) => socket.once("notification:new", resolve));
  const response = await fetch(`http://127.0.0.1:${port}/internal/notification`, {
    method: "POST",
    headers: { "x-internal-secret": SECRET, "content-type": "application/json" },
    body: JSON.stringify({ user_id: "user-1", type: "application_status", title: "Status", message: "Updated" }),
  });
  assert.equal(response.status, 202);
  assert.deepEqual(await received, { user_id: "user-1", type: "application_status", title: "Status", message: "Updated", resource_type: null, resource_id: null });
});
