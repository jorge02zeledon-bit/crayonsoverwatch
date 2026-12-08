import { NextResponse } from "next/server";
import { adminConfigured, passcodeMatches, setStaffCookie } from "@/lib/admin-auth";

export async function POST(req: Request) {
  if (!adminConfigured()) return NextResponse.json({ error: "Staff access is not set up yet (ADMIN_PASSCODE missing)." }, { status: 503 });
  const form = await req.formData();
  const pass = String(form.get("passcode") ?? "");
  const next = String(form.get("next") || "/admin");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
  if (!passcodeMatches(pass)) {
    return NextResponse.redirect(new URL(`/admin/login?error=1&next=${encodeURIComponent(safeNext)}`, req.url), 303);
  }
  await setStaffCookie();
  return NextResponse.redirect(new URL(safeNext, req.url), 303);
}
