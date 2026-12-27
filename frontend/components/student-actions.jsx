"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { apiRequest } from "@/lib/api";
import { useSession } from "@/components/session-provider";
import { getPortalAction } from "@/lib/portal-actions";

export function EventAction({ event, onChanged }) {
  const { isAuthenticated, user } = useSession();
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const action = getPortalAction(user?.role, "event", event.id);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "student") {
      setRegistered(false);
      return;
    }
    apiRequest(`/events/${event.id}/registrations/me`).then(() => setRegistered(true)).catch(() => setRegistered(false));
  }, [event.id, isAuthenticated, user?.role]);

  const register = async () => {
    if (!isAuthenticated) {
      toast.error("Masuk terlebih dahulu untuk mendaftar");
      return;
    }
    setBusy(true);
    try {
      if (registered) {
        await apiRequest(`/events/${event.id}/registrations/me`, { method: "DELETE" });
        setRegistered(false);
        toast.success("Pendaftaran event dibatalkan");
      } else {
        await apiRequest(`/events/${event.id}/registrations`, { method: "POST" });
        setRegistered(true);
        toast.success("Berhasil mendaftar event");
      }
      onChanged?.();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const requestRegistration = () => {
    if (!isAuthenticated) {
      toast.error("Masuk terlebih dahulu untuk mendaftar");
      return;
    }
    if (registered) {
      register();
      return;
    }
    setConfirming(true);
  };

  if (action.href) return <Link href={action.href} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-semibold transition-all hover:border-[var(--card-accent)] hover:text-[var(--card-accent)]">{action.label}</Link>;
  return <>
    <button type="button" disabled={busy} onClick={requestRegistration} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-semibold transition-all hover:border-[var(--card-accent)] hover:text-[var(--card-accent)] disabled:opacity-50">{busy ? "Memproses..." : registered ? "Batalkan pendaftaran" : action.label}</button>
    {confirming && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--forest)_48%,transparent)] px-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby={`event-registration-${event.id}`} className="surface w-full max-w-md rounded-[1.5rem] p-6 shadow-[var(--shadow-soft)] sm:p-7">
        <p className="eyebrow text-[var(--accent-strong)]">Konfirmasi pendaftaran</p>
        <h2 id={`event-registration-${event.id}`} className="mt-3 text-2xl font-semibold tracking-tight text-[var(--forest)]">Daftar ke event ini?</h2>
        <p className="mt-3 text-sm leading-6 text-muted">Kamu akan terdaftar sebagai peserta untuk <strong className="text-[var(--forest)]">{event.title}</strong>.</p>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-semibold">Batal</button>
          <button type="button" onClick={() => { setConfirming(false); register(); }} className="flex-1 rounded-xl bg-[var(--forest)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)]">Konfirmasi</button>
        </div>
      </div>
    </div>}
  </>;
}

export function RecruitmentAction({ recruitment }) {
  const { isAuthenticated, user } = useSession();
  const [open, setOpen] = useState(false);
  const [divisionId, setDivisionId] = useState(recruitment.divisions?.[0]?.id || "");
  const [motivation, setMotivation] = useState("");
  const [busy, setBusy] = useState(false);
  const action = getPortalAction(user?.role, "recruitment", recruitment.id);

  const submit = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      toast.error("Masuk terlebih dahulu untuk melamar");
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/recruitments/${recruitment.id}/applications`, { method: "POST", body: { division_id: divisionId, motivation } });
      toast.success("Lamaran berhasil dikirim");
      setOpen(false);
      setMotivation("");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (action.href) return <Link href={action.href} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all" style={{ backgroundColor: "var(--card-accent)", color: "var(--action-ink)" }}>{action.label}</Link>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all active:scale-[0.98]" style={{ backgroundColor: "var(--card-accent)", color: "var(--action-ink)" }}>{action.label}</button>;
  return <form onSubmit={submit} className="mt-5 space-y-3 rounded-xl border border-[var(--line)] p-3">
    <label className="block text-xs font-semibold">Pilih divisi<select required value={divisionId} onChange={(event) => setDivisionId(event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-2 py-2 text-sm">{recruitment.divisions?.map((division) => <option key={division.id || division.name} value={division.id}>{division.name} ({division.quota})</option>)}</select></label>
    <label className="block text-xs font-semibold">Motivasi<textarea required minLength={20} maxLength={5000} value={motivation} onChange={(event) => setMotivation(event.target.value)} className="mt-1 min-h-24 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-2 py-2 text-sm" placeholder="Minimal 20 karakter" /></label>
    <div className="flex gap-2"><button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold">Batal</button><button disabled={busy || !divisionId} className="flex-1 rounded-lg bg-[var(--card-accent)] px-3 py-2 text-xs font-semibold text-[var(--action-ink)]">{busy ? "Mengirim..." : "Kirim lamaran"}</button></div>
  </form>;
}
