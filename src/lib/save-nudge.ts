/**
 * When to ask a signed-out visitor to sign in so their progress is kept. Every store write is a save; saves less
 * than `gapMs` apart count as one moment, and saves in the first `settleMs` of a page are ignored because pages
 * tidy their stores when they open. After `after` moments the prompt shows, until "Not now" snoozes it.
 * Kept per device in localStorage, outside the synced keys.
 */
export const NUDGE = {
  key: "csplan.nudge",
  after: 3,
  gapMs: 5_000,
  settleMs: 2_000,
  snoozeMs: 7 * 24 * 3_600_000,
} as const;

export type NudgeState = { moments: number; lastAt: number; snoozedUntil: number };

export const EMPTY_NUDGE: NudgeState = { moments: 0, lastAt: 0, snoozedUntil: 0 };

/** The state after one save at `now`, on a page that opened at `loadedAt`. */
export function countSave(s: NudgeState, now: number, loadedAt: number): NudgeState {
  if (now - loadedAt < NUDGE.settleMs || now - s.lastAt < NUDGE.gapMs) return s;
  return { ...s, moments: s.moments + 1, lastAt: now };
}

export const shouldNudge = (s: NudgeState, now: number) => s.moments >= NUDGE.after && now >= s.snoozedUntil;

export const snooze = (s: NudgeState, now: number): NudgeState => ({
  ...s,
  snoozedUntil: now + NUDGE.snoozeMs,
});

export function parseNudge(raw: string | null): NudgeState {
  try {
    const v = JSON.parse(raw ?? "") as Partial<NudgeState>;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
    return { moments: n(v.moments), lastAt: n(v.lastAt), snoozedUntil: n(v.snoozedUntil) };
  } catch {
    return EMPTY_NUDGE;
  }
}
