import { describe, expect, it } from "vitest";
import { normalizeCompanies } from "./company-normalize";
import { askedLabel, askedWithin, longDate, monthsBefore, problemKey } from "./company-types";

describe("askedLabel", () => {
  it("names one month, a range in one year, or a range across years", () => {
    expect(askedLabel("2026-10-01", "2026-10-20")).toBe("Oct 2026");
    expect(askedLabel("2026-09-20", "2026-10-20")).toBe("Sep–Oct 2026");
    expect(askedLabel("2025-12-06", "2026-01-06")).toBe("Dec 2025–Jan 2026");
  });
  it("says 'before' when the window has no start", () => {
    expect(askedLabel(null, "2026-04-20")).toBe("Before Apr 2026");
  });
  it("formats long dates", () => {
    expect(longDate("2026-10-20")).toBe("20 Oct 2026");
  });
});

describe("askedWithin", () => {
  it("counts a problem whose last window starts inside the period", () => {
    expect(askedWithin({ from: "2026-09-20" }, "2026-10-20", 1)).toBe(true);
    expect(askedWithin({ from: "2026-06-12" }, "2026-10-20", 3)).toBe(false);
    expect(askedWithin({ from: "2026-06-12" }, "2026-10-20", 6)).toBe(true);
    expect(askedWithin({ from: null }, "2026-10-20", 12)).toBe(false);
  });
  it("moves dates back by months", () => {
    expect(monthsBefore("2026-03-31", 1)).toBe("2026-02-28");
  });
});

describe("problemKey", () => {
  it("is stable, positive and differs between slugs", () => {
    expect(problemKey("two-sum")).toBe(problemKey("two-sum"));
    expect(problemKey("two-sum")).toBeGreaterThan(0);
    expect(problemKey("two-sum")).not.toBe(problemKey("3sum"));
  });
});

describe("normalizeCompanies", () => {
  it("keeps valid entries and drops the rest", () => {
    const s = normalizeCompanies({
      mode: "check",
      statuses: { "two-sum": { status: "yellow", updatedAt: 5 }, "BAD SLUG": { status: "green" }, x: { status: "blue" } },
      done: { "3sum": 10, "lru-cache": "yes" },
      reviews: [
        { problemId: 7, status: "yellow", stage: 0, dueDate: "2026-12-01", completed: false },
        { problemId: "7", status: "yellow", stage: 0, dueDate: "2026-12-01" },
        { problemId: 8, status: "red", stage: 1, dueDate: "tomorrow" },
      ],
    });
    expect(s.mode).toBe("check");
    expect(s.statuses).toEqual({ "two-sum": { status: "yellow", updatedAt: 5 } });
    expect(s.done).toEqual({ "3sum": 10 });
    expect(s.reviews).toHaveLength(1);
    expect(s.reviews[0].scheduledFor).toBe("2026-12-01");
  });
  it("defaults to the colour mode and empty progress", () => {
    expect(normalizeCompanies(null)).toEqual({ mode: "colors", statuses: {}, done: {}, reviews: [] });
  });
});
