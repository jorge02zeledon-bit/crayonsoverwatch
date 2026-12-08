"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { api } from "@/lib/client-api";
import { BADGE_PREFIX, type Kid } from "@/lib/types";

export default function BadgeSheet({ school }: { school: string }) {
  const [kids, setKids] = useState<Kid[] | null>(null);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [grade, setGrade] = useState("");

  useEffect(() => {
    api
      .roster()
      .then(async (r) => {
        setKids(r.kids);
        const out: Record<string, string> = {};
        for (const k of r.kids) out[k.id] = await QRCode.toDataURL(`${BADGE_PREFIX}${k.badge}`, { margin: 0, width: 300, errorCorrectionLevel: "H", color: { dark: "#1f1b16", light: "#ffffff" } });
        setQrs(out);
      })
      .catch((e) => setErr((e as Error).message));
  }, []);

  const grades = [...new Set((kids ?? []).map((k) => k.grade).filter(Boolean))].sort();
  const shown = (kids ?? []).filter((k) => !grade || k.grade === grade);

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <select className="input max-w-xs" value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">All grades</option>
          {grades.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={() => window.print()} disabled={!shown.length}>🖨️ Print {shown.length} badges</button>
        <Link href="/admin" className="btn btn-ghost">Edit roster</Link>
      </div>
      {err && <p className="rounded-xl bg-crayon-red/10 p-3 text-sm text-crayon-red">{err}</p>}
      {kids && kids.length === 0 && <p className="text-ink-soft">No kids in the roster yet. Add them in the dashboard first.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-3 print:gap-3">
        {shown.map((k) => (
          <div key={k.id} className="flex flex-col items-center rounded-2xl border-4 bg-white p-3 text-center print:break-inside-avoid" style={{ borderColor: k.color }}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-soft">{school}</p>
            {qrs[k.id] ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL
              <img src={qrs[k.id]} alt="" className="mt-2 aspect-square w-full max-w-[150px]" />
            ) : (
              <div className="mt-2 aspect-square w-full max-w-[150px] animate-pulse rounded bg-paper-2" />
            )}
            <p className="mt-2 font-display text-lg font-bold leading-tight">{k.name}</p>
            <p className="text-xs text-ink-soft">{k.grade}{k.teacher ? ` · ${k.teacher}` : ""}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-soft">{k.badge}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
