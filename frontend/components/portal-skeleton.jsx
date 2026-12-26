export function PortalSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] animate-pulse px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-4 w-32 rounded-full bg-[var(--surface-muted)]" />
      <div className="mt-5 h-12 max-w-xl rounded-2xl bg-[var(--surface-muted)]" />
      <div className="mt-3 h-5 max-w-md rounded-full bg-[var(--surface-muted)]" />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {["a", "b", "c"].map((item) => <div key={item} className="h-28 rounded-2xl bg-[var(--surface-muted)]" />)}
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {["a", "b"].map((item) => <div key={item} className="h-72 rounded-2xl bg-[var(--surface-muted)]" />)}
      </div>
    </div>
  );
}
