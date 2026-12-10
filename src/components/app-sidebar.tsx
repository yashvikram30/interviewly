"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { Icon } from "./icons";
import { ThemeToggle } from "./theme-toggle";

type SideLink = { href: string; label: string; also?: string[] };

// Paths that belong to Course: the syllabus and everything inside it.
const COURSE_PATHS = ["/week", "/day", "/month", "/foundations", "/python"];

// Grouped by round, in the same order and with the same names as the top bar (see site-nav.tsx).
const SECTIONS: { name: string; links: SideLink[] }[] = [
  {
    name: "DSA",
    links: [
      { href: "/dsa", label: "Overview" },
      { href: "/striver", label: "Striver sheet" },
      { href: "/striver/drill", label: "Daily drill" },
      { href: "/dsa/companies", label: "By company", also: ["/dsa/companies/"] },
    ],
  },
  {
    name: "Machine coding",
    links: [
      { href: "/machine-coding", label: "Problems" },
      { href: "/machine-coding-course", label: "Syllabus" },
    ],
  },
  {
    name: "Debugging",
    links: [
      { href: "/debug", label: "Cases", also: ["/debug/", "/cases/"] },
      { href: "/debug/random", label: "Random round" },
      { href: "/guides/ai-enabled-coding-interview", label: "Interview guide" },
    ],
  },
  {
    name: "CS course",
    links: [
      { href: "/learn", label: "Today" },
      { href: "/plan", label: "Syllabus", also: COURSE_PATHS },
      { href: "/revise", label: "Revise" },
      { href: "/notes", label: "Notes" },
      { href: "/schedule", label: "Schedule", also: ["/start"] },
    ],
  },
];

const under = (pathname: string, p: string) =>
  pathname === p || pathname.startsWith(p.endsWith("/") ? p : p + "/");

/** True on the syllabus and the pages inside it, where the sidebar shows the course outline. */
export const isCoursePath = (pathname: string) =>
  pathname === "/plan" || COURSE_PATHS.some((p) => under(pathname, p));

type SidebarProps = {
  open: boolean;
  onNavigate: () => void;
  onSearch?: () => void;
  onFocus?: () => void;
  /** The course outline, shown under Syllabus on course pages. */
  outline?: React.ReactNode;
};

/**
 * The sidebar reads the URL, which suspends on course pages that render on first visit. The boundary keeps
 * the page itself from waiting; the drawer is closed until opened, so an empty fallback is never seen.
 */
export function AppSidebar(props: SidebarProps) {
  return (
    <Suspense fallback={null}>
      <SidebarInner {...props} />
    </Suspense>
  );
}

/**
 * The app's one navigation surface: both products and their pages, the course outline when you are in the
 * course, and search, theme and account at the bottom. It slides in from the right, opened by the top bar's menu button.
 */
function SidebarInner({ open, onNavigate, onSearch, onFocus, outline: courseOutline }: SidebarProps) {
  const pathname = usePathname();
  const outline = isCoursePath(pathname) ? courseOutline : undefined;
  // The most specific match wins, so /debug/random marks Random round and not Cases.
  const all = SECTIONS.flatMap((s) => s.links);
  const score = (l: SideLink) =>
    pathname === l.href
      ? 1000
      : Math.max(-1, ...(l.also ?? []).filter((p) => under(pathname, p)).map((p) => p.length));
  const best = all.reduce<SideLink | null>(
    (b, l) => (score(l) >= 0 && (!b || score(l) > score(b)) ? l : b),
    null,
  );
  const current = SECTIONS.find((s) => best && s.links.includes(best))?.name ?? null;

  // One section open at a time: the one you are in, until you open another. Moving to a new page
  // resets it to that page's section.
  const [expanded, setExpanded] = useState(current);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setExpanded(current);
  }

  return (
    <nav className={"nav sb" + (open ? " open" : "")} id="nav" aria-label="Interviewly">
      <div className="sb-brand">
        <Brand href="/" />
      </div>
      {onSearch && (
        <button className="sb-search" type="button" onClick={onSearch}>
          {Icon.search}
          <span>Search the course</span>
          <kbd>/</kbd>
        </button>
      )}
      {SECTIONS.map((s) => {
        const isOpen = expanded === s.name;
        const id = "sb-" + s.name.toLowerCase().replace(/\W+/g, "-");
        return (
          <div key={s.name} className={"sb-group" + (isOpen ? " is-open" : "")}>
            <h2>
              <button
                type="button"
                className={"sb-section" + (current === s.name ? " is-current" : "")}
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setExpanded(isOpen ? null : s.name)}
              >
                <span>{s.name}</span>
                <svg className="sb-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </h2>
            {/* Collapsed links stay in the HTML (hidden), so crawlers and the page source still see every page. */}
            <div className="sb-sub" id={id} hidden={!isOpen}>
              {s.links.map((l) => (
                <div key={l.href}>
                  <Link
                    href={l.href}
                    className={"sb-link" + (best === l ? " on" : "")}
                    aria-current={best === l ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    {l.label}
                  </Link>
                  {l.href === "/plan" && outline && <div className="sb-outline">{outline}</div>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <div className="sb-foot">
        <AccountMenu />
        <span className="grow" />
        {onFocus && (
          <button
            className="icon-btn"
            type="button"
            aria-label="Focus mode"
            title="Focus mode (F)"
            onClick={onFocus}
          >
            {Icon.expand}
          </button>
        )}
        <ThemeToggle />
      </div>
    </nav>
  );
}
