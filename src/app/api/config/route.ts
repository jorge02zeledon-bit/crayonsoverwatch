import { NextResponse } from "next/server";
import { isStaff } from "@/lib/admin-auth";
import { getConfig, saveConfig } from "@/lib/store";
import type { CameraNode, ModelInfo, OverwatchConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json(await getConfig());
}

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const vec3 = (v: unknown, d: [number, number, number]): [number, number, number] =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n)) ? [v[0], v[1], v[2]] : d;

function cleanModel(m: unknown): ModelInfo | null {
  if (!m || typeof m !== "object") return null;
  const o = m as Record<string, unknown>;
  if (typeof o.url !== "string" || !/^https:\/\//.test(o.url)) return null;
  return {
    url: o.url,
    name: String(o.name || "school.glb").slice(0, 120),
    size: num(o.size, 0),
    uploadedAt: String(o.uploadedAt || new Date().toISOString()),
    scale: Math.min(1000, Math.max(0.001, num(o.scale, 1))),
    rotationY: num(o.rotationY, 0),
    offset: vec3(o.offset, [0, 0, 0]),
  };
}

function cleanCamera(c: unknown): CameraNode | null {
  if (!c || typeof c !== "object") return null;
  const o = c as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const zone = (o.zone && typeof o.zone === "object" ? o.zone : {}) as Record<string, unknown>;
  return {
    id: o.id.slice(0, 40),
    name: String(o.name || "Camera").slice(0, 60),
    position: vec3(o.position, [0, 2.5, 0]),
    lookAt: vec3(o.lookAt, [0, 0, 0]),
    fov: Math.min(170, Math.max(20, num(o.fov, 80))),
    color: /^#[0-9a-fA-F]{6}$/.test(String(o.color)) ? String(o.color) : "#2d7ff9",
    zone: { center: vec3(zone.center, [0, 0, 0]), radius: Math.min(100, Math.max(0.5, num(zone.radius, 4))) },
  };
}

export async function PUT(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Partial<OverwatchConfig> | null;
  if (!body) return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  const current = await getConfig();
  const next: OverwatchConfig = {
    schoolName: String(body.schoolName ?? current.schoolName).slice(0, 80),
    model: body.model === undefined ? current.model : cleanModel(body.model),
    cameras: body.cameras === undefined ? current.cameras : (body.cameras as unknown[]).map(cleanCamera).filter((c): c is CameraNode => Boolean(c)).slice(0, 64),
    updatedAt: "",
  };
  await saveConfig(next);
  return NextResponse.json(await getConfig());
}
