import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CameraNodeView from "@/components/CameraNodeView";
import SiteHeader from "@/components/SiteHeader";
import { requireStaff } from "@/lib/require-staff";
import { getConfig } from "@/lib/store";

export const metadata: Metadata = { title: "Camera node", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CameraNodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaff(`/camera/${id}`);
  const config = await getConfig();
  const cam = config.cameras.find((c) => c.id === id);
  if (!cam) notFound();
  return (
    <div>
      <SiteHeader />
      <CameraNodeView cam={cam} />
      <p className="pb-8 text-center text-xs text-ink-soft">
        <Link href="/overwatch" className="underline">Back to the 3D school</Link>
      </p>
    </div>
  );
}
