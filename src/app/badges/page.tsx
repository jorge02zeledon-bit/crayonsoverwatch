import type { Metadata } from "next";
import BadgeSheet from "@/components/BadgeSheet";
import SiteHeader from "@/components/SiteHeader";
import { requireStaff } from "@/lib/require-staff";
import { getConfig } from "@/lib/store";

export const metadata: Metadata = { title: "Badges", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BadgesPage() {
  await requireStaff("/badges");
  const config = await getConfig();
  return (
    <div>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        <div className="no-print">
          <h1 className="font-display text-4xl font-bold">Badges</h1>
          <p className="mt-2 max-w-2xl text-ink-soft">Print these, cut them out and clip one to each backpack or lanyard. Camera nodes read the QR code when it faces them from within about two meters. The code is only a random badge ID, never a name.</p>
        </div>
        <div className="mt-6 print:mt-0">
          <BadgeSheet school={config.schoolName} />
        </div>
      </main>
    </div>
  );
}
