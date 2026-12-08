"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client-api";
import { shortId } from "@/lib/ids";
import { CRAYON_COLORS, emptyConfig, emptyRoster, type Kid, type OverwatchConfig, type Roster } from "@/lib/types";

const GRADES = ["Pre-K 3", "Pre-K 4", "Kindergarten", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

function newKid(i: number, name = "", grade = "", teacher = ""): Kid {
  return { id: shortId("kid-"), name, grade, teacher, badge: shortId(), color: CRAYON_COLORS[i % CRAYON_COLORS.length] };
}

export default function AdminDashboard() {
  const [config, setConfig] = useState<OverwatchConfig>(emptyConfig());
  const [roster, setRoster] = useState<Roster>(emptyRoster());
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [schoolName, setSchoolName] = useState("");

  useEffect(() => {
    Promise.all([api.config(), api.roster()])
      .then(([c, r]) => {
        setConfig(c);
        setSchoolName(c.schoolName);
        setRoster(r);
      })
      .catch((e) => setErr((e as Error).message))
      .finally(() => setLoaded(true));
  }, []);

  function edit(id: string, patch: Partial<Kid>) {
    setRoster((r) => ({ ...r, kids: r.kids.map((k) => (k.id === id ? { ...k, ...patch } : k)) }));
    setDirty(true);
  }

  function importPaste() {
    const rows = paste
      .split(/\r?\n/)
      .map((l) => l.split(/\t|,|;/).map((s) => s.trim()))
      .filter((r) => r[0]);
    if (!rows.length) return;
    setRoster((r) => ({ ...r, kids: [...r.kids, ...rows.map((row, i) => newKid(r.kids.length + i, row[0], row[1] || "", row[2] || ""))] }));
    setPaste("");
    setDirty(true);
  }

  async function saveAll() {
    setSaving(true);
    setErr(null);
    try {
      const r = await api.saveRoster(roster);
      setRoster(r);
      if (schoolName !== config.schoolName) setConfig(await api.saveConfig({ schoolName }));
      setDirty(false);
      setMsg("Saved.");
      setTimeout(() => setMsg(null), 2500);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-bold uppercase text-ink-soft">3D map</p>
          <p className="mt-1 font-display text-xl font-bold">{config.model ? "LiDAR scan loaded" : "Demo school"}</p>
          <p className="text-sm text-ink-soft">{config.model ? config.model.name : "Upload a scan to replace it."}</p>
          <Link href="/scan" className="btn btn-yellow btn-sm mt-3">📱 Scan page</Link>
        </div>
        <div className="card p-5">
          <p className="text-xs font-bold uppercase text-ink-soft">Cameras</p>
          <p className="mt-1 font-display text-xl font-bold">{config.cameras.length} placed</p>
          <p className="text-sm text-ink-soft">Place them from the 3D school, open them from the cameras page.</p>
          <div className="mt-3 flex gap-2">
            <Link href="/overwatch" className="btn btn-primary btn-sm">🎮 3D school</Link>
            <Link href="/camera" className="btn btn-ghost btn-sm">📷 Nodes</Link>
          </div>
        </div>
        <div className="card p-5">
          <p className="text-xs font-bold uppercase text-ink-soft">Kids</p>
          <p className="mt-1 font-display text-xl font-bold">{roster.kids.length} in roster</p>
          <p className="text-sm text-ink-soft">Each one gets a badge QR to print.</p>
          <Link href="/badges" className="btn btn-green btn-sm mt-3">🖨️ Badges</Link>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-display text-2xl font-bold">School</h2>
        <label className="mt-3 block max-w-md text-sm font-bold">
          School name
          <input className="input mt-1" value={schoolName} onChange={(e) => { setSchoolName(e.target.value); setDirty(true); }} />
        </label>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">Roster</h2>
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => { setRoster((r) => ({ ...r, kids: [...r.kids, newKid(r.kids.length)] })); setDirty(true); }}>➕ Add kid</button>
            <button className="btn btn-primary btn-sm" onClick={saveAll} disabled={!dirty || saving}>{saving ? "Saving…" : "💾 Save"}</button>
          </div>
        </div>
        {!loaded && <p className="mt-3 text-sm text-ink-soft">Loading…</p>}
        {err && <p className="mt-3 rounded-xl bg-crayon-red/10 p-3 text-sm text-crayon-red">{err}</p>}
        {msg && <p className="mt-3 rounded-xl bg-crayon-green/10 p-3 text-sm text-crayon-green">{msg}</p>}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-ink-soft">
                <th className="p-2">Color</th>
                <th className="p-2">Name</th>
                <th className="p-2">Grade</th>
                <th className="p-2">Teacher</th>
                <th className="p-2">Badge</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {roster.kids.map((k) => (
                <tr key={k.id} className="border-t-2 border-line">
                  <td className="p-2">
                    <input type="color" value={k.color} onChange={(e) => edit(k.id, { color: e.target.value })} className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent" aria-label="Color" />
                  </td>
                  <td className="p-2"><input className="input !py-1.5" value={k.name} onChange={(e) => edit(k.id, { name: e.target.value })} placeholder="Full name" /></td>
                  <td className="p-2">
                    <input className="input !py-1.5" list="grades" value={k.grade} onChange={(e) => edit(k.id, { grade: e.target.value })} placeholder="Grade" />
                  </td>
                  <td className="p-2"><input className="input !py-1.5" value={k.teacher} onChange={(e) => edit(k.id, { teacher: e.target.value })} placeholder="Teacher" /></td>
                  <td className="p-2"><input className="input !py-1.5 font-mono uppercase" value={k.badge} onChange={(e) => edit(k.id, { badge: e.target.value.toUpperCase() })} /></td>
                  <td className="p-2 text-right">
                    <button className="text-crayon-red" title="Remove" onClick={() => { setRoster((r) => ({ ...r, kids: r.kids.filter((x) => x.id !== k.id) })); setDirty(true); }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <datalist id="grades">{GRADES.map((g) => <option key={g} value={g} />)}</datalist>
        </div>
        <details className="mt-4 rounded-xl bg-paper-2 p-4 text-sm">
          <summary className="cursor-pointer font-bold">Paste a list from a spreadsheet</summary>
          <p className="mt-2 text-ink-soft">One kid per line: <code>Name, Grade, Teacher</code>. Tabs, commas and semicolons all work.</p>
          <textarea className="input mt-2 h-32 font-mono text-xs" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Ana Lopez, 2nd, Mrs. Diaz\nSam Rivera, Kindergarten, Ms. Kim"} />
          <button className="btn btn-ink btn-sm mt-2" onClick={importPaste} disabled={!paste.trim()}>Add these kids</button>
        </details>
      </div>
    </div>
  );
}
