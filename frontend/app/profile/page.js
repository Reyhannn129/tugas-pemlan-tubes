"use client";

import { useEffect, useState } from "react";

import { PortalShell } from "@/components/portal-shell";
import { useSession } from "@/components/session-provider";
import { changePassword, getProfile, updateProfile } from "@/lib/student";

export default function ProfilePage() {
  const { isAuthenticated } = useSession();
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (isAuthenticated) getProfile().then((value) => { setProfile(value); setName(value.name); }).catch((reason) => setError(reason.message)); }, [isAuthenticated]);
  const saveProfile = async (event) => { event.preventDefault(); try { const value = await updateProfile({ name }); setProfile(value); setMessage("Profil diperbarui."); } catch (reason) { setError(reason.message); } };
  const savePassword = async (event) => { event.preventDefault(); try { await changePassword(passwords); setPasswords({ current_password: "", new_password: "" }); setMessage("Password diperbarui."); } catch (reason) { setError(reason.message); } };
  return <PortalShell mode="csr"><main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14"><p className="eyebrow text-[var(--accent-strong)]">Akun</p><h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-[var(--forest)]">Profil</h1>{!isAuthenticated && <p className="mt-8 text-sm text-muted">Masuk untuk mengelola profil.</p>}{profile && <div className="mt-8 space-y-5"><form onSubmit={saveProfile} className="surface rounded-[1.5rem] p-6 shadow-sm"><h2 className="font-semibold text-[var(--forest)]">Data profil</h2><p className="mt-2 text-sm text-muted">{profile.email}</p><label className="mt-5 block text-sm font-semibold">Nama<input required minLength="2" value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /></label><button className="mt-5 rounded-xl bg-[var(--forest)] px-4 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">Simpan profil</button></form><form onSubmit={savePassword} className="surface rounded-[1.5rem] p-6 shadow-sm"><h2 className="font-semibold text-[var(--forest)]">Ganti password</h2><input required type="password" placeholder="Password saat ini" value={passwords.current_password} onChange={(event) => setPasswords({ ...passwords, current_password: event.target.value })} className="mt-5 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /><input required minLength="8" type="password" placeholder="Password baru" value={passwords.new_password} onChange={(event) => setPasswords({ ...passwords, new_password: event.target.value })} className="mt-3 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-3 outline-none focus:border-[var(--accent)]" /><button className="mt-5 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-semibold transition-colors hover:border-[var(--accent)]">Ganti password</button></form></div>}{message && <p className="mt-5 text-sm text-[var(--accent-strong)]">{message}</p>}{error && <p role="alert" className="mt-5 text-sm text-[var(--danger)]">{error}</p>}</main></PortalShell>;
}
