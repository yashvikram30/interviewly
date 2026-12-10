// Usage: npm run companies:build -- <datasets dir>
//
// Builds the company-wise DSA lists (src/data/companies/*.json and src/data/company-problems.json) from four
// public GitHub datasets of LeetCode company tags, cloned with full history into <datasets dir>:
//
//   git clone https://github.com/liquidslr/leetcode-company-wise-problems
//   git clone https://github.com/snehasishroy/leetcode-companywise-interview-questions
//   git clone https://github.com/krishnadey30/LeetCode-Questions-CompanyWise
//   git clone https://github.com/hxu296/leetcode-company-wise-problems-2022
//
// Every dated snapshot in the first two repos lists what each company asked in the last 30 days, 3 months and
// 6 months. Reading all of them gives each problem a "last asked" window and the years it was asked in. Only
// titles, links, difficulty, topics and frequency are kept. Nothing here runs at request time.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  askedWhen,
  companyKey,
  companySlug,
  csvRecords,
  difficultyOf,
  displayName,
  focusTopics,
  isDsa,
  monthsBefore,
  slugFromUrl,
  titleCase,
  type Difficulty,
  type Sighting,
} from "./lib/companies";

const root = process.argv[2];
if (!root || !fs.existsSync(root)) throw new Error("Pass the folder that holds the cloned datasets");

type Win = number | "older" | "all";
type ProblemInfo = { id?: number; t: string; d?: Difficulty; g?: string[] };
type Company = {
  key: string;
  name: string;
  nameRank: number;
  sightings: Map<string, Sighting[]>;
  /** Frequencies from the newest full ("all time") list that has this company, 0-100. */
  freq?: { date: string; rank: number; values: Map<string, number> };
  lastSeen: string;
};

const problems = new Map<string, ProblemInfo>();
const companies = new Map<string, Company>();

function git(repo: string, args: string[]): Buffer {
  return execFileSync("git", ["-C", path.join(root, repo), ...args], { maxBuffer: 1 << 30 });
}

/** Unpacks one commit of a dataset into a scratch folder and returns the folder. */
function snapshot(repo: string, commit: string): string {
  const dir = path.join(root, ".snapshots", `${repo}-${commit}`);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    const tar = git(repo, ["archive", "--format=tar", commit]);
    execFileSync("tar", ["-x", "-C", dir], { input: tar, maxBuffer: 1 << 30 });
  }
  return dir;
}

function company(rawName: string, displayName: string, nameRank: number): Company {
  const key = companyKey(rawName);
  let c = companies.get(key);
  if (!c) {
    c = { key, name: displayName, nameRank, sightings: new Map(), lastSeen: "" };
    companies.set(key, c);
  } else if (nameRank < c.nameRank) {
    c.name = displayName;
    c.nameRank = nameRank;
  }
  return c;
}

function noteProblem(slug: string, info: Partial<ProblemInfo> & { t?: string }) {
  const cur = problems.get(slug) ?? { t: info.t ?? titleCase(slug) };
  if (!cur.t && info.t) cur.t = info.t;
  if (cur.id === undefined && info.id !== undefined && Number.isFinite(info.id)) cur.id = info.id;
  if (!cur.d && info.d) cur.d = info.d;
  if ((!cur.g || cur.g.length === 0) && info.g && info.g.length) cur.g = info.g;
  problems.set(slug, cur);
}

function sight(c: Company, slug: string, win: Win, date: string) {
  const s: Sighting =
    typeof win === "number"
      ? { from: monthsBefore(date, win), to: date }
      : { from: null, to: win === "older" ? monthsBefore(date, 6) : date };
  const list = c.sightings.get(slug);
  if (list) list.push(s);
  else c.sightings.set(slug, [s]);
  if (date > c.lastSeen) c.lastSeen = date;
}

function setFreq(c: Company, date: string, rank: number, values: Map<string, number>) {
  if (values.size === 0) return;
  if (!c.freq || date > c.freq.date || (date === c.freq.date && rank < c.freq.rank))
    c.freq = { date, rank, values };
}

const num = (s: string | undefined) => {
  const n = parseFloat((s ?? "").replace("%", ""));
  return Number.isFinite(n) ? n : 0;
};

