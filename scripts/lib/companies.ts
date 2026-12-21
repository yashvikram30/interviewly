// Pure helpers for scripts/build-companies.ts: CSV parsing, company and problem keys, and folding many dated
// sightings of a problem into "when was it last asked" and "in which years". Tested in companies.test.ts.

import aliasData from "../../src/data/company-aliases.json";

/** Parses CSV text with quoted fields ("a, b"), doubled quotes and CRLF line ends. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

/** CSV rows as objects keyed by the trimmed header names. */
export function csvRecords(text: string): Record<string, string>[] {
  const [head, ...rows] = parseCsv(text.replace(/^﻿/, ""));
  if (!head) return [];
  const keys = head.map((h) => h.trim());
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/** The LeetCode problem slug from a problem URL, or null when the URL is not a LeetCode problem. */
export function slugFromUrl(url: string): string | null {
  const m = /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(url.trim());
  return m ? m[1].toLowerCase() : null;
}

/** Old company slug -> the one slug that replaced it ("snap" -> "snapchat"). Also drives the redirects in next.config.ts. */
export const COMPANY_ALIASES: Record<string, string> = aliasData.aliases;
/** Display names for merged companies, by canonical slug. */
export const COMPANY_NAMES: Record<string, string> = aliasData.names;

const squash = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Datasets name companies differently ("Meta", "meta", "facebook_6months", "Snap" / "Snapchat"); this key matches them up. */
const ALIASES: Record<string, string> = {
  facebook: "meta",
  googl: "google",
  jpmorganchase: "jpmorgan",
  ...Object.fromEntries(Object.entries(COMPANY_ALIASES).map(([from, to]) => [squash(from), squash(to)])),
};
export function companyKey(name: string): string {
  const k = squash(name);
  return ALIASES[k] ?? k;
}

/** The URL slug for a company page: "AQR Capital Management" -> "aqr-capital-management". */
export function companySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** "aqr-capital-management" -> "Aqr Capital Management", for datasets that only give a lower-case folder name. */
export function titleCase(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export type Difficulty = "E" | "M" | "H";
export function difficultyOf(raw: string): Difficulty | null {
  const d = raw.trim().toLowerCase();
  if (d.startsWith("e")) return "E";
  if (d.startsWith("m")) return "M";
  if (d.startsWith("h")) return "H";
  return null;
}

export { monthsBefore } from "../../src/lib/company-types";

/**
 * One dataset saying a company asked a problem inside a time window. `from` is null when the window has no
 * start ("more than six months ago", "all time"): then all we know is that it was asked before `to`.
 */
export type Sighting = { from: string | null; to: string };

/** What the page shows for one problem at one company. */
export type AskedWhen = {
  /** The most recent window it was seen in: asked between `from` and `to` (from null: some time before `to`). */
  from: string | null;
  to: string;
  /** Calendar years with a sighting whose whole window falls inside that year, newest first. */
  years: number[];
};

/**
 * Folds sightings into the most recent window: the one with the latest start, and of those the tightest
 * (earliest end). With no bounded sighting, the latest "before" date is the best we can say.
 */
export function askedWhen(sightings: readonly Sighting[]): AskedWhen | null {
  if (sightings.length === 0) return null;
  const bounded = sightings.filter((s): s is { from: string; to: string } => s.from !== null);
  let best: Sighting;
  if (bounded.length) {
    best = bounded.reduce((a, b) => (b.from > a.from || (b.from === a.from && b.to < a.to) ? b : a));
  } else {
    best = sightings.reduce((a, b) => (b.to > a.to ? b : a));
  }
  const years = new Set<number>();
  for (const s of bounded) {
    const y1 = Number(s.from.slice(0, 4));
    const y2 = Number(s.to.slice(0, 4));
    if (y1 === y2) years.add(y1);
  }
  return { from: best.from, to: best.to, years: [...years].sort((a, b) => b - a) };
}

/**
 * The topics a company leans on: each problem's topics weighted by how often the company asks it (at least 1, so
 * problems without a frequency still count), as whole-number percentages of the total, biggest first.
 */
export function focusTopics(
  problems: readonly { topics: readonly string[]; weight: number }[],
  top = 6,
): { topic: string; share: number }[] {
  const tally = new Map<string, number>();
  let total = 0;
  for (const p of problems) {
    const w = Math.max(1, p.weight);
    for (const t of p.topics) {
      tally.set(t, (tally.get(t) ?? 0) + w);
      total += w;
    }
  }
  if (total === 0) return [];
  return [...tally.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, top)
    .map(([topic, n]) => ({ topic, share: Math.max(1, Math.round((n / total) * 100)) }));
}

/** Topics that mark a problem as SQL or shell rather than DSA. */
const NON_DSA_TOPICS = new Set(["Database", "Shell"]);
/** LeetCode's JavaScript and pandas study-plan problems, which the datasets list without topics. */
const NON_DSA_SLUGS = new Set(
  (
    "add-two-promises allow-one-function-call apply-transform-over-each-element-in-array array-prototype-last " +
    "array-reduce-transformation array-wrapper cache-with-time-limit calculator-with-method-chaining " +
    "call-function-with-custom-context change-data-type check-if-object-instance-of-class chunk-array compact-object " +
    "convert-json-string-to-object convert-object-to-json-string counter counter-ii create-a-dataframe-from-list " +
    "create-hello-world-function curry debounce deep-merge-of-two-objects differences-between-two-objects " +
    "display-the-first-three-rows drop-duplicate-rows drop-missing-data event-emitter " +
    "execute-asynchronous-functions-in-parallel fill-missing-data filter-elements-from-array " +
    "flatten-deeply-nested-array function-composition generate-fibonacci-sequence get-the-size-of-a-dataframe " +
    "is-object-empty join-two-arrays-by-id memoize memoize-ii method-chaining modify-columns promise-pool " +
    "promise-time-limit reshape-data-concatenate reshape-data-melt reshape-data-pivot return-length-of-arguments-passed " +
    "select-data sleep sort-by throttle timeout-cancellation to-be-or-not-to-be consecutive-available-seats " +
    "consecutive-transactions-with-increasing-amounts manager-of-the-largest-department sellers-with-no-sales " +
    "shortest-distance-in-a-line students-report-by-geography swap-salary " +
    "the-number-of-seniors-and-juniors-to-join-the-company last-person-to-fit-in-the-elevator " +
    "count-the-number-of-experiments"
  ).split(" "),
);
export function isDsa(slug: string, topics: readonly string[] | undefined): boolean {
  if (NON_DSA_SLUGS.has(slug)) return false;
  return !(topics ?? []).some((t) => NON_DSA_TOPICS.has(t));
}

/** Folder names like "tcs" or "josh technology" read as "TCS" and "Josh Technology". */
export function displayName(name: string): string {
  const merged = COMPANY_NAMES[companySlug(name)] ?? COMPANY_NAMES[companySlug(COMPANY_ALIASES[companySlug(name)] ?? "")];
  if (merged) return merged;
  if (name !== name.toLowerCase()) return name;
  if (/^[a-z]{2,3}$/.test(name)) return name.toUpperCase();
  return titleCase(name);
}
