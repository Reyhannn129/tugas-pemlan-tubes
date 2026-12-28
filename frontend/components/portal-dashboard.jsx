"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CalendarHeart,
  Check,
  ChevronRight,
  Clock3,
  Filter,
  Flame,
  Moon,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { QuotaChart } from "@/components/quota-chart";
import { RealtimePanel } from "@/components/realtime-panel";
import { EventAction, RecruitmentAction } from "@/components/student-actions";
import { formatDate, formatDateTime, getCountdown, getQuotaPercent } from "@/lib/format";

const accentThemes = [
  { name: "petrol", color: "var(--accent)", tint: "color-mix(in srgb, var(--accent) 14%, var(--surface))" },
  { name: "mint", color: "var(--sky)", tint: "color-mix(in srgb, var(--sky) 25%, var(--surface))" },
  { name: "coral", color: "var(--coral)", tint: "color-mix(in srgb, var(--coral) 14%, var(--surface))" },
  { name: "mauve", color: "var(--mauve)", tint: "color-mix(in srgb, var(--mauve) 14%, var(--surface))" },
];

function QuotaBar({ used, quota, color = "var(--accent)" }) {
  const percent = getQuotaPercent(used, quota);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-muted">Kuota terisi</span>
        <span className="font-semibold text-[var(--text)]">{used}/{quota}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]" role="progressbar" aria-valuenow={used} aria-valuemin="0" aria-valuemax={quota}>
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${percent}%`, backgroundColor: color }} />
      </div>
      <p className="mt-2 text-xs text-muted">{quota - used} kursi masih tersedia</p>
    </div>
  );
}

function FavoriteButton({ active, onClick, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl p-2.5 transition-all hover:-translate-y-0.5 ${active ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--surface-muted)] text-muted hover:text-[var(--text)]"}`}
      aria-label={`${active ? "Hapus" : "Simpan"} ${title} dari favorit`}
      title={`${active ? "Hapus dari" : "Simpan ke"} favorit`}
    >
      {active ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
    </button>
  );
}

function EventCard({ event, favorite, onFavorite, tone }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="group agenda-card surface rounded-[1.35rem] p-5"
      style={{ "--card-accent": tone.color, "--card-tint": tone.tint }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: tone.color, backgroundColor: tone.tint }}>
            <Sparkles size={11} /> {event.category}
          </span>
          <Link href={`/events/${event.id}`} className="mt-4 block text-xl font-semibold tracking-tight hover:text-[var(--card-accent)]">{event.title}</Link>
          <p className="mt-2 text-sm leading-6 text-muted">{event.description}</p>
        </div>
        <FavoriteButton active={favorite} onClick={onFavorite} title={event.title} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 border-y border-[var(--line)] py-4 text-sm">
        <div><p className="text-xs text-muted">Mulai</p><p className="mt-1 font-medium">{formatDateTime(event.starts_at)}</p></div>
        <div><p className="text-xs text-muted">Pendaftaran</p><p className="mt-1 font-medium">{getCountdown(event.deadline)}</p></div>
      </div>
      <div className="mt-5"><QuotaBar used={event.registered_count} quota={event.quota} color={tone.color} /></div>
      <EventAction event={event} />
    </motion.article>
  );
}

function RecruitmentCard({ recruitment, favorite, onFavorite, tone }) {
  const totalQuota = recruitment.divisions?.reduce((sum, division) => sum + division.quota, 0) || 0;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="group agenda-card surface rounded-[1.35rem] p-5"
      style={{ "--card-accent": tone.color, "--card-tint": tone.tint }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: tone.color, backgroundColor: tone.tint }}>
            <Users size={11} /> Open recruitment
          </span>
          <Link href={`/recruitments/${recruitment.id}`} className="mt-4 block text-xl font-semibold tracking-tight hover:text-[var(--card-accent)]">{recruitment.title}</Link>
          <p className="mt-2 text-sm leading-6 text-muted">{recruitment.description}</p>
        </div>
        <FavoriteButton active={favorite} onClick={onFavorite} title={recruitment.title} />
      </div>
      <div className="mt-6 flex items-center justify-between border-y border-[var(--line)] py-4 text-sm">
        <div><p className="text-xs text-muted">UKM</p><p className="mt-1 font-medium">{recruitment.ukm_name}</p></div>
        <div className="text-right"><p className="text-xs text-muted">Deadline</p><p className="mt-1 font-medium">{getCountdown(recruitment.deadline)}</p></div>
      </div>
      <div className="mt-5">
        <p className="mb-3 text-xs text-muted">Divisi yang dibuka</p>
        <div className="flex flex-wrap gap-2">
          {recruitment.divisions?.map((division) => <span key={division.name} className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs text-muted">{division.name} <strong style={{ color: tone.color }}>{division.quota}</strong></span>)}
        </div>
        <p className="mt-3 text-xs text-muted">Total kuota {totalQuota} orang. Status seleksi dipantau dari akunmu.</p>
      </div>
      <RecruitmentAction recruitment={recruitment} />
    </motion.article>
  );
}

