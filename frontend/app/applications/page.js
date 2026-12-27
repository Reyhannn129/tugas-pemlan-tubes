"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { apiRequest } from "@/lib/api";
import { useSession } from "@/components/session-provider";
import { PortalShell } from "@/components/portal-shell";

export default function ApplicationsPage() {
  const { isAuthenticated } = useSession();
  const [applications, setApplications] = useState([]);
  const [state, setState] = useState({ loading: true, error: "" });

  useEffect(() => {
    if (!isAuthenticated) {
      setState({ loading: false, error: "Masuk untuk melihat lamaran Anda." });
      return;
    }
    apiRequest("/applications/me")
      .then((data) => {
        setApplications(data || []);
        setState({ loading: false, error: "" });
      })
      .catch((error) => setState({ loading: false, error: error.message }));
  }, [isAuthenticated]);

  return <PortalShell mode="csr"><div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
    <div className="flex items-end justify-between gap-4"><div><p className="eyebrow text-[var(--accent-strong)]">Akun mahasiswa</p><h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-[var(--forest)]">Lamaran saya</h1></div><Link href="/ssr" className="text-sm font-semibold text-[var(--accent-strong)]">Kembali ke agenda</Link></div>
    {state.loading && <p className="mt-8 text-sm text-muted">Memuat lamaran...</p>}
    {state.error && <p role="alert" className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{state.error}</p>}
    {!state.loading && !state.error && <div className="mt-8 space-y-4">{applications.length ? applications.map((application) => <article key={application.id} className="surface rounded-[1.5rem] p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted">Recruitment {application.recruitment_id}</p><h2 className="mt-1 font-semibold text-[var(--forest)]">Status: {application.visible_status || application.status}</h2></div><span className="rounded-full bg-[color-mix(in_srgb,var(--sky)_45%,var(--surface))] px-3 py-1 text-xs font-semibold text-[var(--forest)]">{application.status}</span></div><p className="mt-4 text-sm leading-6 text-muted">{application.motivation}</p><p className="mt-4 text-xs text-muted">Dikirim {new Date(application.submitted_at).toLocaleString("id-ID")}</p></article>) : <div className="surface rounded-[1.5rem] px-5 py-12 text-center text-sm text-muted">Belum ada lamaran.</div>}</div>}
  </div></PortalShell>;
}
