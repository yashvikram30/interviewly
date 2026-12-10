import type { CompanyStoreState, CompanyStatus } from "./company-types";
import type { ScheduledReview } from "./striver-types";

export const EMPTY_COMPANIES: CompanyStoreState = { mode: "colors", statuses: {}, done: {}, reviews: [] };

const SLUG = /^[a-z0-9-]{1,120}$/;
const STATUSES: CompanyStatus[] = ["green", "yellow", "red"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ENTRIES = 10_000;

/** Validates stored company progress (from this device or from sync), dropping anything malformed. */
export function normalizeCompanies(raw: unknown): CompanyStoreState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  const statuses: CompanyStoreState["statuses"] = {};
  if (r.statuses && typeof r.statuses === "object") {
    for (const [slug, v] of Object.entries(r.statuses as Record<string, unknown>).slice(0, MAX_ENTRIES)) {
      const val = v as { status?: unknown; updatedAt?: unknown } | null;
      if (!SLUG.test(slug) || !val || !STATUSES.includes(val.status as CompanyStatus)) continue;
      statuses[slug] = {
        status: val.status as CompanyStatus,
        updatedAt: typeof val.updatedAt === "number" ? val.updatedAt : 0,
      };
    }
  }

  const done: CompanyStoreState["done"] = {};
  if (r.done && typeof r.done === "object") {
    for (const [slug, at] of Object.entries(r.done as Record<string, unknown>).slice(0, MAX_ENTRIES)) {
      if (SLUG.test(slug) && typeof at === "number" && Number.isFinite(at)) done[slug] = at;
    }
  }

  const reviews: ScheduledReview[] = [];
  if (Array.isArray(r.reviews)) {
    for (const item of r.reviews.slice(0, MAX_ENTRIES * 4)) {
      const v = item as Record<string, unknown> | null;
      if (
        !v ||
        !Number.isInteger(v.problemId) ||
        !STATUSES.includes(v.status as CompanyStatus) ||
        typeof v.dueDate !== "string" ||
        !DATE.test(v.dueDate) ||
        !Number.isInteger(v.stage)
      )
        continue;
      reviews.push({
        problemId: v.problemId as number,
        status: v.status as CompanyStatus,
        stage: v.stage as number,
        dueDate: v.dueDate,
        scheduledFor: typeof v.scheduledFor === "string" && DATE.test(v.scheduledFor) ? v.scheduledFor : v.dueDate,
        completed: v.completed === true,
        completedAt: typeof v.completedAt === "number" ? v.completedAt : undefined,
        days: Number.isInteger(v.days) && (v.days as number) >= 1 && (v.days as number) <= 3650 ? (v.days as number) : undefined,
      });
    }
  }

  return { mode: r.mode === "check" ? "check" : "colors", statuses, done, reviews };
}
