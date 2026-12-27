"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { useSession } from "@/components/session-provider";
import { ManagementOperations } from "@/components/management-operations";
import {
  announceRecruitment, createDivision, createEvent, createRecruitment, createUkm, deleteEvent, deleteRecruitment,
  deleteUkm, evaluateApplication, getAuditLogs, getDashboard, getReportSummary, getReports, listApplications, listDivisions,
  listEvents, listRecruitments, listMyUkm, listUsers, setRecruitmentQuota, updateApplicationStatus,
} from "@/lib/management";
import { ReportSummary } from "@/components/report-summary";

const tabs = ["overview", "events", "recruitments", "applications", "ukm", "users", "reports", "advanced"];

function FormField({ label, children }) {
  return <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted">{label}{children}</label>;
}

function Input({ ...props }) {
  return <input {...props} className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]" />;
}

function ActionButton({ children, ...props }) {
  return <button {...props} className="rounded-xl bg-[var(--forest)] px-3.5 py-2.5 text-xs font-semibold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50">{children}</button>;
}

export function ManagementPanel() {
  const { user } = useSession();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const requestedEventId = searchParams.get("eventId") || "";
  const requestedRecruitmentId = searchParams.get("recruitmentId") || "";
  const [tab, setTab] = useState(() => tabs.includes(requestedTab) ? requestedTab : "overview");
  const [state, setState] = useState({ loading: true, error: "" });
  const [data, setData] = useState({ events: [], recruitments: [], ukm: [], users: [], applications: [], divisions: [], dashboard: null, audit: null, reports: null, reportSummary: null });
  const [selectedRecruitment, setSelectedRecruitment] = useState("");
  const [selectedUkm, setSelectedUkm] = useState("");
  const [eventForm, setEventForm] = useState({ ukm_id: "", title: "", description: "", starts_at: "", deadline: "", quota: 0, location: "", status: "published" });
  const [recruitmentForm, setRecruitmentForm] = useState({ ukm_id: "", title: "", description: "", deadline: "" });
  const [ukmForm, setUkmForm] = useState({ name: "", description: "" });
  const [divisionForm, setDivisionForm] = useState("");

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const [events, recruitments, ukm, users, dashboard, audit, reports, reportSummary] = await Promise.all([
        listEvents(), listRecruitments(), listMyUkm(), user?.role === "admin" ? listUsers() : Promise.resolve([]),
        user?.role === "admin" ? getDashboard() : Promise.resolve(null), user?.role === "admin" ? getAuditLogs() : Promise.resolve(null),
        getReports(), getReportSummary(),
      ]);
      const allowedUkmIds = new Set(ukm.map((item) => item.id));
      const visibleEvents = user?.role === "admin" ? events : events.filter((item) => allowedUkmIds.has(item.ukm_id));
      const visibleRecruitments = user?.role === "admin" ? recruitments : recruitments.filter((item) => allowedUkmIds.has(item.ukm_id));
      setData((current) => ({ ...current, events: visibleEvents, recruitments: visibleRecruitments, ukm, users, dashboard, audit, reports, reportSummary }));
      setEventForm((current) => ({ ...current, ukm_id: current.ukm_id && allowedUkmIds.has(current.ukm_id) ? current.ukm_id : ukm[0]?.id || "" }));
      setRecruitmentForm((current) => ({ ...current, ukm_id: current.ukm_id && allowedUkmIds.has(current.ukm_id) ? current.ukm_id : ukm[0]?.id || "" }));
      setSelectedRecruitment((current) => requestedRecruitmentId && visibleRecruitments.some((item) => item.id === requestedRecruitmentId) ? requestedRecruitmentId : current && visibleRecruitments.some((item) => item.id === current) ? current : visibleRecruitments[0]?.id || "");
      setSelectedUkm((current) => current && ukm.some((item) => item.id === current) ? current : ukm[0]?.id || "");
      setState({ loading: false, error: "" });
    } catch (error) {
      setState({ loading: false, error: error.message });
    }
  };

  useEffect(() => {
    if (tabs.includes(requestedTab)) setTab(requestedTab);
  }, [requestedTab]);

  useEffect(() => { load(); }, [user?.role]);

  const refreshApplications = async (recruitmentId = selectedRecruitment) => {
    if (!recruitmentId) return;
    try {
      const applications = await listApplications(recruitmentId);
      setData((current) => ({ ...current, applications }));
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => { if (tab === "applications") refreshApplications(); }, [tab, selectedRecruitment]);
  useEffect(() => {
    if (tab !== "ukm" || !selectedUkm) return;
    listDivisions(selectedUkm).then((divisions) => setData((current) => ({ ...current, divisions }))).catch((error) => toast.error(error.message));
  }, [tab, selectedUkm]);

  const submitEvent = async (event) => {
    event.preventDefault();
    try { await createEvent({ ...eventForm, quota: Number(eventForm.quota), starts_at: new Date(eventForm.starts_at).toISOString(), deadline: new Date(eventForm.deadline).toISOString() }); toast.success("Event dibuat"); await load(); } catch (error) { toast.error(error.message); }
  };
  const submitRecruitment = async (event) => {
    event.preventDefault();
    try { await createRecruitment({ ...recruitmentForm, deadline: new Date(recruitmentForm.deadline).toISOString() }); toast.success("Recruitment dibuat"); await load(); } catch (error) { toast.error(error.message); }
  };
  const submitUkm = async (event) => {
    event.preventDefault();
    try { await createUkm(ukmForm); setUkmForm({ name: "", description: "" }); toast.success("UKM dibuat"); await load(); } catch (error) { toast.error(error.message); }
  };
  const deleteResource = async (action, label) => {
    try { await action(); toast.success(`${label} dihapus`); await load(); } catch (error) { toast.error(error.message); }
  };

  const title = useMemo(() => ({ overview: "Ringkasan", events: "Kelola event", recruitments: "Kelola recruitment", applications: "Review lamaran", ukm: "Kelola UKM dan divisi", users: "Kelola pengguna", reports: "Laporan agregat", advanced: "Operasi lanjutan" }[tab]), [tab]);
  if (state.loading) return <p className="mt-8 text-sm text-muted">Memuat data management...</p>;
  if (state.error) return <p role="alert" className="mt-8 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{state.error}</p>;
  return <div className="mt-6 grid gap-5 lg:grid-cols-[230px_1fr]">
    <aside className="surface h-fit rounded-[1.5rem] p-2 shadow-sm">{tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${tab === item ? "bg-[var(--forest)] text-white" : "text-muted hover:bg-[var(--surface-muted)] hover:text-[var(--forest)]"}`}>{({ overview: "Overview", events: "Event", recruitments: "Recruitment", applications: "Lamaran", ukm: "UKM & divisi", users: "Pengguna", reports: "Laporan", advanced: "Lanjutan" }[item])}</button>)}</aside>
    <section className="surface rounded-[1.5rem] p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow text-[var(--accent-strong)]">Management · {user?.role}</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-[var(--forest)]">{title}</h1></div><button type="button" onClick={load} className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent)]">Refresh</button></div>
      {tab === "overview" && <div className="mt-6 grid gap-3 sm:grid-cols-3"><Stat label="Event" value={data.events.length} /><Stat label="Recruitment" value={data.recruitments.length} /><Stat label={user?.role === "admin" ? "Request audit" : "Pendaftar"} value={user?.role === "admin" ? (data.dashboard?.total_requests ?? "-") : (data.reportSummary?.registrations?.registered ?? "-")} /></div>}
      {tab === "events" && <div className="mt-6 space-y-6"><form onSubmit={submitEvent} className="grid gap-3 rounded-xl border border-[var(--line)] p-4 sm:grid-cols-2"><FormField label="UKM"><select required value={eventForm.ukm_id} onChange={(event) => setEventForm({ ...eventForm, ukm_id: event.target.value })} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{data.ukm.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField><FormField label="Judul"><Input required minLength="3" value={eventForm.title} onChange={(event) => setEventForm({ ...eventForm, title: event.target.value })} /></FormField><FormField label="Mulai"><Input required type="datetime-local" value={eventForm.starts_at} onChange={(event) => setEventForm({ ...eventForm, starts_at: event.target.value })} /></FormField><FormField label="Deadline"><Input required type="datetime-local" value={eventForm.deadline} onChange={(event) => setEventForm({ ...eventForm, deadline: event.target.value })} /></FormField><FormField label="Kuota"><Input required type="number" min="0" value={eventForm.quota} onChange={(event) => setEventForm({ ...eventForm, quota: event.target.value })} /></FormField><FormField label="Status"><select value={eventForm.status} onChange={(event) => setEventForm({ ...eventForm, status: event.target.value })} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm"><option value="published">Terbitkan sekarang</option><option value="draft">Simpan sebagai draft</option><option value="closed">Tutup pendaftaran</option></select></FormField><FormField label="Lokasi"><Input value={eventForm.location} onChange={(event) => setEventForm({ ...eventForm, location: event.target.value })} /></FormField><FormField label="Deskripsi"><textarea value={eventForm.description} onChange={(event) => setEventForm({ ...eventForm, description: event.target.value })} className="mt-1 min-h-20 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm sm:col-span-2" /></FormField><ActionButton>Buat event</ActionButton></form><ResourceList items={data.events} render={(item) => <><div><p className="font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted">{item.status} · {item.registered_count}/{item.quota} peserta</p></div><button type="button" onClick={() => deleteResource(() => deleteEvent(item.id), "Event")} className="text-xs font-semibold text-red-300">Hapus</button></>} /></div>}
      {tab === "recruitments" && <div className="mt-6 space-y-6"><form onSubmit={submitRecruitment} className="grid gap-3 rounded-xl border border-[var(--line)] p-4 sm:grid-cols-2"><FormField label="UKM"><select required value={recruitmentForm.ukm_id} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, ukm_id: event.target.value })} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{data.ukm.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField><FormField label="Judul"><Input required minLength="3" value={recruitmentForm.title} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, title: event.target.value })} /></FormField><FormField label="Deadline"><Input required type="datetime-local" value={recruitmentForm.deadline} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, deadline: event.target.value })} /></FormField><FormField label="Deskripsi"><textarea value={recruitmentForm.description} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, description: event.target.value })} className="mt-1 min-h-20 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm" /></FormField><ActionButton>Buat recruitment</ActionButton></form><ResourceList items={data.recruitments} render={(item) => <><div><p className="font-semibold">{item.title}</p><p className="text-xs text-muted">{item.status} · {item.announced_at ? "sudah diumumkan" : "belum diumumkan"}</p></div><div className="flex gap-3"><button type="button" onClick={async () => { try { await announceRecruitment(item.id); toast.success("Recruitment diumumkan"); await load(); } catch (error) { toast.error(error.message); } }} className="text-xs font-semibold text-[var(--accent)]">Umumkan</button><button type="button" onClick={() => deleteResource(() => deleteRecruitment(item.id), "Recruitment")} className="text-xs font-semibold text-red-300">Hapus</button></div></>} /></div>}
      {tab === "applications" && <div className="mt-6"><select value={selectedRecruitment} onChange={(event) => setSelectedRecruitment(event.target.value)} className="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{data.recruitments.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><div className="mt-4 space-y-3">{data.applications.map((item) => <article key={item.id} className="rounded-xl border border-[var(--line)] p-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">{item.user_id}</p><p className="mt-1 text-xs text-muted">{item.motivation}</p></div><select value={item.status} onChange={async (event) => { try { await updateApplicationStatus(item.id, event.target.value); toast.success("Status diperbarui"); refreshApplications(); } catch (error) { toast.error(error.message); } }} className="h-fit rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-2 py-2 text-xs"><option value="berkas">Berkas</option><option value="wawancara">Wawancara</option><option value="diterima">Diterima</option><option value="ditolak">Ditolak</option></select></div><button type="button" onClick={async () => { try { await evaluateApplication(item.id); toast.success("Evaluasi dibuat"); } catch (error) { toast.error(error.message); } }} className="mt-3 text-xs font-semibold text-[var(--accent)]">Evaluasi AI</button></article>)}{!data.applications.length && <p className="text-sm text-muted">Belum ada lamaran.</p>}</div></div>}
      {tab === "ukm" && <div className="mt-6 space-y-6">{user?.role === "admin" && <form onSubmit={submitUkm} className="grid gap-3 rounded-xl border border-[var(--line)] p-4 sm:grid-cols-2"><FormField label="Nama UKM"><Input required minLength="2" value={ukmForm.name} onChange={(event) => setUkmForm({ ...ukmForm, name: event.target.value })} /></FormField><FormField label="Deskripsi"><Input value={ukmForm.description} onChange={(event) => setUkmForm({ ...ukmForm, description: event.target.value })} /></FormField><ActionButton>Buat UKM</ActionButton></form>}<select value={selectedUkm} onChange={(event) => setSelectedUkm(event.target.value)} className="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{data.ukm.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><form onSubmit={async (event) => { event.preventDefault(); try { await createDivision(selectedUkm, { name: divisionForm }); setDivisionForm(""); toast.success("Divisi dibuat"); const divisions = await listDivisions(selectedUkm); setData((current) => ({ ...current, divisions })); } catch (error) { toast.error(error.message); } }} className="flex gap-2"><Input required minLength="2" value={divisionForm} onChange={(event) => setDivisionForm(event.target.value)} placeholder="Nama divisi baru" /><ActionButton>Tambah divisi</ActionButton></form><ResourceList items={data.ukm} render={(item) => <><div><p className="font-semibold">{item.name}</p><p className="text-xs text-muted">{item.description}</p></div>{user?.role === "admin" && <button type="button" onClick={() => deleteResource(() => deleteUkm(item.id), "UKM")} className="text-xs font-semibold text-red-300">Hapus</button>}</>} /><ResourceList items={data.divisions} render={(item) => <><span>{item.name}</span><span className="text-xs text-muted">{item.id}</span></>} /></div>}
      {tab === "users" && <ResourceList items={data.users} render={(item) => <><div><p className="font-semibold">{item.name}</p><p className="text-xs text-muted">{item.email}</p></div><span className="rounded-full bg-[var(--surface-muted)] px-2 py-1 text-xs">{item.role}</span></>} />}
      {tab === "advanced" && <ManagementOperations events={data.events} recruitments={data.recruitments} ukm={data.ukm} initialEventId={requestedEventId} initialRecruitmentId={requestedRecruitmentId} />}
      {tab === "reports" && <ReportSummary report={data.reportSummary} />}
      {data.reports && <p className="mt-6 text-xs text-muted">{data.reports.message}</p>}
    </section>
  </div>;
}

function Stat({ label, value }) { return <div className="rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface-muted)] p-4"><p className="text-xs text-muted">{label}</p><p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--forest)]">{value}</p></div>; }
function ResourceList({ items, render }) { return <div className="space-y-2">{items.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--line-strong)]">{render(item)}</div>)}{!items.length && <p className="text-sm text-muted">Belum ada data.</p>}</div>; }
