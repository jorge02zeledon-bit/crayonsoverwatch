import type { Metadata } from "next";
import ScanUploader from "@/components/ScanUploader";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { requireStaff } from "@/lib/require-staff";

export const metadata: Metadata = { title: "Scan the school", robots: { index: false } };
export const dynamic = "force-dynamic";

const apps = [
  { name: "Scaniverse", by: "Niantic · free", note: "LiDAR mode, exports GLB directly. The easiest option.", export: "Share → Export model → GLB" },
  { name: "3D Scanner App", by: "Laan Labs · free", note: "Fast LiDAR capture with room-sized scans.", export: "Share → GLTF / GLB" },
  { name: "Polycam", by: "free tier", note: "Great quality; GLB export may need the paid plan.", export: "Export → GLTF (.glb)" },
];

export default async function ScanPage() {
  await requireStaff("/scan");
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <span className="chip bg-crayon-red text-white">Step 1</span>
        <h1 className="mt-3 font-display text-4xl font-bold">Scan the school with the iPad</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Safari cannot read the LiDAR sensor directly, so the scan is captured with a free LiDAR app on the iPad, exported as a <strong>.glb</strong> file, and uploaded here. One scan can cover the whole school; you can also upload a new one any time.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-5">
            <div className="card p-6">
              <h2 className="font-display text-2xl font-bold">What you need</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                <li>📱 An <strong>iPad Pro (2020 or newer)</strong> or iPhone Pro. Those are the models with the LiDAR scanner.</li>
                <li>🧭 About 20–40 minutes to walk the hallways, classrooms, cafeteria and playground.</li>
                <li>📶 Wi-Fi for the upload.</li>
              </ul>
            </div>
            <div className="card p-6">
              <h2 className="font-display text-2xl font-bold">Pick a scanning app</h2>
              <div className="mt-3 divide-y-2 divide-line">
                {apps.map((a) => (
                  <div key={a.name} className="py-3">
                    <p className="font-display text-lg font-bold">{a.name} <span className="text-sm font-normal text-ink-soft">· {a.by}</span></p>
                    <p className="text-sm text-ink-soft">{a.note}</p>
                    <p className="mt-1 text-xs font-bold text-crayon-blue">{a.export}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-6">
              <h2 className="font-display text-2xl font-bold">Walk it like this</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
                <li>Start at the main entrance, open the app, choose <strong>LiDAR</strong> / <strong>Room</strong> mode.</li>
                <li>Hold the iPad at chest height, pointed slightly down. Walk slowly, keep walls, doors and floors in view.</li>
                <li>Do one continuous loop through every hallway, pop into each room, then outside to the playground and parking area. Overlap what you already scanned when you turn around.</li>
                <li>Stop at the entrance again. Let the app process the mesh, then pick <strong>Export → GLB</strong> with textures.</li>
                <li>Save the file to <strong>Files</strong> on the iPad, then upload it on this page. Done: it appears in the 3D school.</li>
              </ol>
            </div>
          </div>
          <div className="space-y-5">
            <ScanUploader />
            <div className="card p-6 text-sm text-ink-soft">
              <p className="font-display text-lg font-bold text-ink">After the upload</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Open the <strong>3D school</strong>, turn on <strong>Edit</strong>, and use the Map tab to rotate the scan so it faces the right way. The scale is usually already in meters.</li>
                <li>Use <strong>Place camera</strong> to tap where each camera hangs. Each camera gets a zone, the circle on the floor where kids it sees are shown.</li>
                <li>Scans are large. The viewer works best on a laptop or an iPad Pro; a phone may be slow with a 300 MB scan.</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
