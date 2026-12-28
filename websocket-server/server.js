import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

import jwt from "jsonwebtoken";
import { Server } from "socket.io";

const DEFAULT_PORT = Number(process.env.PORT || 3001);
const DEFAULT_INTERVAL_MS = 5000;
const MAX_HISTORY = 50;
const VALID_ROLES = new Set(["student", "ukm_admin", "admin"]);

function publicUserId(subject) {
  return `user-${createHash("sha256").update(subject).digest("hex").slice(0, 10)}`;
}

function compareSecret(received, expected) {
  if (typeof received !== "string" || typeof expected !== "string" || !expected) return false;
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length && timingSafeEqual(receivedBuffer, expectedBuffer);
}

function verifyClientToken(token, secret) {
  if (!token) return null;
  const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  if (typeof payload !== "object" || !payload.sub || !payload.role || !VALID_ROLES.has(String(payload.role))) throw new Error("invalid claims");
  return { subject: String(payload.sub), role: String(payload.role) };
}

function publicQuotaUpdate(payload) {
  if (!payload || !["event", "recruitment_division"].includes(payload.resource_type)) return null;
  if (typeof payload.resource_id !== "string" || !payload.resource_id) return null;
  if (!Number.isFinite(Number(payload.remaining_quota)) || Number(payload.remaining_quota) < 0) return null;
  const announced = Boolean(payload.announced);
  if (payload.resource_type === "recruitment_division" && !announced) return null;
  return {
    resource_type: payload.resource_type,
    resource_id: payload.resource_id,
    remaining_quota: Math.floor(Number(payload.remaining_quota)),
    announced,
    updated_at: new Date().toISOString(),
  };
}

function createRealtimeServer({ httpServer, secret, intervalMs = DEFAULT_INTERVAL_MS, logger = console }) {
  const io = new Server(httpServer, {
    cors: { origin: true, methods: ["GET", "POST"] },
    maxHttpBufferSize: 10000,
  });
  const history = [];
  const quotaUpdates = new Map();
  const onlineUserCount = () => new Set(
    [...io.sockets.sockets.values()]
      .map((socket) => socket.data.user?.subject)
      .filter(Boolean),
  ).size;

  const onlinePayload = () => ({ online_users: onlineUserCount() });
  const visibleSnapshot = () => ({
    online_users: onlineUserCount(),
    quotas: [...quotaUpdates.values()].map((item) => ({ ...item })),
    generated_at: new Date().toISOString(),
  });


  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.data.user = null;
      return next();
    }
    try {
      socket.data.user = verifyClientToken(token, secret);
      return next();
    } catch {
      return next(new Error("invalid token"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.data.user) socket.join(`user:${socket.data.user.subject}`);
    socket.emit("connection:status", { status: "connected" });
    socket.emit("presence:update", onlinePayload());
    socket.emit("chat:history", history.map((message) => ({ ...message })));
    socket.emit("server:tick", visibleSnapshot());
    io.emit("presence:update", onlinePayload());

    socket.on("presence:subscribe", () => {
      socket.emit("presence:update", onlinePayload());
    });

    socket.on("chat:send", (payload, acknowledge) => {
      if (!socket.data.user) {
        acknowledge?.({ ok: false, error: "authentication_required" });
        return;
      }
      const message = typeof payload?.message === "string" ? payload.message.trim() : "";
      if (!message || message.length > 500) {
        acknowledge?.({ ok: false, error: "invalid_message" });
        return;
      }
      const record = {
        id: randomUUID(),
        user_id: publicUserId(socket.data.user.subject),
        message,
        timestamp: new Date().toISOString(),
      };
      history.push(record);
      if (history.length > MAX_HISTORY) history.shift();
      io.emit("chat:message", { ...record });
      acknowledge?.({ ok: true, id: record.id });
    });

    socket.on("disconnect", () => {
      io.emit("presence:update", onlinePayload());
    });
  });

  const interval = setInterval(() => {
    io.emit("server:tick", visibleSnapshot());
  }, intervalMs);

  const close = async () => {
    clearInterval(interval);
    await new Promise((resolve) => io.close(resolve));
  };

  const handleInternalQuota = (request, response) => {
    if (request.method !== "POST" || request.url !== "/internal/quota-update") return false;
    const receivedSecret = request.headers["x-internal-secret"];
    if (!compareSecret(receivedSecret, secret)) {
      response.writeHead(401, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "unauthorized" }));
      return true;
    }
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10000) request.destroy();
    });
    request.on("end", () => {
      try {
        const update = publicQuotaUpdate(JSON.parse(body));
        if (!update) {
          response.writeHead(422, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: "invalid_public_quota_update" }));
          return;
        }
        quotaUpdates.set(`${update.resource_type}:${update.resource_id}`, update);
        io.emit("quota:update", { ...update });
        response.writeHead(202, { "content-type": "application/json" });
        response.end(JSON.stringify({ accepted: true }));
      } catch {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "invalid_json" }));
      }
    });
    return true;
  };

  const handleInternalNotification = (request, response) => {
    if (request.method !== "POST" || request.url !== "/internal/notification") return false;
    if (!compareSecret(request.headers["x-internal-secret"], secret)) {
      response.writeHead(401, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "unauthorized" }));
      return true;
    }
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10000) request.destroy();
    });
    request.on("end", () => {
      try {
        const payload = JSON.parse(body);
        if (!["user_id", "type", "title", "message"].every((key) => typeof payload?.[key] === "string" && payload[key].length > 0)) throw new Error("invalid payload");
        const notification = {
          user_id: payload.user_id,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          resource_type: typeof payload.resource_type === "string" ? payload.resource_type : null,
          resource_id: typeof payload.resource_id === "string" ? payload.resource_id : null,
        };
        io.to(`user:${notification.user_id}`).emit("notification:new", notification);
        response.writeHead(202, { "content-type": "application/json" });
        response.end(JSON.stringify({ accepted: true }));
      } catch {
        response.writeHead(422, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "invalid_notification" }));
      }
    });
    return true;
  };

  return { io, close, handleInternalQuota, handleInternalNotification, logger };
}

export { createRealtimeServer, publicQuotaUpdate, verifyClientToken };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const httpServer = createServer();
  const realtime = createRealtimeServer({ httpServer, secret: process.env.SECRET_TOKEN || "development-secret" });
  httpServer.on("request", (request, response) => {
    if (realtime.handleInternalQuota(request, response)) return;
    if (realtime.handleInternalNotification(request, response)) return;
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "ok" }));
      return;
    }
  });
  httpServer.listen(DEFAULT_PORT, () => {
    console.log(`WebSocket server listening on ${DEFAULT_PORT}`);
  });
  const shutdown = async () => {
    await realtime.close();
    httpServer.close();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
