import type { SyncKey } from "./sync-keys";

/**
 * Owner-only account numbers for the analytics page, built from two sources:
 * the `sync` rows (one per account per feature, with the time of its last save) and the signed-in page views.
 * Neither stores a sign-up date, so "joined" is the account's first signed-in page view still on record.
 */

/** What each synced store is called on the dashboard. Debug drafts count as part of Debug cases. */
export const FEATURE_LABELS: Record<SyncKey, string> = {
  "csplan.striver": "Striver sheet",
  "csplan.drill": "Daily drill",
  "csplan.companies": "Company sheets",
  "csplan.mc": "Machine coding",
  "csplan.debug": "Debug cases",
  "csplan.debug.drafts": "Debug cases",
  "csplan.v1": "CS course progress",
  "csplan.plan": "Study plan",
  "csplan.revise": "Revise",
  "csplan.cards": "Check-yourself reviews",
  "csplan.brain": "Notes",
  "csplan.clips": "Quick captures",
};

/** A sync row without its stored value, which can be megabytes. */
export type SyncMeta = { uid: string; key: string; updated: number; email?: string };

/** One account's signed-in page views, grouped in the database. */
export type SignedIn = {
  uid: string;
  name: string | null;
  email: string | null;
  first: Date;
  last: Date;
  views: number;
  owner: boolean;
};

export type Account = {
  uid: string;
  label: string;
  sub: string | null;
  /** First signed-in page view on record, or null when the account has only synced data. */
  joined: number | null;
  /** Latest save or signed-in page view. */
  last: number;
  views: number;
  features: string[];
};

export type FeatureUse = { label: string; users: number; active: number };

export type AccountsSummary = {
  total: number;
  joined: number;
  active: number;
  features: FeatureUse[];
  list: Account[];
};

/**
 * Every account except the owner's. "Active" means a save or a signed-in page view at or after `since`.
 * `isOwner` tells the owner apart by email, on top of the `owner` flag on page views.
 */
export function summarizeAccounts(
  rows: SyncMeta[],
  seen: SignedIn[],
  since: number,
  isOwner: (email: string | null | undefined) => boolean,
  limit = 50,
): AccountsSummary {
  const owners = new Set<string>();
  for (const s of seen) if (s.owner || isOwner(s.email)) owners.add(s.uid);
  for (const r of rows) if (isOwner(r.email)) owners.add(r.uid);

  type Draft = Omit<Account, "features"> & { features: Set<string>; named: boolean };
  const accounts = new Map<string, Draft>();
  const get = (uid: string) => {
    let a = accounts.get(uid);
    if (!a) {
      a = {
        uid,
        label: "Account " + uid.slice(-4),
        sub: null,
        joined: null,
        last: 0,
        views: 0,
        features: new Set(),
        named: false,
      };
      accounts.set(uid, a);
    }
    return a;
  };

  const features = new Map<string, { users: Set<string>; active: Set<string> }>();
  for (const r of rows) {
    if (owners.has(r.uid)) continue;
    const label = FEATURE_LABELS[r.key as SyncKey];
    if (!label) continue;
    const a = get(r.uid);
    a.features.add(label);
    a.last = Math.max(a.last, r.updated);
    if (r.email && !a.sub) a.sub = r.email;
    const f = features.get(label) ?? { users: new Set<string>(), active: new Set<string>() };
    f.users.add(r.uid);
    if (r.updated >= since) f.active.add(r.uid);
    features.set(label, f);
  }
  for (const s of seen) {
    if (owners.has(s.uid)) continue;
    const a = get(s.uid);
    a.joined = s.first.getTime();
    a.last = Math.max(a.last, s.last.getTime());
    a.views = s.views;
    if (s.email) a.sub = s.email;
    if (s.name) {
      a.label = s.name;
      a.named = true;
    }
  }

  const all: Account[] = [...accounts.values()].map(({ named, features, ...a }) =>
    // Without a name the email is the label, shown once.
    named || !a.sub
      ? { ...a, features: [...features].sort() }
      : { ...a, label: a.sub, sub: null, features: [...features].sort() },
  );
  return {
    total: all.length,
    joined: all.filter((a) => a.joined !== null && a.joined >= since).length,
    active: all.filter((a) => a.last >= since).length,
    features: [...features]
      .map(([label, f]) => ({ label, users: f.users.size, active: f.active.size }))
      .sort((a, b) => b.users - a.users || b.active - a.active || a.label.localeCompare(b.label)),
    list: all.sort((a, b) => b.last - a.last).slice(0, limit),
  };
}
