import fs from "node:fs";
import { describe, expect, it } from "vitest";
import {
  askedWhen,
  COMPANY_ALIASES,
  companyKey,
  companySlug,
  csvRecords,
  difficultyOf,
  displayName,
  focusTopics,
  isDsa,
  monthsBefore,
  parseCsv,
  slugFromUrl,
} from "./companies";

describe("parseCsv", () => {
  it("handles quoted fields, doubled quotes and CRLF", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\r\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });
  it("skips blank lines", () => {
    expect(parseCsv("a,b\n\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
  it("maps records by trimmed header", () => {
    expect(csvRecords("﻿ID, Title\n1,Two Sum")).toEqual([{ ID: "1", Title: "Two Sum" }]);
  });
});

describe("keys", () => {
  it("reads the slug from LeetCode URLs with or without a trailing slash", () => {
    expect(slugFromUrl(" https://leetcode.com/problems/two-sum/")).toBe("two-sum");
    expect(slugFromUrl("https://leetcode.com/problems/3sum")).toBe("3sum");
    expect(slugFromUrl("https://example.com/x")).toBeNull();
  });
  it("matches company names across datasets", () => {
    expect(companyKey("Meta")).toBe(companyKey("facebook"));
    expect(companyKey("AQR Capital Management")).toBe(companyKey("aqr-capital-management"));
    expect(companyKey("Snap")).toBe(companyKey("Snapchat"));
    expect(companyKey("X")).toBe(companyKey("Twitter"));
    expect(companyKey("Ola Cabs")).toBe(companyKey("OLA"));
  });
  it("makes URL slugs", () => {
    expect(companySlug("AT&T")).toBe("at-and-t");
    expect(companySlug("Goldman Sachs")).toBe("goldman-sachs");
  });
  it("reads difficulty in any case", () => {
    expect(difficultyOf("MEDIUM")).toBe("M");
    expect(difficultyOf("Easy  ")).toBe("E");
    expect(difficultyOf("?")).toBeNull();
  });
});

describe("monthsBefore", () => {
  it("moves back across years and clamps the day", () => {
    expect(monthsBefore("2026-10-20", 1)).toBe("2026-09-20");
    expect(monthsBefore("2026-02-14", 3)).toBe("2025-11-14");
    expect(monthsBefore("2026-05-31", 3)).toBe("2026-02-28");
  });
});

describe("askedWhen", () => {
  it("picks the window with the latest start, then the tightest", () => {
    const w = askedWhen([
      { from: "2025-03-06", to: "2025-06-06" },
      { from: "2026-09-20", to: "2026-10-20" },
      { from: "2026-04-20", to: "2026-10-20" },
      { from: null, to: "2026-04-20" },
    ]);
    expect(w).toEqual({ from: "2026-09-20", to: "2026-10-20", years: [2026, 2025] });
  });
  it("falls back to the latest 'before' date with no bounded window", () => {
    expect(
      askedWhen([
        { from: null, to: "2022-05-15" },
        { from: null, to: "2020-08-11" },
      ]),
    ).toEqual({
      from: null,
      to: "2022-05-15",
      years: [],
    });
  });
  it("leaves out years for windows that cross New Year", () => {
    expect(askedWhen([{ from: "2024-12-06", to: "2025-01-06" }])?.years).toEqual([]);
  });
  it("is null with no sightings", () => {
    expect(askedWhen([])).toBeNull();
  });
});

describe("focusTopics", () => {
  it("weights topics by frequency and returns percentages", () => {
    const f = focusTopics([
      { topics: ["Array", "Hash Table"], weight: 100 },
      { topics: ["Array"], weight: 50 },
      { topics: ["Graph"], weight: 0 },
    ]);
    expect(f.map((x) => x.topic)).toEqual(["Array", "Hash Table", "Graph"]);
    expect(f[0].share).toBe(60);
    expect(f[2].share).toBe(1);
  });
});

describe("isDsa and displayName", () => {
  it("drops SQL, shell and the JavaScript study plan", () => {
    expect(isDsa("two-sum", ["Array"])).toBe(true);
    expect(isDsa("combine-two-tables", ["Database"])).toBe(false);
    expect(isDsa("debounce", undefined)).toBe(false);
  });
  it("tidies lower-case folder names", () => {
    expect(displayName("tcs")).toBe("TCS");
    expect(displayName("josh technology")).toBe("Josh Technology");
    expect(displayName("eBay")).toBe("eBay");
  });
});

describe("company aliases", () => {
  it("point at a company that exists, and never chain", () => {
    const slugs = new Set(
      (JSON.parse(fs.readFileSync("src/data/companies/index.json", "utf8")).companies as { slug: string }[]).map((c) => c.slug),
    );
    for (const [from, to] of Object.entries(COMPANY_ALIASES)) {
      expect(slugs.has(to), `${from} -> ${to}`).toBe(true);
      expect(slugs.has(from), `${from} should have no page of its own`).toBe(false);
      expect(COMPANY_ALIASES[to]).toBeUndefined();
    }
  });
});
