import { redirect } from "next/navigation";
import { isStaff } from "./admin-auth";

export async function requireStaff(next: string): Promise<void> {
  if (!(await isStaff())) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
}
