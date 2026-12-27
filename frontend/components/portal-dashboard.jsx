"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Filter,
  Moon,
  Search,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { QuotaChart } from "@/components/quota-chart";
import { RealtimePanel } from "@/components/realtime-panel";
import { formatDate, formatDateTime, getCountdown, getQuotaPercent } from "@/lib/format";

function QuotaBar({ used, quota }) {
  const percent = getQuotaPercent(used, quota);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-muted">Kuota terisi</span>
        <span className="font-semibold text-[var(--text)]">{used}/{quota}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]" role="progressbar" aria-valuenow={used} aria-valuemin="0" aria-valuemax={quota}>
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{quota - used} kursi masih tersedia</p>
    </div>
  );
}

function EventCard({ event, onAction }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="surface rounded-2xl p-5 transition-colors hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--line))]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent)]">{event.category}</span>
          <h3 className="mt-3 text-xl font-semibold tracking-tight">{event.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{event.description}</p>
        </div>
        <span className="rounded-xl bg-[var(--surface-muted)] p-2.5 text-[var(--accent)]"><CalendarDays size={18} /></span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 border-y border-[var(--line)] py-4 text-sm">
        <div><p className="text-xs text-muted">Mulai</p><p className="mt-1 font-medium">{formatDateTime(event.starts_at)}</p></div>
        <div><p className="text-xs text-muted">Pendaftaran</p><p className="mt-1 font-medium">{getCountdown(event.deadline)}</p></div>
      </div>
      <div className="mt-5"><QuotaBar used={event.registered_count} quota={event.quota} /></div>
      <button onClick={() => onAction(event.title)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-semibold transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] active:translate-y-px">
        Lihat detail <ArrowUpRight size={16} />
      </button>
    </motion.article>
  );
}

function RecruitmentCard({ recruitment, onAction }) {
  const totalQuota = recruitment.divisions?.reduce((sum, division) => sum + division.quota, 0) || 0;
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="surface rounded-2xl p-5 transition-colors hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--line))]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent)]">Open recruitment</span>
          <h3 className="mt-3 text-xl font-semibold tracking-tight">{recruitment.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{recruitment.description}</p>
        </div>
        <span className="rounded-xl bg-[var(--surface-muted)] p-2.5 text-[var(--accent)]"><Users size={18} /></span>
      </div>
      <div className="mt-6 flex items-center justify-between border-y border-[var(--line)] py-4 text-sm">
        <div><p className="text-xs text-muted">UKM</p><p className="mt-1 font-medium">{recruitment.ukm_name}</p></div>
        <div className="text-right"><p className="text-xs text-muted">Deadline</p><p className="mt-1 font-medium">{getCountdown(recruitment.deadline)}</p></div>
      </div>
      <div className="mt-5">
        <p className="mb-3 text-xs text-muted">Divisi yang dibuka</p>
        <div className="flex flex-wrap gap-2">
          {recruitment.divisions?.map((division) => <span key={division.name} className="rounded-full border border-[var(--line)] px-3 py-1.5 text-xs text-muted">{division.name} <strong className="text-[var(--text)]">{division.quota}</strong></span>)}
        </div>
        <p className="mt-3 text-xs text-muted">Total kuota {totalQuota} orang. Status seleksi dipantau dari akunmu.</p>
      </div>
      <button onClick={() => onAction(recruitment.title)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98]">
        Daftar sekarang <ArrowUpRight size={16} />
      </button>
    </motion.article>
  );
}

