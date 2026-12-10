import type { ScheduledReview } from "./striver-types";

// Company-wise DSA problems: the shapes shared by the server pages and the client tracker, and the small pure
// helpers both use. The data comes from scripts/build-companies.ts.

export type Difficulty = "E" | "M" | "H";
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { E: "Easy", M: "Medium", H: "Hard" };

export type CompanyIndexEntry = { slug: string; name: string; total: number; recent: number; asOf: string };

/** One problem as a company page shows it. */
export type CompanyProblem = {
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  /** How often this company asks it, 0-100, relative to the company's most asked problem. 0: not in the latest list. */
  freq: number;
  /** The most recent window it was asked in: between `from` and `to`, or some time before `to` when `from` is null. */
  from: string | null;
  to: string;
  /** Years it was seen asked, newest first. */
  years: number[];
};

export type CompanyData = {
  slug: string;
  name: string;
  asOf: string;
  /** Whether the focus topics come from the last six months or, when that is too few problems, from all time. */
  focusBasis: "recent" | "all";
  focus: { topic: string; share: number }[];
  problems: CompanyProblem[];
};

export const leetcodeUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (d: string) => MONTHS[Number(d.slice(5, 7)) - 1];
const year = (d: string) => d.slice(0, 4);

/** "2026-10-20" -> "20 Oct 2026". */
export function longDate(d: string): string {
  return `${Number(d.slice(8, 10))} ${month(d)} ${year(d)}`;
}

/** When a problem was last asked, as a short range: "Sep–Oct 2026", "Dec 2025–Jan 2026", "Before Apr 2026". */
export function askedLabel(from: string | null, to: string): string {
  if (!from) return `Before ${month(to)} ${year(to)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${month(to)} ${year(to)}`;
  if (year(from) === year(to)) return `${month(from)}–${month(to)} ${year(to)}`;
  return `${month(from)} ${year(from)}–${month(to)} ${year(to)}`;
}

/** A date as "YYYY-MM-DD", moved back by whole months (clamped to the month's last day). */
export function monthsBefore(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) - months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** The "asked within" filter: a problem counts when its most recent window starts inside the period. */
export const WHEN_OPTIONS = [
  { value: "1", label: "Last 30 days", months: 1 },
  { value: "3", label: "Last 3 months", months: 3 },
  { value: "6", label: "Last 6 months", months: 6 },
  { value: "12", label: "Last year", months: 12 },
] as const;

export function askedWithin(p: Pick<CompanyProblem, "from">, asOf: string, months: number): boolean {
  return p.from !== null && p.from >= monthsBefore(asOf, months);
}

/**
 * A stable number for a LeetCode slug (32-bit FNV-1a), so company problems can use the Striver review scheduler,
 * which keys reviews by number. The same slug always gives the same number, across rebuilds of the data.
 */
export function problemKey(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export type CompanyMode = "colors" | "check";
export type CompanyStatus = "green" | "yellow" | "red";

/** Progress on company problems, shared by every company page: a problem marked once counts everywhere. */
export type CompanyStoreState = {
  mode: CompanyMode;
  /** The three-colour marks, by LeetCode slug. */
  statuses: Record<string, { status: CompanyStatus; updatedAt: number }>;
  /** Checkmark mode: when each problem was ticked, by LeetCode slug. */
  done: Record<string, number>;
  /** Reviews for yellow and red problems; `problemId` is problemKey(slug). */
  reviews: ScheduledReview[];
};
