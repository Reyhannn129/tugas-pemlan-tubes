"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Bell, CircleHelp, Compass, LayoutDashboard, LogIn, Radio, UserRound } from "lucide-react";

import { useSession } from "@/components/session-provider";

export function PortalShell({ children, mode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useSession();
  const isActive = (href) => pathname === href || (href !== "/ssr" && pathname.startsWith(href));
  const navClass = (href) => `inline-flex items-center gap-2 rounded-xl px-3 py-2 font-medium transition-colors ${isActive(href) ? "bg-[var(--forest)] text-[var(--accent-ink)] shadow-sm" : "text-muted hover:bg-[var(--surface-muted)] hover:text-[var(--forest)]"}`;
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-[var(--line)]/90 bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex min-h-[4.5rem] max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/ssr" className="group flex shrink-0 items-center gap-3" aria-label="Ruang UKM beranda">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-[1.1rem] bg-[var(--forest)] text-[var(--accent-ink)] shadow-sm transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
              <LayoutDashboard size={17} strokeWidth={2.4} />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-[var(--coral)]" />
            </span>
            <span><span className="block text-sm font-bold tracking-tight text-[var(--forest)]">Ruang UKM</span><span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-muted sm:block">Campus activity portal</span></span>
          </Link>
          <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1 text-sm shadow-sm md:flex" aria-label="Navigasi utama">
            <Link className={navClass("/ssr")} href="/ssr"><Compass size={15} /> Beranda</Link>
            <Link className={navClass("/csr")} href="/csr"><Radio size={15} /> Live</Link>
            {isAuthenticated && <><Link className={navClass("/applications")} href="/applications">Lamaran</Link><Link className={navClass("/notifications")} href="/notifications"><Bell size={15} /> Notifikasi</Link><Link className={navClass("/profile")} href="/profile"><UserRound size={15} /> Profil</Link></>}
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated && (user?.role === "admin" || user?.role === "ukm_admin") && <Link href="/manage" className="hidden rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent)] md:inline-flex">Kelola</Link>}
            {isAuthenticated ? <button type="button" onClick={() => { logout(); router.push("/login"); }} className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--coral)]">Keluar</button> : <Link href="/login" className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent)]"><LogIn size={14} /> Masuk</Link>}
            <Link href="/csr" className="hidden items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98] sm:inline-flex">Mulai jelajah <ArrowUpRight size={14} /></Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-8 text-xs text-muted sm:px-6 lg:px-8">
        <span>Portal aktivitas mahasiswa</span>
        <span className="inline-flex items-center gap-1.5"><CircleHelp size={13} /> Butuh bantuan? Hubungi pengurus UKM.</span>
      </footer>
    </div>
  );
}
