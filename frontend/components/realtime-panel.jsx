"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, MessageCircle, Send, Users, Wifi, WifiOff } from "lucide-react";
import { io } from "socket.io-client";

import { formatDateTime } from "@/lib/format";
import { useSession } from "@/components/session-provider";

const defaultSocketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://127.0.0.1:3001";

export function RealtimePanel({ socketUrl = defaultSocketUrl }) {
  const { token } = useSession();
  const [connection, setConnection] = useState("disconnected");
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [messages, setMessages] = useState([]);
  const [latestQuota, setLatestQuota] = useState(null);
  const [draft, setDraft] = useState("");
  const [chatError, setChatError] = useState("");
  const [hasToken, setHasToken] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    const hasAccessToken = Boolean(token);
    setHasToken(hasAccessToken);
    const socket = io(socketUrl, {
      auth: token ? { token } : {},
      transports: ["websocket"],
      reconnectionAttempts: 3,
    });
    socketRef.current = socket;

    socket.on("connection:status", ({ status }) => setConnection(status));
    socket.on("presence:update", ({ online_users: count }) => setOnlineUsers(Number(count) || 0));
    socket.on("chat:history", (history) => setMessages(Array.isArray(history) ? history.slice(-50) : []));
    socket.on("chat:message", (message) => setMessages((current) => [...current, message].slice(-50)));
    socket.on("quota:update", (update) => setLatestQuota(update));
    socket.on("notification:new", (notification) => window.dispatchEvent(new CustomEvent("portal-notification", { detail: notification })));
    socket.on("application:update", (application) => window.dispatchEvent(new CustomEvent("portal-application-update", { detail: application })));
    socket.on("server:tick", (snapshot) => {
      setOnlineUsers(Number(snapshot?.online_users) || 0);
      const publicEventQuota = snapshot?.quotas?.find((quota) => quota.resource_type === "event");
      if (publicEventQuota) setLatestQuota(publicEventQuota);
    });
    socket.on("connect_error", () => setConnection("disconnected"));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [socketUrl, token]);

  const latestQuotaLabel = useMemo(() => {
    if (!latestQuota) return "Menunggu update kuota";
    return `${latestQuota.resource_type === "event" ? "Event" : "Recruitment"} · ${latestQuota.remaining_quota} kursi tersisa`;
  }, [latestQuota]);

  const sendMessage = (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    if (!hasToken) {
      setChatError("Login diperlukan untuk mengirim chat.");
      return;
    }
    setChatError("");
    const socket = socketRef.current;
    if (!socket?.connected) {
      setChatError("Koneksi real-time belum siap.");
      return;
    }
    socket.emit("chat:send", { message }, (result) => {
      if (!result?.ok) setChatError("Pesan tidak dapat dikirim.");
      else setDraft("");
    });
  };

  return (
    <section className="surface rounded-2xl p-5 sm:p-6" aria-label="Monitoring real-time">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Live monitor</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Pantauan real-time</h2>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${connection === "connected" ? "border-[color-mix(in_srgb,var(--accent)_55%,var(--line))] text-[var(--accent)]" : "border-[var(--line)] text-muted"}`}>
          {connection === "connected" ? <Wifi size={14} /> : <WifiOff size={14} />} {connection === "connected" ? "Terhubung" : "Offline"}
        </span>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[var(--surface-muted)] p-4"><div className="flex items-center gap-2 text-xs text-muted"><Users size={15} /> Pengguna online</div><p className="mt-3 text-3xl font-semibold tracking-tight">{onlineUsers}</p></div>
        <div className="rounded-2xl bg-[var(--surface-muted)] p-4"><div className="flex items-center gap-2 text-xs text-muted"><Activity size={15} /> Kuota terakhir</div><p className="mt-3 text-sm font-semibold leading-6">{latestQuotaLabel}</p></div>
      </div>
      <div className="mt-5 rounded-2xl border border-[var(--line)] p-4">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-medium"><MessageCircle size={16} className="text-[var(--accent)]" /> Riwayat pesan</div><span className="text-xs text-muted">{messages.length}/50</span></div>
        <div className="mt-3 max-h-28 space-y-2 overflow-y-auto text-sm">
          {messages.length ? messages.slice(-3).map((message) => <div key={message.id} className="flex items-start justify-between gap-3"><p className="truncate text-muted"><span className="font-medium text-[var(--text)]">{message.user_id}</span> {message.message}</p><time className="shrink-0 text-[10px] text-muted">{formatDateTime(message.timestamp)}</time></div>) : <p className="text-xs text-muted">Belum ada pesan publik.</p>}
        </div>
        <form onSubmit={sendMessage} className="mt-4 flex gap-2"><label className="sr-only" htmlFor="realtime-chat">Pesan chat</label><input id="realtime-chat" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={hasToken ? "Tulis pesan" : "Login untuk chat"} disabled={!hasToken} className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60" /><button type="submit" aria-label="Kirim pesan" className="rounded-xl bg-[var(--accent)] px-3.5 text-[var(--accent-ink)] transition-transform active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50" disabled={!hasToken}><Send size={16} /></button></form>
        {chatError && <p className="mt-2 text-xs text-[var(--danger)]">{chatError}</p>}
      </div>
    </section>
  );
}
