import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Replays the "Loaded your saved progress" reload loop: a store that rewrites itself on page load (the Striver
// sheet rescheduling overdue reviews) used to make every load pull the server copy again and reload.

class MemoryStorage {
  private m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, String(v));
  removeItem = (k: string) => void this.m.delete(k);
}

const UID = "user-1";
const KEY = "csplan.striver";
const OVERDUE = '{"reviews":"overdue"}';
const RESCHEDULED = '{"reviews":"rescheduled"}';

let server: Record<string, string>;
let puts: { key: string; value: string | null }[];

beforeEach(() => {
  server = { [KEY]: OVERDUE };
  puts = [];
  vi.stubGlobal("localStorage", new MemoryStorage());
  vi.stubGlobal("sessionStorage", new MemoryStorage());
  vi.stubGlobal("fetch", async (_url: string, init?: { method?: string; body?: string }) => {
    if (init?.method === "PUT") {
      const { key, value } = JSON.parse(init.body!) as { key: string; value: string | null };
      puts.push({ key, value });
      if (value !== null) server[key] = value;
      return { ok: true, json: async () => ({ ok: true }) };
    }
    return { ok: true, json: async () => ({ data: { ...server } }) };
  });
});
afterEach(() => vi.unstubAllGlobals());

/** One full page load: fresh modules, the page's own write lands before sync has started, then sync runs. */
async function pageLoad(): Promise<boolean> {
  vi.resetModules();
  const sync = await import("./sync-client");
  const { notifyPersist } = await import("./persist-bus");
  localStorage.setItem(KEY, RESCHEDULED); // what checkAndLevelMissedReviews does on mount
  notifyPersist(KEY);
  return sync.startSync(UID);
}

describe("sync after a reload", () => {
  it("reloads at most once when a store rewrites itself on load, and saves the rewrite", async () => {
    // This device has synced with the account before.
    localStorage.setItem("csplan.sync-uid", UID);
    localStorage.setItem(KEY, OVERDUE);

    expect(await pageLoad()).toBe(true); // first load: the account's copy wins and the page reloads
    expect(await pageLoad()).toBe(false); // after the reload: upload instead of pulling again
    expect(puts).toEqual([{ key: KEY, value: RESCHEDULED }]);
    expect(await pageLoad()).toBe(false); // and it stays settled
    expect(server[KEY]).toBe(RESCHEDULED);
  });
});
