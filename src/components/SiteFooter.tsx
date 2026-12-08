import { site } from "@/config/site";

export default function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t-2 border-line py-8 text-center text-sm text-ink-soft">
      <p>
        {site.name} · {site.school}
      </p>
      <p className="mt-1">No face recognition. Kids are located by their badge, by staff check-in, or counted anonymously.</p>
    </footer>
  );
}
