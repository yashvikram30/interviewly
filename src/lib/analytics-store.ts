import { summarizeAccounts, type AccountsSummary, type SignedIn, type SyncMeta } from "./accounts";
import { summarize, totals, type Summary, type Totals } from "./analytics";
import { syncRows, visits } from "./mongo";
import { isOwnerEmail } from "./owner";

/** Hard stop so a very busy quarter cannot pull the whole collection into memory. */
export const MAX_ROWS = 100_000;

export type Report = {
  summary: Summary;
  /** The same length of time just before this range, for the change on each total. */
  prev: Totals;
  accounts: AccountsSummary;
  returning: number;
  truncated: boolean;
  now: number;
};

/** The dashboard's numbers for the last `ms` milliseconds, leaving out the owner's own visits. */
export async function loadReport(ms: number): Promise<Report> {
  const now = Date.now();
  const since = now - ms;
  const col = await visits();
  const notOwner = { owner: { $ne: true } };
  const [rows, before, accounts] = await Promise.all([
    col
      .find({ ts: { $gte: new Date(since) }, ...notOwner }, { projection: { _id: 0 } })
      .sort({ ts: -1 })
      .limit(MAX_ROWS)
      .toArray(),
    col
      .find(
        { ts: { $gte: new Date(since - ms), $lt: new Date(since) }, ...notOwner },
        { projection: { _id: 0, vid: 1, sid: 1 } },
      )
      .limit(MAX_ROWS)
      .toArray(),
    loadAccounts(since),
  ]);
  const ids = [...new Set(rows.map((r) => r.vid))];
  // Visitors seen in the range who had already been here before it began.
  const returning = ids.length
    ? (await col.distinct("vid", { vid: { $in: ids }, ts: { $lt: new Date(since) } })).length
    : 0;
  return {
    summary: summarize(rows, since, now),
    prev: totals(before),
    accounts,
    returning,
    truncated: rows.length >= MAX_ROWS,
    now,
  };
}

async function loadAccounts(since: number): Promise<AccountsSummary> {
  const [sync, col] = await Promise.all([syncRows(), visits()]);
  const [rows, seen] = await Promise.all([
    sync.find({}, { projection: { _id: 0, uid: 1, key: 1, updated: 1, email: 1 } }).toArray() as Promise<
      SyncMeta[]
    >,
    col
      .aggregate<SignedIn & { _id: string }>([
        { $match: { uid: { $ne: null } } },
        {
          $group: {
            _id: "$uid",
            name: { $last: "$name" },
            email: { $last: "$email" },
            first: { $min: "$ts" },
            last: { $max: "$ts" },
            views: { $sum: 1 },
            owner: { $max: "$owner" },
          },
        },
      ])
      .toArray(),
  ]);
  return summarizeAccounts(
    rows,
    seen.map(({ _id, ...s }) => ({ ...s, uid: _id, owner: s.owner === true })),
    since,
    isOwnerEmail,
  );
}
