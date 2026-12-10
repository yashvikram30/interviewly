"use client";
import { EMPTY_COMPANIES, normalizeCompanies } from "./company-normalize";
import { problemKey, type CompanyMode, type CompanyStatus } from "./company-types";
import { createLocalStore, useLocalStore } from "./local-store";
import {
  ensureFollowUpReview,
  rescheduleMissedReviews,
  toDateString,
  updateReviewsOnStatusChange,
} from "./striver-schedule";

const store = createLocalStore("csplan.companies", EMPTY_COMPANIES, normalizeCompanies);
export const useCompanies = () => useLocalStore(store);

export function setCompanyMode(mode: CompanyMode) {
  store.set({ ...store.get(), mode });
}

/**
 * Marks a problem green, yellow or red (null clears it), with the same reviews as the Striver sheet: yellow and
 * red get a fresh schedule, green keeps what is queued. Answering a review that is due completes it.
 */
export function setCompanyStatus(slug: string, status: CompanyStatus | null) {
  const cur = store.get();
  const id = problemKey(slug);
  const now = new Date();
  const today = toDateString(now);
  const before = cur.statuses[slug]?.status ?? null;
  const due = cur.reviews.some((r) => r.problemId === id && !r.completed && r.dueDate <= today);
  if (before === status && !due) return;

  const { [slug]: _old, ...rest } = cur.statuses;
  void _old;
  const statuses = status ? { ...rest, [slug]: { status, updatedAt: now.getTime() } } : rest;

  let reviews = updateReviewsOnStatusChange(cur.reviews, id, status ?? "unattempted", now);
  let completed = false;
  reviews = reviews.map((r) => {
    if (r.problemId === id && !r.completed && r.dueDate <= today) {
      completed = true;
      return { ...r, completed: true, completedAt: now.getTime() };
    }
    return r;
  });
  if (completed && status) reviews = ensureFollowUpReview(reviews, id, status, now);
  store.set({ ...cur, statuses, reviews });
}

export function toggleCompanyDone(slug: string) {
  const cur = store.get();
  const { [slug]: was, ...rest } = cur.done;
  store.set({ ...cur, done: was ? rest : { ...rest, [slug]: Date.now() } });
}

/** Moves reviews missed while away to the next quiet days, like the Striver sheet does. */
export function levelMissedCompanyReviews() {
  const cur = store.get();
  const { reviews, rescheduledCount } = rescheduleMissedReviews(cur.reviews, toDateString(new Date()));
  if (rescheduledCount > 0) store.set({ ...cur, reviews });
}
