"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useSession } from "@/components/session-provider";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useSession();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await register(form.name, form.email, form.password);
      toast.success("Akun berhasil dibuat");
      router.push("/login");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return <main className="mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-8 px-5 py-10 lg:grid-cols-[.9fr_1.1fr] lg:px-8">
    <section className="organic-field relative hidden min-h-[34rem] overflow-hidden p-8 text-white lg:flex lg:flex-col lg:justify-between">
      <div><p className="eyebrow text-white/70">Ruang UKM</p><h2 className="mt-6 max-w-sm text-5xl font-semibold leading-[1.02] tracking-[-0.06em]">Mulai dari satu langkah kecil.</h2></div>
      <p className="max-w-xs text-sm leading-6 text-white/80">Buat akun mahasiswa dan ikuti agenda kampus yang paling sesuai dengan minatmu.</p>
    </section>
    <form onSubmit={submit} className="surface mx-auto w-full max-w-md rounded-[1.5rem] p-6 shadow-[var(--shadow-soft)] sm:p-9">
      <p className="eyebrow text-[var(--accent)]">Ruang UKM</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--forest)]">Buat akun mahasiswa</h1>
      <p className="mt-2 text-sm text-muted">Simpan agenda, daftar event, dan pantau proses recruitment.</p>
      <label className="mt-7 block text-sm font-medium">Nama<input required minLength="2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /></label>
      <label className="mt-4 block text-sm font-medium">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /></label>
      <label className="mt-4 block text-sm font-medium">Password<input required minLength="8" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /></label>
      {error && <p role="alert" className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--coral)_45%,var(--line))] bg-[color-mix(in_srgb,var(--coral)_10%,var(--surface))] px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      <button disabled={loading} className="mt-6 w-full rounded-xl bg-[var(--forest)] px-4 py-3 font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50">{loading ? "Memproses..." : "Daftar"}</button>
      <p className="mt-5 text-center text-sm text-muted">Sudah punya akun? <Link className="font-semibold text-[var(--accent-strong)]" href="/login">Masuk</Link></p>
    </form>
  </main>;
}