function Metrics({ data }) {
  const openSeats = data.events.reduce((sum, event) => sum + Math.max(event.quota - event.registered_count, 0), 0);
  const totalParticipants = data.events.reduce((sum, event) => sum + event.registered_count, 0);
  const divisions = data.recruitments.reduce((sum, recruitment) => sum + (recruitment.divisions?.length || 0), 0);
  const metrics = [
    { label: "Event aktif", value: data.events.length, detail: "agenda berjalan", icon: CalendarDays, color: "var(--accent)" },
    { label: "Peserta terdaftar", value: totalParticipants, detail: "di semua event", icon: TrendingUp, color: "var(--coral)" },
    { label: "Kursi tersedia", value: openSeats, detail: `${divisions} divisi terbuka`, icon: Zap, color: "var(--mauve)" },
  ];
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {metrics.map(({ label, value, detail, icon: Icon, color }) => (
        <motion.div key={label} whileHover={{ y: -3 }} className="surface rounded-[1.35rem] p-5 sm:p-6" style={{ borderTopColor: color }}>
          <div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><Icon size={17} style={{ color }} /></div>
          <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
          <p className="mt-1 text-xs text-muted">{detail}</p>
        </motion.div>
      ))}
    </div>
  );
}


function ActivityPanel() {
  const activities = [
    { title: "Campus Design Sprint", detail: "76 peserta sudah terdaftar", color: "var(--accent)", icon: TrendingUp },
    { title: "Night Run for Campus", detail: "Deadline pendaftaran 9 hari lagi", color: "var(--coral)", icon: Flame },
    { title: "Open Recruitment 2027", detail: "2 divisi masih menerima pendaftar", color: "var(--sky)", icon: Users },
  ];
  return (
    <aside className="surface rounded-[1.35rem] p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Update terbaru</p><h2 className="mt-2 text-xl font-semibold tracking-tight">Aktivitas kampus</h2></div>
        <span className="rounded-xl bg-[var(--surface-muted)] p-2.5 text-[var(--accent)]"><CalendarHeart size={18} /></span>
      </div>
      <div className="mt-5 space-y-4">
        {activities.map(({ title, detail, color, icon: Icon }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="mt-0.5 rounded-lg p-2" style={{ color, backgroundColor: `color-mix(in srgb, ${color} 14%, var(--surface))` }}><Icon size={15} /></span>
            <div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-muted">{detail}</p></div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => toast("Semua aktivitas sudah terbaca")} className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:gap-2">
        Lihat semua aktivitas <ChevronRight size={14} />
      </button>
    </aside>
  );
}

export function PortalDashboard({ data, mode, errorMessage, loading = false }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [theme, setTheme] = useState("light");
  const [favorites, setFavorites] = useState([]);
  const [, setClock] = useState(Date.now());

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("ruang-ukm-theme-v2") || "light";
    const savedFavorites = JSON.parse(window.localStorage.getItem("ruang-ukm-favorites") || "[]");
    setTheme(savedTheme);
    setFavorites(savedFavorites);
    document.documentElement.dataset.theme = savedTheme;
    const interval = window.setInterval(() => setClock(Date.now()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("ruang-ukm-theme-v2", nextTheme);
  };

  const allItems = useMemo(() => [
    ...data.events.map((item, index) => ({ ...item, kind: "event", tone: accentThemes[index % accentThemes.length] })),
    ...data.recruitments.map((item, index) => ({ ...item, kind: "recruitment", tone: accentThemes[(index + 1) % accentThemes.length] })),
  ], [data]);
  const visibleItems = useMemo(() => allItems.filter((item) => {
    const matchesFilter = filter === "all" || filter === "favorites" ? true : item.kind === filter;
    const matchesFavorite = filter !== "favorites" || favorites.includes(item.id);
    const searchText = `${item.title} ${item.description} ${item.ukm_name}`.toLowerCase();
    return matchesFilter && matchesFavorite && searchText.includes(query.toLowerCase());
  }), [allItems, favorites, filter, query]);
  const featuredItem = allItems[0];

  const toggleFavorite = (id, title) => {
    const next = favorites.includes(id) ? favorites.filter((favorite) => favorite !== id) : [...favorites, id];
    setFavorites(next);
    window.localStorage.setItem("ruang-ukm-favorites", JSON.stringify(next));
    toast(next.includes(id) ? `${title} disimpan ke favorit` : `${title} dihapus dari favorit`);
  };
  const notify = (title) => toast.success(`Detail ${title} siap dibuka`, { description: "Autentikasi mahasiswa akan digunakan pada tahap berikutnya." });

  if (loading) return <PortalShell mode={mode}><PortalSkeleton /></PortalShell>;

  return (
    <PortalShell mode={mode}>
      <div className="mx-auto max-w-[1400px] px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow text-[var(--accent)]">Ruang aktivitas kampus</p>
          <button type="button" onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-xs text-muted transition-all hover:border-[var(--accent)] hover:text-[var(--text)]" aria-label="Ganti tema warna">
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />} {theme === "dark" ? "Mode terang" : "Mode gelap"}
          </button>
        </div>
        {errorMessage && <div className="mt-5 flex items-start gap-3 rounded-xl border border-[color-mix(in_srgb,var(--warning)_45%,var(--line))] bg-[color-mix(in_srgb,var(--warning)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--warning)]"><Clock3 size={17} className="mt-0.5 shrink-0" /><p>{errorMessage}</p></div>}
        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] px-6 py-8 shadow-[var(--shadow-soft)] sm:px-10 sm:py-12 lg:grid lg:grid-cols-[1.05fr_.95fr] lg:gap-12 lg:px-14 lg:py-14">
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-35" />
          <div className="relative z-10 flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_55%,transparent)] px-3 py-1.5 text-xs text-muted"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> {data.events.length + data.recruitments.length} agenda tersedia</div>
            <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.06em] sm:text-6xl lg:text-7xl">Temukan tempat untuk <span className="text-[var(--accent)]">bertumbuh.</span></h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-muted">Event kampus dan kesempatan UKM yang relevan untuk langkahmu berikutnya.</p>
            <div className="mt-7 flex flex-wrap gap-3"><a href="#agenda" className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]">Jelajahi agenda <ArrowUpRight size={16} /></a><button type="button" onClick={() => setFilter("favorites")} className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-4 py-3 text-sm font-semibold transition-colors hover:border-[var(--accent)]"><Bookmark size={16} /> Favorit {favorites.length ? `(${favorites.length})` : ""}</button></div>
          </div>
          <div className="relative z-10 mt-10 lg:mt-0"><div className="absolute -right-14 -top-16 h-48 w-48 rounded-full bg-[var(--accent)] opacity-10 blur-3xl" /><div className="surface-raised surface-glow relative overflow-hidden rounded-[1.5rem] p-5 sm:p-6"><div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5"><div><p className="eyebrow">Pilihan berikutnya</p><p className="mt-2 text-xl font-semibold tracking-tight">{featuredItem?.title || "Mulai dari agenda"}</p></div><span className="rounded-xl bg-[var(--accent)] p-2.5 text-[var(--accent-ink)]"><Sparkles size={17} /></span></div><p className="mt-5 text-sm leading-6 text-muted">{featuredItem?.description || "Temukan event dan recruitment yang sesuai dengan minatmu."}</p>{featuredItem && <div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[var(--surface-muted)] p-4"><p className="text-xs text-muted">{featuredItem.kind === "event" ? "Pendaftaran" : "Deadline"}</p><p className="mt-2 text-lg font-semibold">{getCountdown(featuredItem.deadline)}</p></div><div className="rounded-xl bg-[color-mix(in_srgb,var(--accent)_12%,var(--surface-muted))] p-4"><p className="text-xs text-muted">{featuredItem.kind === "event" ? "Kuota tersisa" : "UKM"}</p><p className="mt-2 text-lg font-semibold">{featuredItem.kind === "event" ? Math.max(featuredItem.quota - featuredItem.registered_count, 0) : featuredItem.ukm_name}</p></div></div>}{featuredItem && <Link href={featuredItem.kind === "event" ? `/events/${featuredItem.id}` : `/recruitments/${featuredItem.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] hover:gap-3">Lihat detail <ArrowUpRight size={15} /></Link>}</div></div>
        </section>
        <div className="mt-5"><Metrics data={data} /></div>
        <div className="mt-5"><RealtimePanel /></div>

        <section id="agenda" className="mt-12">
          <div className="flex flex-col gap-4 border-b border-[var(--line)] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Agenda pilihan</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Cari kegiatan yang cocok</h2></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><span className="sr-only">Cari agenda</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari event atau UKM" className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] py-2.5 pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-muted focus:border-[var(--accent)] sm:w-56" />{query && <button type="button" onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-[var(--text)]" aria-label="Hapus pencarian"><X size={15} /></button>}</label>
              <label className="relative"><Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><span className="sr-only">Filter agenda</span><select value={filter} onChange={(event) => setFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-[var(--line)] bg-[var(--surface)] py-2.5 pl-9 pr-8 text-sm outline-none transition-colors focus:border-[var(--accent)] sm:w-44"><option value="all">Semua agenda</option><option value="event">Event</option><option value="recruitment">Recruitment</option><option value="favorites">Favorit tersimpan</option></select></label>
            </div>
          </div>
          {visibleItems.length ? <div className="mt-6 grid gap-5 lg:grid-cols-2">{visibleItems.map((item) => item.kind === "event" ? <EventCard key={item.id} event={item} favorite={favorites.includes(item.id)} onFavorite={() => toggleFavorite(item.id, item.title)} onAction={notify} tone={item.tone} /> : <RecruitmentCard key={item.id} recruitment={item} favorite={favorites.includes(item.id)} onFavorite={() => toggleFavorite(item.id, item.title)} onAction={notify} tone={item.tone} />)}</div> : <div className="surface mt-6 rounded-2xl px-6 py-16 text-center"><Bookmark size={22} className="mx-auto text-muted" /><p className="mt-4 font-semibold">Belum ada agenda tersimpan</p><p className="mt-2 text-sm text-muted">Klik ikon bookmark pada agenda untuk menyimpannya di sini.</p></div>}
        </section>

        <section className="mt-12 grid gap-5 lg:grid-cols-[1fr_.75fr]">
          <div className="surface rounded-[1.35rem] p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Alur mahasiswa</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Satu alur, status jelas</h2><div className="mt-6 grid gap-4 sm:grid-cols-3">{[["01", "Daftar", "Pilih event atau divisi yang sesuai.", "var(--accent)"], ["02", "Ikuti seleksi", "Pantau berkas dan wawancara.", "var(--sky)"], ["03", "Dapat kabar", "Pengumuman tampil setelah resmi.", "var(--coral)"]].map(([step, title, copy, color]) => <div key={step} className="rounded-2xl p-4" style={{ backgroundColor: `color-mix(in srgb, ${color} 10%, var(--surface-muted))` }}><span className="font-mono text-xs font-bold" style={{ color }}>{step}</span><h3 className="mt-5 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{copy}</p></div>)}</div></div>
          <ActivityPanel />
        </section>
        <p className="mt-10 text-xs text-muted">Data diperbarui dari {mode === "csr" ? "browser setelah halaman dimuat" : "server sebelum HTML dikirim"} · {formatDate(new Date())}</p>
      </div>
    </PortalShell>
  );
}
