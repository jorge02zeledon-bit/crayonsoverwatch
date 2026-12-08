import type { Metadata } from "next";
import OverwatchLoader from "@/components/OverwatchLoader";
import { requireStaff } from "@/lib/require-staff";

export const metadata: Metadata = { title: "Overwatch 3D", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OverwatchPage() {
  await requireStaff("/overwatch");
  return <OverwatchLoader />;
}
