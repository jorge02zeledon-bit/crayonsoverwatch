import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { site } from "@/config/site";
import { isStaff } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const steps = [
  {
    n: "1",
    color: "bg-crayon-red",
    title: "Scan the school with the iPad",
    text: "Walk every hallway and classroom with the iPad Pro's LiDAR. Export the scan as a GLB file and upload it here. It becomes the 3D map.",
    href: "/scan",
    cta: "Open the scan guide",
  },
  {
    n: "2",
    color: "bg-crayon-blue",
    title: "Hang the cameras",
    text: "Any iPad, iPhone or laptop becomes a camera node. It counts people on-device and reads the kids' badge QR codes. Only tiny updates leave the device.",
    href: "/camera",
    cta: "Set up a camera",
  },
  {
    n: "3",
    color: "bg-crayon-green",
    title: "Play the overwatch",
    text: "Walk through the scanned school like a video game. Every camera shows how many people it sees and which kids are in its zone, live.",
    href: "/overwatch",
    cta: "Enter the 3D school",
  },
];

export default async function Home() {
  const staff = await isStaff();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="chip bg-crayon-yellow text-ink">School safety · LiDAR · live map</span>
              <h1 className="mt-4 font-display text-5xl font-bold leading-[1.02] text-ink sm:text-6xl">
                Scan the school.
                <br />
                <span className="text-crayon-blue">Walk it</span> like a game.
                <br />
                <span className="text-crayon-green">See</span> where every kid is.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-ink-soft">{site.tagline} Built for {site.school}: a single LiDAR scan becomes a 3D school, and the cameras you already have tell you who is where.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={staff ? "/overwatch" : "/admin/login?next=/overwatch"} className="btn btn-primary">
                  🎮 Enter the 3D school
                </Link>
                <Link href={staff ? "/scan" : "/admin/login?next=/scan"} className="btn btn-yellow">
                  📱 Scan with the iPad
                </Link>
              </div>
            </div>
            <div className="card relative overflow-hidden p-0">
              <div className="crayon-bar" />
              <div className="relative aspect-[4/3] bg-night p-5">
                <div className="absolute inset-5 rounded-xl border border-white/10 bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:28px_28px]" />
                {[
                  ["Room 101", "22%", "24%", "#ef3f36", 3],
                  ["Hallway", "55%", "40%", "#2d7ff9", 7],
                  ["Playground", "70%", "72%", "#2fb46a", 12],
                  ["Cafeteria", "25%", "70%", "#ffc726", 5],
                ].map(([name, x, y, color, n]) => (
                  <div key={String(name)} className="absolute" style={{ left: String(x), top: String(y) }}>
                    <div className="h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30" style={{ background: String(color) }} />
                    <div className="label3d absolute left-0 top-0">
                      {String(name)} · {String(n)}
                    </div>
                  </div>
                ))}
                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-white/70">
                  <span>Live · 4 cameras · 27 people</span>
                  <span>🟢 all badges seen in the last 5 min</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h2 className="font-display text-3xl font-bold">How it works</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="card flex flex-col p-6">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl font-display text-xl font-bold text-white ${s.color}`}>{s.n}</span>
                <h3 className="mt-4 font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2 flex-1 text-sm text-ink-soft">{s.text}</p>
                <Link href={staff ? s.href : `/admin/login?next=${encodeURIComponent(s.href)}`} className="mt-4 font-bold text-crayon-blue hover:underline">
                  {s.cta} →
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section id="privacy" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="card-night p-6 sm:p-8">
            <h2 className="font-display text-3xl font-bold">Built to be gentle with kids&apos; data</h2>
            <ul className="mt-4 grid gap-3 text-sm text-white/80 sm:grid-cols-2">
              <li>🚫 <strong>No face recognition.</strong> Cameras only count people and read badge QR codes.</li>
              <li>📵 <strong>Video never leaves the device.</strong> Detection runs in the browser; only counts and badge codes are sent.</li>
              <li>🔐 <strong>Staff only.</strong> Every page with kids&apos; names sits behind the staff passcode.</li>
              <li>🧽 <strong>One tap to clear.</strong> Positions are wiped from the dashboard at the end of the day.</li>
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
