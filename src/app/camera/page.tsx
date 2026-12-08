import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { site } from "@/config/site";
import { requireStaff } from "@/lib/require-staff";
import { getConfig } from "@/lib/store";

export const metadata: Metadata = { title: "Cameras", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CamerasPage() {
  await requireStaff("/camera");
  const config = await getConfig();
  const cards = await Promise.all(
    config.cameras.map(async (cam) => ({
      cam,
      qr: await QRCode.toDataURL(`${site.url}/camera/${cam.id}`, { margin: 1, width: 220, color: { dark: "#1f1b16", light: "#ffffff" } }),
    })),
  );
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-display text-4xl font-bold">Camera nodes</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Any iPad, iPhone, Android phone or laptop with a camera can be a node. Scan a card below with the device, sign in with the staff passcode, allow the camera, and leave the page open. Cameras are placed on the map from the <Link href="/overwatch" className="font-bold text-crayon-blue underline">3D school</Link> (Edit → Place camera).
        </p>
        {cards.length === 0 ? (
          <div className="card mt-6 p-6">
            <p className="font-display text-xl font-bold">No cameras placed yet</p>
            <p className="mt-1 text-sm text-ink-soft">Open the 3D school, turn on Edit, choose Place camera and tap where each camera hangs. Then come back here.</p>
            <Link href="/overwatch" className="btn btn-primary mt-4">🎮 Open the 3D school</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ cam, qr }) => (
              <div key={cam.id} className="card flex gap-4 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
                <img src={qr} alt={`QR to open ${cam.name}`} className="h-28 w-28 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl font-bold" style={{ color: cam.color }}>{cam.name}</p>
                  <p className="text-xs text-ink-soft">zone radius {cam.zone.radius} m · fov {cam.fov}°</p>
                  <Link href={`/camera/${cam.id}`} className="btn btn-primary btn-sm mt-3">Open on this device</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
