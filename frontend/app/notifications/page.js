"use client";

import { useEffect, useState } from "react";

import { PortalShell } from "@/components/portal-shell";
import { useSession } from "@/components/session-provider";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/student";

export default function NotificationsPage() {
  const { isAuthenticated } = useSession();
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const load = () => listNotifications().then(setNotifications).catch((reason) => setError(reason.message));
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    load();
    const refresh = () => load();
    window.addEventListener("portal-notification", refresh);
    return () => window.removeEventListener("portal-notification", refresh);
  }, [isAuthenticated]);
  const read = async (id) => { try { await markNotificationRead(id); await load(); } catch (reason) { setError(reason.message); } };
  const readAll = async () => { try { await markAllNotificationsRead(); await load(); } catch (reason) { setError(reason.message); } };
  return <PortalShell mode="csr"><main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14"><div className="flex items-end justify-between gap-4"><div><p className="eyebrow text-[var(--accent-strong)]">Akun</p><h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-[var(--forest)]">Notifikasi</h1></div>{isAuthenticated && <button type="button" onClick={readAll} className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent)]">Tandai semua dibaca</button>}</div>{!isAuthenticated && <p className="mt-8 text-sm text-muted">Masuk untuk melihat notifikasi.</p>}{error && <p role="alert" className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}{isAuthenticated && <div className="mt-8 space-y-3">{notifications.length ? notifications.map((notification) => <article key={notification.id} className={`surface rounded-[1.25rem] border p-5 ${notification.read_at ? "" : "border-[var(--accent)] bg-[color-mix(in_srgb,var(--sky)_18%,var(--surface))]"}`}><div className="flex items-start justify-between gap-4"><div><h2 className="font-semibold text-[var(--forest)]">{notification.title}</h2><p className="mt-2 text-sm leading-6 text-muted">{notification.message}</p><p className="mt-3 text-xs text-muted">{new Date(notification.created_at).toLocaleString("id-ID")}</p></div>{!notification.read_at && <button type="button" onClick={() => read(notification.id)} className="shrink-0 text-xs font-semibold text-[var(--accent-strong)]">Baca</button>}</div></article>) : <p className="text-sm text-muted">Belum ada notifikasi.</p>}</div>}</main></PortalShell>;
}
