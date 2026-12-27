export function ReportSummary({ report }) {
  if (!report) return <p className="mt-6 text-sm text-muted">Ringkasan laporan belum tersedia.</p>;
  const sections = [
    ["Event", report.events],
    ["Recruitment", report.recruitments],
    ["Registrasi", report.registrations],
    ["Lamaran", report.applications],
    ["Kuota", report.quotas],
  ];
  return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sections.map(([title, values]) => <article key={title} className="surface rounded-[1.25rem] p-5 shadow-sm"><p className="eyebrow text-[var(--accent-strong)]">{title}</p>{Object.entries(values || {}).map(([label, value]) => <div key={label} className="mt-3 flex items-center justify-between gap-3"><span className="text-sm text-muted">{label.replaceAll("_", " ")}</span><strong className="text-xl tabular-nums text-[var(--forest)]">{value}</strong></div>)}</article>)}</div>;
}
