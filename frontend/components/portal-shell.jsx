import Link from "next/link";
import { ArrowUpRight, CircleHelp, LayoutDashboard } from "lucide-react";

export function PortalShell({ children, mode }) {
  const pathname = usePathname();
  const isActive = (href) => pathname === href || (href !== "/ssr" && pathname.startsWith(href));
  const navClass = (href) => `inline-flex items-center gap-2 rounded-xl px-3 py-2 font-medium transition-colors ${isActive(href) ? "bg-[var(--forest)] text-[var(--accent-ink)] shadow-sm" : "text-muted hover:bg-[var(--surface-muted)] hover:text-[var(--forest)]"}`;
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/ssr" className="flex items-center gap-3" aria-label="Ruang UKM beranda">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
              <LayoutDashboard size={17} strokeWidth={2.4} />
            </span>
            <span className="text-sm font-semibold tracking-tight">Ruang UKM</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted md:flex" aria-label="Navigasi utama">
            <Link className="transition-colors hover:text-[var(--text)]" href="/ssr">Beranda</Link>
            <Link className="transition-colors hover:text-[var(--text)]" href="/csr">Mode CSR</Link>
            <a className="transition-colors hover:text-[var(--text)]" href="#agenda">Agenda</a>
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-[var(--line)] px-3 py-1.5 text-xs text-muted sm:inline-flex">
              {mode === "csr" ? "Browser fetch" : "Server rendered"}
            </span>
            <Link
              href="/csr"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98]"
            >
              Mulai jelajah <ArrowUpRight size={14} />
            </Link>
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
