import { describe, expect, it } from "vitest";
import { countSave, EMPTY_NUDGE, NUDGE, parseNudge, shouldNudge, snooze } from "./save-nudge";

const T = 1_000_000;

describe("save nudge", () => {
  it("counts saves as moments, ignoring bursts and the first seconds of a page", () => {
    let s = countSave(EMPTY_NUDGE, T + 500, T);
    expect(s.moments).toBe(0); // the page tidying its store on open
    s = countSave(s, T + 3_000, T);
    s = countSave(s, T + 4_000, T); // same burst
    expect(s.moments).toBe(1);
    s = countSave(s, T + 10_000, T);
    expect(s.moments).toBe(2);
    expect(shouldNudge(s, T + 10_000)).toBe(false);
    s = countSave(s, T + 20_000, T);
    expect(shouldNudge(s, T + 20_000)).toBe(true);
  });

  it("stays quiet while snoozed, then asks again", () => {
    const s = snooze({ moments: 5, lastAt: T, snoozedUntil: 0 }, T);
    expect(shouldNudge(s, T + 1)).toBe(false);
    expect(shouldNudge(s, T + NUDGE.snoozeMs)).toBe(true);
  });

  it("reads stored state defensively", () => {
    expect(parseNudge(null)).toEqual(EMPTY_NUDGE);
    expect(parseNudge("{bad")).toEqual(EMPTY_NUDGE);
    expect(parseNudge('{"moments":"x","lastAt":5}')).toEqual({ moments: 0, lastAt: 5, snoozedUntil: 0 });
  });
});
