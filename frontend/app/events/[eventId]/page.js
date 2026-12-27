"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { PortalShell } from "@/components/portal-shell";
import { useSession } from "@/components/session-provider";
import { apiRequest } from "@/lib/api";
import { cancelEventRegistration, getEvent, getMyRegistration, registerForEvent } from "@/lib/student";

export default function EventDetailPage({ params }) {
  const { isAuthenticated, user } = useSession();
  const [event, setEvent] = useState(null);
  const [registered, setRegistered] = useState(false);
  const [state, setState] = useState({ loading: true, error: "", busy: false, confirming: false });
  const eventId = params.eventId;

  useEffect(() => {
    getEvent(eventId)
      .then((value) => {
        setEvent(value);
        if (isAuthenticated && user?.role === "student") return getMyRegistration(eventId).then(() => setRegistered(true)).catch(() => undefined);
      })
      .catch((error) => setState({ loading: false, error: error.message, busy: false }))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, [eventId, isAuthenticated, user?.role]);

  const requestRegistration = () => {
    if (!isAuthenticated) {
      window.location.href = "/login";
      return;
    }
    setState((current) => ({ ...current, confirming: true, error: "" }));
  };

  const toggleRegistration = async () => {
    setState((current) => ({ ...current, busy: true, confirming: false, error: "" }));
    try {
      if (registered) await cancelEventRegistration(eventId);
      else await registerForEvent(eventId);
      setRegistered((current) => !current);
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    } finally {
      setState((current) => ({ ...current, busy: false }));
    }
  };
  return <PortalShell mode="csr">
    {state.confirming && event && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--forest)_48%,transparent)] px-4" role="presentation"><div role="dialog" aria-modal="true" aria-labelledby="registration-dialog-title" className="surface w-full max-w-md rounded-[1.5rem] p-6 shadow-[var(--shadow-soft)] sm:p-7"><p className="eyebrow text-[var(--accent-strong)]">Konfirmasi pendaftaran</p><h2 id="registration-dialog-title" className="mt-3 text-2xl font-semibold tracking-tight text-[var(--forest)]">Daftar ke event ini?</h2><p className="mt-3 text-sm leading-6 text-muted">Kamu akan terdaftar sebagai peserta untuk <strong className="text-[var(--forest)]">{event.title}</strong> menggunakan akun yang sedang aktif.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setState((current) => ({ ...current, confirming: false }))} className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-semibold transition-colors hover:border-[var(--accent)]">Batal</button><button type="button" onClick={toggleRegistration} className="rounded-xl bg-[var(--forest)] px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50" disabled={state.busy}>Konfirmasi pendaftaran</button></div></div></div>}
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <Link href="/ssr" className="text-sm font-semibold text-[var(--accent-strong)]">← Kembali ke agenda</Link>
      {state.loading && <p className="mt-8 text-sm text-muted">Memuat event...</p>}
      {state.error && <p role="alert" className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{state.error}</p>}
      {event && <article className="surface mt-8 overflow-hidden rounded-[2rem] shadow-[var(--shadow-soft)]"><div className="grid lg:grid-cols-[1.1fr_.9fr]"><div className="paper-section p-6 sm:p-10 lg:p-14"><p className="eyebrow text-[var(--accent-strong)]">Event kampus</p><h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.05em] text-[var(--forest)] sm:text-5xl">{event.title}</h1><p className="mt-5 max-w-xl leading-7 text-muted">{event.description}</p></div><div className="bg-[var(--forest)] p-6 text-white sm:p-10"><dl className="grid gap-5"><div><dt className="text-xs uppercase tracking-[0.14em] text-white/60">UKM</dt><dd className="mt-1 font-semibold">{event.ukm?.name || event.ukm_name || "-"}</dd></div><div><dt className="text-xs uppercase tracking-[0.14em] text-white/60">Mulai</dt><dd className="mt-1 font-semibold">{new Date(event.starts_at).toLocaleString("id-ID")}</dd></div><div><dt className="text-xs uppercase tracking-[0.14em] text-white/60">Kuota terisi</dt><dd className="mt-1 font-semibold">{event.registered_count}/{event.quota}</dd></div></dl>{user?.role === "student" || !user ? <button type="button" onClick={registered ? toggleRegistration : requestRegistration} disabled={state.busy} className="mt-10 w-full rounded-xl bg-[var(--sky)] px-4 py-3 text-sm font-semibold text-[var(--forest)] transition-transform hover:-translate-y-0.5 disabled:opacity-50">{state.busy ? "Memproses..." : registered ? "Batalkan pendaftaran" : "Daftar event"}</button> : <Link href="/manage" className="mt-10 inline-flex w-full justify-center rounded-xl bg-[var(--sky)] px-4 py-3 text-sm font-semibold text-[var(--forest)]">Kelola event</Link>}</div></div></article>}
    </main>
  </PortalShell>;
}
