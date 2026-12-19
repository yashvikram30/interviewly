import { describe, expect, it } from "vitest";
import { summarizeAccounts, type SignedIn, type SyncMeta } from "./accounts";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 20);
const SINCE = NOW - 7 * DAY;
const owner = (e: string | null | undefined) => e === "me@example.com";

const rows: SyncMeta[] = [
  { uid: "u1", key: "csplan.striver", updated: NOW - DAY, email: "ada@example.com" },
  { uid: "u1", key: "csplan.debug", updated: NOW - 30 * DAY },
  { uid: "u1", key: "csplan.debug.drafts", updated: NOW - 2 * DAY },
  { uid: "u2", key: "csplan.striver", updated: NOW - 40 * DAY, email: "old@example.com" },
  { uid: "me", key: "csplan.striver", updated: NOW, email: "me@example.com" },
  { uid: "u3", key: "unknown.key", updated: NOW },
];
const seen: SignedIn[] = [
  {
    uid: "u1",
    name: "Ada",
    email: "ada@example.com",
    first: new Date(NOW - 3 * DAY),
    last: new Date(NOW - DAY),
    views: 12,
    owner: false,
  },
  {
    uid: "u4",
    name: null,
    email: "new@example.com",
    first: new Date(NOW - 50 * DAY),
    last: new Date(NOW - 45 * DAY),
    views: 2,
    owner: false,
  },
  {
    uid: "owner-2",
    name: "Me",
    email: "other@example.com",
    first: new Date(NOW),
    last: new Date(NOW),
    views: 1,
    owner: true,
  },
];
const a = summarizeAccounts(rows, seen, SINCE, owner);

describe("summarizeAccounts", () => {
  it("counts accounts, joins and activity, leaving the owner out", () => {
    // u3 only has a key the dashboard does not know, so it is not counted.
    expect(a.list.map((x) => x.uid)).toEqual(["u1", "u2", "u4"]);
    expect(a.total).toBe(3);
    expect(a.joined).toBe(1);
    expect(a.active).toBe(1);
  });

  it("merges debug drafts into Debug cases and counts active savers", () => {
    expect(a.features).toEqual([
      { label: "Striver sheet", users: 2, active: 1 },
      { label: "Debug cases", users: 1, active: 1 },
    ]);
    expect(a.list[0].features).toEqual(["Debug cases", "Striver sheet"]);
  });

  it("labels by name, else by email, and keeps the join date from page views", () => {
    expect(a.list[0]).toMatchObject({
      label: "Ada",
      sub: "ada@example.com",
      views: 12,
      joined: NOW - 3 * DAY,
    });
    expect(a.list.find((x) => x.uid === "u2")).toMatchObject({
      label: "old@example.com",
      sub: null,
      joined: null,
    });
    expect(a.list.find((x) => x.uid === "u4")).toMatchObject({ label: "new@example.com", sub: null });
  });
});