// ---- liquidslr: <Company>/<n>. <Window>.csv, columns Difficulty,Title,Frequency,Acceptance Rate,Link[,Topics]
const LIQ = "leetcode-company-wise-problems";
const LIQ_FILES: [string, Win][] = [
  ["1. Thirty Days.csv", 1],
  ["2. Three Months.csv", 3],
  ["3. Six Months.csv", 6],
  ["4. More Than Six Months.csv", "older"],
  ["5. All.csv", "all"],
];
const LIQ_SNAPS: [string, string][] = [
  ["2b717962", "2026-10-20"],
  ["03850eb5", "2026-08-16"],
  ["ff477f5d", "2026-06-25"],
  ["a0c0e0fb", "2025-06-20"],
  ["c4683bd2", "2025-06-01"],
  ["b356b948", "2025-05-13"],
  ["4760f40c", "2025-04-11"],
  ["15beb6a5", "2025-03-21"],
  ["a478fdfe", "2025-03-06"],
  ["f01d690a", "2025-02-14"],
  ["cdb73a16", "2025-01-20"],
  ["a4f573f9", "2025-01-06"],
  ["0e9e6042", "2024-12-31"],
];
for (const [commit, date] of LIQ_SNAPS) {
  const dir = snapshot(LIQ, commit);
  for (const name of fs.readdirSync(dir)) {
    const cdir = path.join(dir, name);
    if (name.startsWith(".") || !fs.statSync(cdir).isDirectory()) continue;
    const c = company(name, displayName(name), 0);
    for (const [file, win] of LIQ_FILES) {
      const f = path.join(cdir, file);
      if (!fs.existsSync(f)) continue;
      const freq = new Map<string, number>();
      for (const r of csvRecords(fs.readFileSync(f, "utf8"))) {
        const slug = slugFromUrl(r.Link ?? "");
        if (!slug) continue;
        const topics = (r.Topics ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        noteProblem(slug, { t: r.Title, d: difficultyOf(r.Difficulty ?? "") ?? undefined, g: topics });
        sight(c, slug, win, date);
        if (win === "all") freq.set(slug, num(r.Frequency));
      }
      if (win === "all") setFreq(c, date, 0, freq);
    }
  }
}

// ---- snehasishroy: <company>/<window>.csv, columns ID,URL,Title,Difficulty,Acceptance %,Frequency %
const SNE = "leetcode-companywise-interview-questions";
const SNE_FILES: [string, Win][] = [
  ["thirty-days.csv", 1],
  ["three-months.csv", 3],
  ["six-months.csv", 6],
  ["more-than-six-months.csv", "older"],
  ["all.csv", "all"],
];
const SNE_SNAPS: [string, string][] = [
  ["fba277f", "2026-07-12"],
  ["a09d3ba", "2026-05-24"],
  ["bbfccaa", "2026-02-21"],
  ["3a998c2", "2025-11-22"],
  ["b4c547f", "2025-07-12"],
];
for (const [commit, date] of SNE_SNAPS) {
  const dir = snapshot(SNE, commit);
  for (const name of fs.readdirSync(dir)) {
    const cdir = path.join(dir, name);
    if (name.startsWith(".") || name === "src" || !fs.statSync(cdir).isDirectory()) continue;
    if (!SNE_FILES.some(([file]) => fs.existsSync(path.join(cdir, file)))) continue;
    const c = company(name, displayName(name), 1);
    for (const [file, win] of SNE_FILES) {
      const f = path.join(cdir, file);
      if (!fs.existsSync(f)) continue;
      const freq = new Map<string, number>();
      for (const r of csvRecords(fs.readFileSync(f, "utf8"))) {
        const slug = slugFromUrl(r.URL ?? "");
        if (!slug) continue;
        noteProblem(slug, {
          t: r.Title,
          id: parseInt(r.ID, 10),
          d: difficultyOf(r.Difficulty ?? "") ?? undefined,
        });
        sight(c, slug, win, date);
        if (win === "all") freq.set(slug, num(r["Frequency %"]));
      }
      if (win === "all") setFreq(c, date, 1, freq);
    }
  }
}

// ---- krishnadey30: <company>_<window>.csv, columns ID,Title,Acceptance,Difficulty,Frequency,Leetcode Question Link
// A 2023 commit only added headers to every file, so each file's date is its last commit before that.
const KRI = "LeetCode-Questions-CompanyWise";
const KRI_WIN: Record<string, Win> = { "6months": 6, "1year": 12, "2year": 24, alltime: "all" };
{
  const dir = path.join(root, KRI);
  const dates = new Map<string, string>();
  let at = "";
  for (const line of git(KRI, ["log", "--format=@%ad", "--date=short", "--name-only"])
    .toString()
    .split("\n")) {
    if (line.startsWith("@")) at = line.slice(1);
    else if (line.trim() && at !== "2023-04-01" && !dates.has(line.trim())) dates.set(line.trim(), at);
  }
  for (const name of fs.readdirSync(dir)) {
    const m = /^(.+)_(6months|1year|2year|alltime)\.csv$/.exec(name);
    if (!m) continue;
    const date = dates.get(name) ?? "2020-08-11";
    const c = company(m[1], displayName(m[1]), 2);
    const win = KRI_WIN[m[2]];
    const freq = new Map<string, number>();
    for (const r of csvRecords(fs.readFileSync(path.join(dir, name), "utf8"))) {
      const slug = slugFromUrl(r["Leetcode Question Link"] ?? "");
      if (!slug) continue;
      noteProblem(slug, {
        t: r.Title,
        id: parseInt(r.ID, 10),
        d: difficultyOf(r.Difficulty ?? "") ?? undefined,
      });
      sight(c, slug, win, date);
      if (win === "all") freq.set(slug, num(r.Frequency));
    }
    if (win === "all") {
      const max = Math.max(0, ...freq.values());
      if (max > 0) for (const [k, v] of freq) freq.set(k, (v / max) * 100);
      setFreq(c, date, 2, freq);
    }
  }
}

// ---- hxu296 (MIT): companies/<Company>.csv, columns problem_link,problem_name,num_occur, from interview posts
// on LeetCode Discuss up to May 2022.
const HXU = "leetcode-company-wise-problems-2022";
{
  const date = "2022-05-15";
  const dir = path.join(root, HXU, "companies");
  const diff = new Map<string, Difficulty>();
  for (const r of csvRecords(
    fs.readFileSync(path.join(root, HXU, "data", "leetcode_problems.csv"), "utf8"),
  )) {
    const slug = slugFromUrl(r.link ?? "");
    const d = difficultyOf(r.difficulty ?? "");
    if (slug && d) diff.set(slug, d);
  }
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".csv")) continue;
    const display = name.slice(0, -4);
    const c = company(display, displayName(display), 3);
    const freq = new Map<string, number>();
    for (const r of csvRecords(fs.readFileSync(path.join(dir, name), "utf8"))) {
      const slug = slugFromUrl(r.problem_link ?? "");
      if (!slug) continue;
      noteProblem(slug, { t: r.problem_name, d: diff.get(slug) });
      sight(c, slug, "all", date);
      freq.set(slug, num(r.num_occur));
    }
    const max = Math.max(0, ...freq.values());
    if (max > 0) for (const [k, v] of freq) freq.set(k, (v / max) * 100);
    setFreq(c, date, 3, freq);
  }
}

