"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/session-provider";
import { apiRequest } from "@/lib/api";
import { addMember, deleteUser, listMembers, removeMember, updateEvent, updateRecruitment, updateUser } from "@/lib/management";
import { resolveManagementSelection } from "@/lib/management-selection";

function Input({ ...props }) { return <input {...props} className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)]" />; }
function Field({ label, children }) { return <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted">{label}{children}</label>; }
function Button({ children, ...props }) { return <button {...props} className="rounded-xl bg-[var(--forest)] px-3.5 py-2.5 text-xs font-semibold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50">{children}</button>; }

export function ManagementOperations({ events, recruitments, ukm, initialEventId = "", initialRecruitmentId = "" }) {
  const { user } = useSession();
  const eventSelection = resolveManagementSelection(initialEventId, events, "Event");
  const recruitmentSelection = resolveManagementSelection(initialRecruitmentId, recruitments, "Recruitment");
  const [eventId, setEventId] = useState(eventSelection.id);
  const [recruitmentId, setRecruitmentId] = useState(recruitmentSelection.id);
  const [eventForm, setEventForm] = useState({});
  const [recruitmentForm, setRecruitmentForm] = useState({});
  const [ukmId, setUkmId] = useState(ukm[0]?.id || "");
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("student");

  useEffect(() => {
    if (!eventSelection.error && initialEventId) setEventId(initialEventId);
  }, [initialEventId, eventSelection.error]);
  useEffect(() => {
    if (!recruitmentSelection.error && initialRecruitmentId) setRecruitmentId(initialRecruitmentId);
  }, [initialRecruitmentId, recruitmentSelection.error]);

  const selectedEvent = events.find((item) => item.id === eventId);
  const selectedRecruitment = recruitments.find((item) => item.id === recruitmentId);

  useEffect(() => {
    if (selectedEvent) setEventForm({ ...selectedEvent, starts_at: selectedEvent.starts_at?.slice(0, 16), deadline: selectedEvent.deadline?.slice(0, 16) });
  }, [eventId, selectedEvent]);
  useEffect(() => {
    if (selectedRecruitment) setRecruitmentForm({ ...selectedRecruitment, deadline: selectedRecruitment.deadline?.slice(0, 16) });
  }, [recruitmentId, selectedRecruitment]);
  useEffect(() => {
    if (!ukmId) return;
    listMembers(ukmId).then(setMembers).catch((error) => toast.error(error.message));
  }, [ukmId]);

  const submitEvent = async (event) => {
    event.preventDefault();
    try { await updateEvent(eventId, { ...eventForm, quota: Number(eventForm.quota), starts_at: new Date(eventForm.starts_at).toISOString(), deadline: new Date(eventForm.deadline).toISOString() }); toast.success("Event diperbarui"); } catch (error) { toast.error(error.message); }
  };
  const submitRecruitment = async (event) => {
    event.preventDefault();
    try { await updateRecruitment(recruitmentId, { ukm_id: recruitmentForm.ukm_id, title: recruitmentForm.title, description: recruitmentForm.description, deadline: new Date(recruitmentForm.deadline).toISOString() }); toast.success("Recruitment diperbarui"); } catch (error) { toast.error(error.message); }
  };
  const add = async (event) => {
    event.preventDefault();
    try { await addMember(ukmId, memberId); setMemberId(""); setMembers(await listMembers(ukmId)); toast.success("Anggota ditambahkan"); } catch (error) { toast.error(error.message); }
  };
  const saveUser = async (event) => {
    event.preventDefault();
    try { await updateUser(userId, { role }); setUserId(""); toast.success("Role user diperbarui"); } catch (error) { toast.error(error.message); }
  };

  return <div className="mt-6 space-y-6">
    <section className="rounded-xl border border-[var(--line)] p-4"><h2 className="font-semibold">Edit event</h2>{eventSelection.error ? <p role="alert" className="mt-3 rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-300">{eventSelection.error}</p> : <><select value={eventId} onChange={(event) => setEventId(event.target.value)} className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{events.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>{selectedEvent && <form onSubmit={submitEvent} className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Judul"><Input required value={eventForm.title || ""} onChange={(event) => setEventForm({ ...eventForm, title: event.target.value })} /></Field><Field label="Kuota"><Input required type="number" min="0" value={eventForm.quota || 0} onChange={(event) => setEventForm({ ...eventForm, quota: event.target.value })} /></Field><Field label="Mulai"><Input required type="datetime-local" value={eventForm.starts_at || ""} onChange={(event) => setEventForm({ ...eventForm, starts_at: event.target.value })} /></Field><Field label="Deadline"><Input required type="datetime-local" value={eventForm.deadline || ""} onChange={(event) => setEventForm({ ...eventForm, deadline: event.target.value })} /></Field><Button>Simpan event</Button></form>}</>}</section>
    <section className="rounded-xl border border-[var(--line)] p-4"><h2 className="font-semibold">Edit recruitment</h2>{recruitmentSelection.error ? <p role="alert" className="mt-3 rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-300">{recruitmentSelection.error}</p> : <><select value={recruitmentId} onChange={(event) => setRecruitmentId(event.target.value)} className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{recruitments.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>{selectedRecruitment && <form onSubmit={submitRecruitment} className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Judul"><Input required value={recruitmentForm.title || ""} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, title: event.target.value })} /></Field><Field label="Deadline"><Input required type="datetime-local" value={recruitmentForm.deadline || ""} onChange={(event) => setRecruitmentForm({ ...recruitmentForm, deadline: event.target.value })} /></Field><Button>Simpan recruitment</Button></form>}</>}</section>
    <section className="rounded-xl border border-[var(--line)] p-4"><h2 className="font-semibold">Anggota UKM</h2><select value={ukmId} onChange={(event) => setUkmId(event.target.value)} className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{ukm.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><form onSubmit={add} className="mt-3 flex gap-2"><Input required value={memberId} onChange={(event) => setMemberId(event.target.value)} placeholder="UUID user" /><Button>Tambah anggota</Button></form><div className="mt-3 space-y-2">{members.map((member) => <div key={member.id} className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2 text-sm"><span>{member.name} · {member.email}</span><button type="button" onClick={async () => { try { await removeMember(ukmId, member.id); setMembers(await listMembers(ukmId)); toast.success("Anggota dihapus"); } catch (error) { toast.error(error.message); } }} className="text-xs text-red-300">Hapus</button></div>)}</div></section>
    {user?.role === "admin" && <section className="rounded-xl border border-[var(--line)] p-4"><h2 className="font-semibold">Role user</h2><form onSubmit={saveUser} className="mt-3 flex flex-wrap gap-2"><Input required value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="UUID user" /><select value={role} onChange={(event) => setRole(event.target.value)} className="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-sm"><option value="student">Student</option><option value="ukm_admin">UKM admin</option><option value="admin">Admin</option></select><Button>Simpan role</Button><button type="button" onClick={async () => { try { await deleteUser(userId); setUserId(""); toast.success("User dinonaktifkan"); } catch (error) { toast.error(error.message); } }} className="rounded-lg border border-red-400/40 px-3 py-2 text-xs text-red-300">Nonaktifkan</button></form></section>}
  </div>;
}
