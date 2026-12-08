import Link from "next/link";
import { site } from "@/config/site";
import { isStaff } from "@/lib/admin-auth";

export default async function SiteHeader() {
  const staff = await isStaff();
  const nav = staff
    ? [
        { href: "/admin", label: "Dashboard" },
        { href: "/scan", label: "Scan" },
        { href: "/overwatch", label: "Overwatch 3D" },
        { href: "/camera", label: "Cameras" },
        { href: "/badges", label: "Badges" },
      ]
    : [
        { href: "/#how", label: "How it works" },
        { href: "/#privacy", label: "Privacy" },
      ];
  return (
    <header className="no-print">
      <div className="crayon-bar" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-night text-2xl shadow-lg">🖍️</span>
          <span className="leading-tight">
            <span className="block font-display text-xl font-semibold text-ink">{site.name}</span>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-ink-soft">{site.school}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-3.5 py-2 text-sm font-bold text-ink-soft transition hover:bg-paper-2 hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        {staff ? (
          <form method="post" action="/api/admin/logout">
            <button className="btn btn-ghost btn-sm">Sign out</button>
          </form>
        ) : (
          <Link href="/admin/login" className="btn btn-primary btn-sm">
            Staff sign in
          </Link>
        )}
      </div>
      {staff && (
        <nav className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Main mobile">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold text-ink-soft hover:bg-paper-2">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
