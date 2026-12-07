"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Each link also owns the public pages that belong to it, so the right one stays lit on those pages. */
const LINKS = [
  { href: "/dsa", label: "DSA", owns: ["/dsa", "/striver-sheet"] },
  { href: "/machine-coding", label: "Machine coding", owns: ["/machine-coding-course"] },
  { href: "/debug", label: "Debugging", owns: ["/guides/ai-enabled-coding-interview"] },
  { href: "/plan", label: "CS course", owns: [] },
];

export function SiteNav() {
  const pathname = usePathname();
  const on = (owns: string[]) => owns.some((p) => pathname === p || pathname.startsWith(p + "/"));
  return (
    <nav aria-label="Main">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={on(l.owns) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
