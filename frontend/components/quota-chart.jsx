"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function QuotaChart({ events }) {
  const chartData = events.map((event) => ({
    name: event.title.length > 16 ? `${event.title.slice(0, 16)}…` : event.title,
    terisi: event.registered_count,
    tersedia: Math.max(event.quota - event.registered_count, 0),
  }));

  return (
    <div className="h-56 w-full" aria-label="Grafik kuota event">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barGap={6} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <Tooltip
            cursor={{ fill: "color-mix(in srgb, var(--accent) 8%, transparent)" }}
            contentStyle={{ background: "var(--surface-raised)", border: "1px solid var(--line)", borderRadius: 14, color: "var(--text)" }}
            labelStyle={{ color: "var(--text)" }}
          />
          <Bar dataKey="terisi" name="Terdaftar" fill="var(--accent)" radius={[5, 5, 0, 0]} />
          <Bar dataKey="tersedia" name="Tersedia" fill="var(--surface-muted)" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
