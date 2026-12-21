// Usage: npm run companies:merge
//
// Folds the companies listed in src/data/company-aliases.json into one page each, working on the data already in
// src/data/companies, for when the four source datasets are not at hand. npm run companies:build gives the same
// result from the datasets, because it reads the same alias table. Safe to run twice.
import fs from "node:fs";
import path from "node:path";
import { COMPANY_ALIASES, COMPANY_NAMES, focusTopics } from "./lib/companies";
import { monthsBefore } from "../src/lib/company-types";

type Row = { s: string; f: number; from: string | null; to: string; y: number[] };
type File = { slug: string; name: string; asOf: string; focusBasis: "recent" | "all"; focus: unknown; problems: Row[] };

const dir = path.resolve("src/data/companies");
const dict = JSON.parse(fs.readFileSync(path.resolve("src/data/company-problems.json"), "utf8")) as Record<
  string,
  { g?: string[] }
>;
const read = (slug: string) => JSON.parse(fs.readFileSync(path.join(dir, `${slug}.json`), "utf8")) as File;

/** The more recent window wins: the later start, and of equal starts the earlier end (as askedWhen does). */
const newer = (a: Row, b: Row) =>
  a.from === null || b.from === null
    ? a.from === null && b.from === null
      ? b.to > a.to
      : b.from !== null
    : b.from > a.from || (b.from === a.from && b.to < a.to);

for (const [from, to] of Object.entries(COMPANY_ALIASES)) {
  const src = path.join(dir, `${from}.json`);
  if (!fs.existsSync(src)) continue;
  const a = read(from);
  const target = fs.existsSync(path.join(dir, `${to}.json`)) ? read(to) : { ...a, slug: to, problems: [] as Row[] };
  const rows = new Map(target.problems.map((r) => [r.s, r]));
  for (const r of a.problems) {
    const cur = rows.get(r.s);
    if (!cur) rows.set(r.s, r);
    else {
      const best = newer(cur, r) ? r : cur;
      rows.set(r.s, { s: r.s, f: Math.max(cur.f, r.f), from: best.from, to: best.to, y: [...new Set([...cur.y, ...r.y])].sort((x, z) => z - x) });
    }
  }
  const merged = [...rows.values()].sort(
    (x, y) => y.f - x.f || (y.from ?? "").localeCompare(x.from ?? "") || y.to.localeCompare(x.to),
  );
  const asOf = a.asOf > target.asOf ? a.asOf : target.asOf;
  const recentFrom = monthsBefore(JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")).asOf, 6);
  const recent = merged.filter((r) => r.from !== null && r.from >= recentFrom);
  const basis = recent.length >= 15 ? recent : merged;
  const out: File = {
    slug: to,
    name: COMPANY_NAMES[to] ?? target.name,
    asOf,
    focusBasis: basis === recent ? "recent" : "all",
    focus: focusTopics(basis.map((r) => ({ topics: dict[r.s]?.g ?? [], weight: r.f }))),
    problems: merged,
  };
  fs.writeFileSync(path.join(dir, `${to}.json`), JSON.stringify(out));
  fs.rmSync(src);
}

// Rebuild the index from the files left.
const asOfs: string[] = [];
const index = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => {
    const c = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as File;
    asOfs.push(c.asOf);
    const recentFrom = monthsBefore(old(), 6);
    return { slug: c.slug, name: c.name, total: c.problems.length, recent: c.problems.filter((r) => r.from !== null && r.from >= recentFrom).length, asOf: c.asOf };
  });
function old() {
  return JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")).asOf as string;
}
index.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
fs.writeFileSync(path.join(dir, "index.json"), JSON.stringify({ asOf: old(), companies: index }));
console.log(`${index.length} companies`);
