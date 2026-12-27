"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { PortalShell } from "@/components/portal-shell";
import { useSession } from "@/components/session-provider";
import { getRecruitment, getRecruitmentDivisions, submitApplication } from "@/lib/student";

export default function RecruitmentDetailPage({ params }) {
  const { isAuthenticated, user } = useSession();
  const [recruitment, setRecruitment] = useState(null);
  const [divisions, setDivisions] = useState([]);
  const [motivation, setMotivation] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [state, setState] = useState({ loading: true, busy: false, error: "", success: "" });
  const recruitmentId = params.recruitmentId;

  useEffect(() => {
    Promise.all([getRecruitment(recruitmentId), getRecruitmentDivisions(recruitmentId)])
      .then(([value, availableDivisions]) => {
        setRecruitment(value);
        setDivisions(availableDivisions || []);
        setDivisionId(availableDivisions?.[0]?.id || "");
      })
      .catch((error) => setState((current) => ({ ...current, error: error.message })))
      .finally(() => setState((current) => ({ ...current, loading: false })));
  }, [recruitmentId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      window.location.href = "/login";
      return;
    }
    setState((current) => ({ ...current, busy: true, error: "", success: "" }));
    try {
      await submitApplication(recruitmentId, { division_id: divisionId, motivation });
      setState((current) => ({ ...current, busy: false, success: "Lamaran berhasil dikirim." }));
      setMotivation("");
    } catch (error) {
      setState((current) => ({ ...current, busy: false, error: error.message }));
    }
  };

  return <PortalShell mode="csr"><main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
    <Link href="/ssr" className="text-sm font-semibold text-[var(--accent-strong)]">← Kembali ke agenda</Link>
    {state.loading && <p className="mt-8 text-sm text-muted">Memuat recruitment...</p>}
    {state.error && <p role="alert" className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{state.error}</p>}
    {state.success && <p className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--accent)_45%,var(--line))] bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--accent-strong)]">{state.success}</p>}
    {recruitment && <article className="surface mt-8 overflow-hidden rounded-[2rem] shadow-[var(--shadow-soft)]"><div className="grid lg:grid-cols-[.9fr_1.1fr]"><div className="bg-[var(--forest)] p-6 text-white sm:p-10 lg:p-14"><p className="eyebrow text-white/60">Open recruitment</p><h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-5xl">{recruitment.title}</h1><p className="mt-5 leading-7 text-white/75">{recruitment.description}</p><p className="mt-6 text-sm text-white/70">Deadline: {new Date(recruitment.deadline).toLocaleString("id-ID")}</p></div><div className="paper-section p-6 sm:p-10 lg:p-14">{user?.role === "student" || !user ? <form onSubmit={submit} className="space-y-5"><label className="block text-sm font-semibold">Divisi<select required value={divisionId} onChange={(event) => setDivisionId(event.target.value)} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 outline-none focus:border-[var(--accent)]">{divisions.map((division) => <option key={division.id} value={division.id}>{division.name}</option>)}</select></label><label className="block text-sm font-semibold">Motivasi<textarea required minLength={20} maxLength={5000} value={motivation} onChange={(event) => setMotivation(event.target.value)} className="mt-2 min-h-36 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 outline-none focus:border-[var(--accent)]" /></label><button disabled={state.busy || !divisionId} className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50">{state.busy ? "Mengirim..." : "Kirim lamaran"}</button></form> : <Link href="/manage" className="inline-flex w-full justify-center rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white">Kelola recruitment</Link>}</div></div></article>}
  </main></PortalShell>;
}
