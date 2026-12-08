import type { Metadata } from "next";
import AdminDashboard from "@/components/AdminDashboard";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { requireStaff } from "@/lib/require-staff";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireStaff("/admin");
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-display text-4xl font-bold">Dashboard</h1>
        <p className="mt-2 text-ink-soft">Roster, badges, cameras and the scan, all in one place.</p>
        <div className="mt-6">
          <AdminDashboard />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
