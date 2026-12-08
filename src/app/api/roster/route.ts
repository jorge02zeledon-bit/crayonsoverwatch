import { NextResponse } from "next/server";
import { isStaff } from "@/lib/admin-auth";
import { getRoster, saveRoster } from "@/lib/store";
import { CRAYON_COLORS, type Kid, type Roster } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json(await getRoster());
}

function cleanKid(k: unknown, i: number): Kid | null {
  if (!k || typeof k !== "object") return null;
  const o = k as Record<string, unknown>;
  const name = String(o.name || "").trim().slice(0, 80);
  if (!name) return null;
  const badge = String(o.badge || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  return {
    id: String(o.id || `kid-${i}`).slice(0, 40),
    name,
    grade: String(o.grade || "").slice(0, 30),
    teacher: String(o.teacher || "").slice(0, 60),
    badge,
    color: /^#[0-9a-fA-F]{6}$/.test(String(o.color)) ? String(o.color) : CRAYON_COLORS[i % CRAYON_COLORS.length],
  };
}

export async function PUT(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Partial<Roster> | null;
  if (!body || !Array.isArray(body.kids)) return NextResponse.json({ error: "Expected { kids: [] }" }, { status: 400 });
  const kids = body.kids.map(cleanKid).filter((k): k is Kid => Boolean(k)).slice(0, 2000);
  const seen = new Set<string>();
  for (const k of kids) {
    if (!k.badge || seen.has(k.badge)) return NextResponse.json({ error: `Badge code missing or duplicated for ${k.name}.` }, { status: 400 });
    seen.add(k.badge);
  }
  await saveRoster({ kids, updatedAt: "" });
  return NextResponse.json(await getRoster());
}