// ---- Write
const asOf = [...companies.values()].reduce((a, c) => (c.lastSeen > a ? c.lastSeen : a), "");
const outDir = path.resolve("src/data/companies");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const used = new Set<string>();
const index: { slug: string; name: string; total: number; recent: number; asOf: string }[] = [];
const keep = new Set<string>();
const recentFrom = monthsBefore(asOf, 6);

for (const c of [...companies.values()].sort((a, b) => b.sightings.size - a.sightings.size)) {
  const rows = [...c.sightings.entries()]
    .filter(([s]) => isDsa(s, problems.get(s)?.g))
    .map(([s, list]) => {
      const w = askedWhen(list)!;
      const f = Math.round((c.freq?.values.get(s) ?? 0) * 10) / 10;
      return { s, f, from: w.from, to: w.to, y: w.years };
    });
  if (rows.length === 0) continue;
  rows.sort((a, b) => b.f - a.f || (b.from ?? "").localeCompare(a.from ?? "") || b.to.localeCompare(a.to));
  rows.forEach((r) => keep.add(r.s));
  let slug = companySlug(c.name) || c.key;
  while (used.has(slug)) slug += "-2";
  used.add(slug);

  const recentRows = rows.filter((r) => r.from !== null && r.from >= recentFrom);
  const basis = recentRows.length >= 15 ? recentRows : rows;
  const focus = focusTopics(basis.map((r) => ({ topics: problems.get(r.s)?.g ?? [], weight: r.f })));

  const data = {
    slug,
    name: c.name,
    asOf: c.lastSeen,
    focusBasis: basis === recentRows ? "recent" : "all",
    focus,
    problems: rows,
  };
  fs.writeFileSync(path.join(outDir, `${slug}.json`), JSON.stringify(data));
  index.push({ slug, name: c.name, total: rows.length, recent: recentRows.length, asOf: c.lastSeen });
}

index.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify({ asOf, companies: index }));
const dict = Object.fromEntries(
  [...problems.entries()]
    .filter(([s]) => keep.has(s))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([s, { t, d, g }]) => [s, { t, d, g }]),
);
fs.writeFileSync(path.resolve("src/data/company-problems.json"), JSON.stringify(dict));

const missingDiff = Object.values(dict).filter((p) => !p.d).length;
const missingTopics = Object.values(dict).filter((p) => !p.g?.length).length;
console.log(
  `${index.length} companies, ${Object.keys(dict).length} problems, as of ${asOf}. ` +
    `${missingDiff} without a difficulty, ${missingTopics} without topics.`,
);
