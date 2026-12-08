import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "cow_staff";

function secret(): string {
  return process.env.ADMIN_PASSCODE || "";
}

export function adminConfigured(): boolean {
  return secret().length >= 4;
}

export function tokenFor(pass: string): string {
  return createHmac("sha256", `crayonsoverwatch:${pass}`).update("staff-session").digest("hex");
}

/** Unguessable folder inside the Blob store, so the roster is not reachable by a predictable URL. */
export function dataPrefix(): string {
  return `overwatch/${createHmac("sha256", `crayonsoverwatch:${secret()}`).update("data-folder").digest("hex").slice(0, 24)}`;
}

export function passcodeMatches(input: string): boolean {
  const a = Buffer.from(input);
  const b = Buffer.from(secret());
  return adminConfigured() && a.length === b.length && timingSafeEqual(a, b);
}

export async function isStaff(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return false;
  const expected = tokenFor(secret());
  const a = Buffer.from(c);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function setStaffCookie(): Promise<void> {
  (await cookies()).set(COOKIE, tokenFor(secret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearStaffCookie(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