function Metrics({ data }) {
  const openSeats = data.events.reduce((sum, event) => sum + Math.max(event.quota - event.registered_count, 0), 0);
  const divisions = data.recruitments.reduce((sum, recruitment) => sum + (recruitment.divisions?.length || 0), 0);
  const metrics = [
    { label: "Event aktif", value: data.events.length, icon: CalendarDays },
    { label: "Recruitment", value: data.recruitments.length, icon: Users },
    { label: "Kursi event tersedia", value: openSeats, icon: Zap },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {metrics.map(({ label, value, detail, icon: Icon, color }) => (
        <motion.div key={label} whileHover={{ y: -3 }} className="surface rounded-[1.35rem] p-4" style={{ borderTopColor: color }}>
          <div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><Icon size={17} style={{ color }} /></div>
          <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
          <p className="mt-1 text-xs text-muted">{detail}</p>
        </motion.div>
      {metrics.map(({ label, value, icon: Icon }, index) => (
        <div key={label} className="surface rounded-2xl p-4">
          <div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><Icon size={16} className={index === 2 ? "text-[var(--accent)]" : "text-muted"} /></div>
          <p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p>
          {index === 1 && <p className="mt-1 text-xs text-muted">{divisions} divisi terbuka</p>}
        </div>
      ))}
    </div>
  );
}


export function PortalDashboard({ data, mode, errorMessage, loading = false }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [theme, setTheme] = useState("dark");
  const [, setClock] = useState(Date.now());

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("ruang-ukm-theme") || "dark";
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;
    const interval = window.setInterval(() => setClock(Date.now()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("ruang-ukm-theme", nextTheme);
  };

  const allItems = useMemo(() => [
    ...data.events.map((item) => ({ ...item, kind: "event" })),
    ...data.recruitments.map((item) => ({ ...item, kind: "recruitment" })),
  ], [data]);
  const visibleItems = useMemo(() => allItems.filter((item) => {
    const matchesFilter = filter === "all" || item.kind === filter;
    const searchText = `${item.title} ${item.description} ${item.ukm_name}`.toLowerCase();
    return matchesFilter && searchText.includes(query.toLowerCase());
  }), [allItems, filter, query]);

  const notify = (title) => toast.success(`Detail ${title} siap dibuka`, { description: "Autentikasi mahasiswa akan digunakan pada tahap berikutnya." });

  if (loading) return <PortalShell mode={mode}><PortalSkeleton /></PortalShell>;

  return (
    <PortalShell mode={mode}>
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent)]">Ruang aktivitas kampus</p>
          <button onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-xs text-muted transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]" aria-label="Ganti tema warna">
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />} {theme === "dark" ? "Mode terang" : "Mode gelap"}
          </button>
        </div>

        {errorMessage && <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--warning)_45%,var(--line))] bg-[color-mix(in_srgb,var(--warning)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--warning)]"><Clock3 size={17} className="mt-0.5 shrink-0" /><p>{errorMessage}</p></div>}

        <section className="grid items-end gap-8 pb-10 pt-8 lg:grid-cols-[1.2fr_.8fr] lg:pt-12">
          <div>
            <p className="text-sm text-muted">Halo, mahasiswa</p>
            <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-6xl">Temukan ruang untuk <span className="text-[var(--accent)]">tumbuh bersama.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted">Event, open recruitment, dan status pendaftaran dalam satu dashboard yang ringkas.</p>
            <div className="mt-7 flex flex-wrap gap-3 text-xs text-muted"><span className="inline-flex items-center gap-2"><Check size={15} className="text-[var(--accent)]" /> Data kuota terbuka</span><span className="inline-flex items-center gap-2"><Check size={15} className="text-[var(--accent)]" /> Seleksi bertahap</span></div>
          </div>
          <div className="surface rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Kapasitas event</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Ruang masih terbuka</h2></div><span className="rounded-xl bg-[var(--accent)] p-2.5 text-[var(--accent-ink)]"><Zap size={18} /></span></div>
            <p className="mt-2 text-sm text-muted">Pantau minat pendaftar tanpa membocorkan hasil seleksi.</p>
            <div className="mt-5"><QuotaChart events={data.events} /></div>
          </div>
        </section>

        <Metrics data={data} />
        <div className="mt-5"><RealtimePanel /></div>

        <section id="agenda" className="mt-12">
          <div className="flex flex-col gap-4 border-b border-[var(--line)] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div><p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Agenda pilihan</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Yang sedang dibuka</h2></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><span className="sr-only">Cari agenda</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari event atau UKM" className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted focus:border-[var(--accent)] sm:w-56" /></label>
              <label className="relative"><Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><span className="sr-only">Filter agenda</span><select value={filter} onChange={(event) => setFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-[var(--line)] bg-[var(--surface)] py-2.5 pl-9 pr-8 text-sm outline-none transition-colors focus:border-[var(--accent)] sm:w-44"><option value="all">Semua agenda</option><option value="event">Event</option><option value="recruitment">Recruitment</option></select></label>
            </div>
          </div>
          {visibleItems.length ? <div className="mt-6 grid gap-5 lg:grid-cols-2">{visibleItems.map((item) => item.kind === "event" ? <EventCard key={item.id} event={item} onAction={notify} /> : <RecruitmentCard key={item.id} recruitment={item} onAction={notify} />)}</div> : <div className="surface mt-6 rounded-2xl px-6 py-16 text-center"><p className="font-semibold">Agenda tidak ditemukan</p><p className="mt-2 text-sm text-muted">Coba kata kunci lain atau ubah filter.</p></div>}
        </section>

        <section className="mt-12 grid gap-5 lg:grid-cols-[1fr_.8fr]">
          <div className="surface rounded-2xl p-5 sm:p-6"><p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Alur mahasiswa</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Satu alur, status jelas</h2><div className="mt-6 grid gap-4 sm:grid-cols-3">{[["01", "Daftar", "Pilih event atau divisi yang sesuai."], ["02", "Ikuti seleksi", "Pantau berkas dan wawancara."], ["03", "Dapat kabar", "Pengumuman tampil setelah resmi." ]].map(([step, title, copy]) => <div key={step} className="rounded-2xl bg-[var(--surface-muted)] p-4"><span className="font-mono text-xs text-[var(--accent)]">{step}</span><h3 className="mt-5 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{copy}</p></div>)}</div></div>
          <div className="surface-raised rounded-2xl p-5 sm:p-6"><p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Catatan keamanan</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Privasi tetap terjaga</h2><p className="mt-4 text-sm leading-7 text-muted">Kuota pendaftar dapat dilihat publik. Status diterima atau ditolak hanya tampil setelah pengurus mengumumkan hasil.</p><div className="mt-6 flex items-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm"><span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Status sistem normal</div></div>
        </section>
        <p className="mt-10 text-xs text-muted">Data diperbarui dari {mode === "csr" ? "browser setelah halaman dimuat" : "server sebelum HTML dikirim"} · {formatDate(new Date())}</p>
      </div>
    </PortalShell>
  );
}
