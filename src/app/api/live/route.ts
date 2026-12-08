import { NextResponse } from "next/server";
import { isStaff } from "@/lib/admin-auth";
import { clearLive, getLive, postLive } from "@/lib/live";
import type { LiveUpdate } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json(await getLive(), { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as LiveUpdate | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  const update: LiveUpdate = {};
  if (typeof body.cameraId === "string") update.cameraId = body.cameraId.slice(0, 40);
  if (typeof body.count === "number") update.count = body.count;
  if (typeof body.detector === "string") update.detector = body.detector.slice(0, 40);
  if (Array.isArray(body.badges)) {
    update.badges = body.badges
      .filter((b) => b && typeof b.badge === "string")
      .slice(0, 50)
      .map((b) => ({ badge: b.badge.slice(0, 24), at: typeof b.at === "number" ? b.at : Date.now() }));
  }
  if (body.place && typeof body.place.kidId === "string") {
    update.place = { kidId: body.place.kidId.slice(0, 40), cameraId: body.place.cameraId ? String(body.place.cameraId).slice(0, 40) : null, via: body.place.via === "checkin" ? "checkin" : "manual" };
  }
  return NextResponse.json(await postLive(update), { headers: { "cache-control": "no-store" } });
}

export async function DELETE() {
  if (!(await isStaff())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json(await clearLive());
}
