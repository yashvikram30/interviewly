"use client";
import { useEffect, useMemo, useState } from "react";
import {
  levelMissedCompanyReviews,
  setCompanyMode,
  setCompanyStatus,
  toggleCompanyDone,
  useCompanies,
} from "@/lib/company-store";
import {
  DIFFICULTY_LABEL,
  WHEN_OPTIONS,
  askedLabel,
  askedWithin,
  leetcodeUrl,
  problemKey,
  type CompanyProblem,
  type CompanyStatus,
  type Difficulty,
} from "@/lib/company-types";
import { useHydrated } from "@/lib/plan-store";
import { toDateString } from "@/lib/striver-schedule";
import type { ProblemStatus } from "@/lib/striver-types";
import { SelectMenu } from "../striver/select-menu";
import { StatusMenu } from "../striver/status-menu";
import { TopicMenu } from "../striver/topic-menu";

const PAGE = 100;
const pct = (n: number, total: number) => (total ? (n / total) * 100 : 0);
const DIFF_CLASS: Record<Difficulty, string> = { E: "diff-easy", M: "diff-medium", H: "diff-hard" };
const DIFF_ORDER: Record<Difficulty, number> = { E: 0, M: 1, H: 2 };

const SORTS = [
  { value: "freq", label: "Most asked first" },
  { value: "recent", label: "Most recent first" },
  { value: "easy", label: "Easiest first" },
  { value: "hard", label: "Hardest first" },
];

type Sort = "freq" | "recent" | "easy" | "hard";

/**
 * The company list as a tracker: filters like a plain list (when asked, difficulty, topic, status, search), and
 * two ways to track: the Striver colours with scheduled reviews, or plain checkmarks.
 */
export function CompanyTracker({
  company,
  problems,
  asOf,
}: {
  company: string;
  problems: CompanyProblem[];
  asOf: string;
}) {
  const store = useCompanies();
  const hydrated = useHydrated();
  const today = hydrated ? toDateString(new Date()) : "";
  const mode = hydrated ? store.mode : "colors";

  const [query, setQuery] = useState("");
  const [when, setWhen] = useState("all");
  const [diff, setDiff] = useState("all");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<Sort>("freq");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    levelMissedCompanyReviews();
  }, []);

  const colourOf = (slug: string): ProblemStatus => store.statuses[slug]?.status ?? "unattempted";
  const isDone = (slug: string) => Boolean(store.done[slug]);

  // The next unfinished review of each problem on this page.
  const nextReview = useMemo(() => {
    const keys = new Map(problems.map((p) => [problemKey(p.slug), p.slug]));
    const next = new Map<string, string>();
    for (const r of store.reviews) {
      const slug = keys.get(r.problemId);
      if (!slug || r.completed) continue;
      const cur = next.get(slug);
      if (!cur || r.dueDate < cur) next.set(slug, r.dueDate);
    }
    return next;
  }, [problems, store.reviews]);

  const due = useMemo(
    () => (today ? problems.filter((p) => (nextReview.get(p.slug) ?? "9999") <= today) : []),
    [problems, nextReview, today],
  );

  const counts = useMemo(() => {
    const c = { green: 0, yellow: 0, red: 0, unattempted: 0, done: 0 };
    for (const p of problems) {
      c[store.statuses[p.slug]?.status ?? "unattempted"]++;
      if (store.done[p.slug]) c.done++;
    }
    return c;
  }, [problems, store.statuses, store.done]);

  // Everything but the status filter, so the legend counts stay put while you click through them.
  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    const months = WHEN_OPTIONS.find((o) => o.value === when)?.months;
    return problems.filter(
      (p) =>
        (!q || p.title.toLowerCase().includes(q)) &&
        (months === undefined || askedWithin(p, asOf, months)) &&
        (diff === "all" || p.difficulty === diff) &&
        (topic === "all" || p.topics.includes(topic)),
    );
  }, [problems, query, when, diff, topic, asOf]);

  const visible = useMemo(() => {
    const list = base.filter((p) => {
      if (status === "all") return true;
      if (mode === "check") return status === "done" ? isDone(p.slug) : !isDone(p.slug);
      return colourOf(p.slug) === status;
    });
    const recency = (p: CompanyProblem) => p.from ?? "";
    const order: Record<Sort, (a: CompanyProblem, b: CompanyProblem) => number> = {
      freq: (a, b) => b.freq - a.freq || recency(b).localeCompare(recency(a)),
      recent: (a, b) => recency(b).localeCompare(recency(a)) || b.to.localeCompare(a.to) || b.freq - a.freq,
      easy: (a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty] || b.freq - a.freq,
      hard: (a, b) => DIFF_ORDER[b.difficulty] - DIFF_ORDER[a.difficulty] || b.freq - a.freq,
    };
    return [...list].sort(order[sort]);
    // colourOf and isDone read the store, which is already a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, status, mode, sort, store]);

  const topicOptions = useMemo(() => {
    const t = new Map<string, number>();
    for (const p of problems) for (const x of p.topics) t.set(x, (t.get(x) ?? 0) + 1);
    return [...t.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, label: value, count }));
  }, [problems]);

  const whenOptions = WHEN_OPTIONS.map((o) => ({
    value: o.value,
    label: o.label,
    count: problems.filter((p) => askedWithin(p, asOf, o.months)).length,
  }));
  const diffOptions = (["E", "M", "H"] as const).map((d) => ({
    value: d,
    label: DIFFICULTY_LABEL[d],
    count: problems.filter((p) => p.difficulty === d).length,
  }));

  const filtering = query !== "" || when !== "all" || diff !== "all" || topic !== "all" || status !== "all";
  const clear = () => {
    setQuery("");
    setWhen("all");
    setDiff("all");
    setTopic("all");
    setStatus("all");
  };

  function switchMode(next: "colors" | "check") {
    if (next === mode) return;
    setStatus("all");
    setCompanyMode(next);
  }

  function choose(slug: string, s: ProblemStatus) {
    setCompanyStatus(slug, s === "unattempted" ? null : (s as CompanyStatus));
  }

  const total = problems.length;
  const attempted = counts.green + counts.yellow + counts.red;

  return (
    <div className="striver-page co-tracker">
      <div className="co-mode">
        <span className="co-mode-label" id="co-mode-label">
          Track with
        </span>
        <div className="striver-segmented co-seg" role="group" aria-labelledby="co-mode-label">
          <button
            type="button"
            className={"striver-seg" + (mode === "colors" ? " is-on" : "")}
            aria-pressed={mode === "colors"}
            onClick={() => switchMode("colors")}
          >
            Green, yellow, red
          </button>
          <button
            type="button"
            className={"striver-seg" + (mode === "check" ? " is-on" : "")}
            aria-pressed={mode === "check"}
            onClick={() => switchMode("check")}
          >
            Checkmarks
          </button>
        </div>
        <p className="co-mode-hint">
          {mode === "colors"
            ? "Mark how each problem went. A hint brings it back at 7, 28 and 56 days, a struggle at 7, 14, 28 and 56."
            : "Tick a problem once you have solved it. No reviews."}{" "}
          Your marks follow the problem to every company that asks it.
        </p>
      </div>

      <section className="striver-overview" aria-label="Progress">
        <div className="striver-overview-top">
          <div className="striver-overview-num">
            <b>{mode === "colors" ? attempted : counts.done}</b>
            <span>
              of {total} {mode === "colors" ? "attempted" : "done"}
            </span>
          </div>
          <div className="striver-legend">
            {(mode === "colors"
              ? ([
                  ["green", "Mastered", counts.green],
                  ["yellow", "Needed a hint", counts.yellow],
                  ["red", "Struggled", counts.red],
                  ["unattempted", "Not started", counts.unattempted],
                ] as const)
              : ([
                  ["done", "Done", counts.done],
                  ["todo", "To do", total - counts.done],
                ] as const)
            ).map(([key, label, n]) => (
              <button
                key={key}
                type="button"
                className={"striver-legend-item" + (status === key ? " is-on" : "")}
                aria-pressed={status === key}
                onClick={() => setStatus(status === key ? "all" : key)}
              >
                <i
                  className={"dot dot-" + (key === "done" ? "green" : key === "todo" ? "unattempted" : key)}
                  aria-hidden="true"
                />
                {label} <b>{n}</b>
              </button>
            ))}
          </div>
        </div>
        {mode === "colors" ? (
          <div
            className="striver-meter"
            role="img"
            aria-label={`${counts.green} mastered, ${counts.yellow} needed a hint, ${counts.red} struggled, ${counts.unattempted} not started`}
          >
            <i className="dot-green" style={{ width: `${pct(counts.green, total)}%` }} />
            <i className="dot-yellow" style={{ width: `${pct(counts.yellow, total)}%` }} />
            <i className="dot-red" style={{ width: `${pct(counts.red, total)}%` }} />
          </div>
        ) : (
          <div className="striver-meter" role="img" aria-label={`${counts.done} of ${total} done`}>
            <i className="dot-green" style={{ width: `${pct(counts.done, total)}%` }} />
          </div>
        )}
      </section>

      {mode === "colors" && due.length > 0 && (
        <section className="striver-due" aria-label="Due for review">
          <div className="striver-due-head">
            <h2>
              <span className="striver-due-badge">{due.length}</span> Due for review
            </h2>
            <p>Solve it again, then say how it went. That sets the next review.</p>
          </div>
          <ul className="striver-due-list">
            {due.map((p) => (
              <li key={p.slug} className="striver-due-item">
                <div className="striver-due-info">
                  <a className="striver-due-title" href={leetcodeUrl(p.slug)} target="_blank" rel="noreferrer">
                    {p.title} <span aria-hidden="true">↗</span>
                  </a>
                  <small>
                    {DIFFICULTY_LABEL[p.difficulty]}
                    {p.topics.length ? ` · ${p.topics.slice(0, 2).join(", ")}` : ""}
                  </small>
                </div>
                <div className="striver-due-actions" role="group" aria-label={`How did ${p.title} go?`}>
                  <button type="button" className="striver-answer is-green" onClick={() => choose(p.slug, "green")}>
                    Mastered
                  </button>
                  <button type="button" className="striver-answer is-yellow" onClick={() => choose(p.slug, "yellow")}>
                    Needed a hint
                  </button>
                  <button type="button" className="striver-answer is-red" onClick={() => choose(p.slug, "red")}>
                    Struggled
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="striver-bar co-bar">
        <input
          type="search"
          className="striver-search"
          placeholder={`Search ${total} problems…`}
          aria-label={`Search ${company} problems`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
        />
        <TopicMenu
          value={when}
          total={total}
          options={whenOptions}
          onChange={(v) => {
            setWhen(v);
            setLimit(PAGE);
          }}
          allLabel="Any time"
          label="Asked within"
        />
        <TopicMenu
          value={diff}
          total={total}
          options={diffOptions}
          onChange={(v) => {
            setDiff(v);
            setLimit(PAGE);
          }}
          allLabel="All levels"
          label="Difficulty"
        />
        <TopicMenu
          value={topic}
          total={total}
          options={topicOptions}
          onChange={(v) => {
            setTopic(v);
            setLimit(PAGE);
          }}
        />
        <div className="co-sort">
          <SelectMenu id="co-sort" label="Sort" value={sort} options={SORTS} onChange={(v) => setSort(v as Sort)} />
        </div>
      </div>

      <div className="co-count-row">
        <p className="co-count" role="status">
          {visible.length === total ? `${total} problems` : `${visible.length} of ${total} problems`}
        </p>
        {filtering && (
          <button type="button" className="striver-linkbtn" onClick={clear}>
            Clear filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="striver-empty">No problems match. Try a different search or clear the filters.</p>
      ) : (
        <div className="striver-table-wrap co-table-wrap">
          <table className="striver-table co-table">
            <thead>
              <tr>
                <th className="c-classify">{mode === "colors" ? "How it went" : <span className="sr-only">Done</span>}</th>
                <th className="c-problem">Problem</th>
                <th className="co-c-when">Last asked</th>
                <th className="co-c-freq">How often</th>
                {mode === "colors" && <th className="c-schedule">Next review</th>}
              </tr>
            </thead>
            <tbody>
              {visible.slice(0, limit).map((p) => {
                const next = nextReview.get(p.slug);
                return (
                  <tr key={p.slug} className={mode === "check" && isDone(p.slug) ? "co-is-done" : undefined}>
                    <td className="c-classify">
                      {mode === "colors" ? (
                        <StatusMenu value={colourOf(p.slug)} label={p.title} onChange={(s) => choose(p.slug, s)} />
                      ) : (
                        <input
                          type="checkbox"
                          className="co-check"
                          checked={isDone(p.slug)}
                          onChange={() => toggleCompanyDone(p.slug)}
                          aria-label={`Done: ${p.title}`}
                        />
                      )}
                    </td>
                    <td className="c-problem">
                      <a className="problem-title-link" href={leetcodeUrl(p.slug)} target="_blank" rel="noreferrer">
                        {p.title}
                      </a>
                      <div className="problem-tags">
                        <span className={"problem-diff-pill " + DIFF_CLASS[p.difficulty]}>
                          {DIFFICULTY_LABEL[p.difficulty]}
                        </span>
                        {p.topics.slice(0, 3).map((t) => (
                          <span key={t} className="co-topic">
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="co-c-when">
                      <span className="co-when">{askedLabel(p.from, p.to)}</span>
                      {p.years.length > 0 && <small className="co-years">{p.years.join(" · ")}</small>}
                    </td>
                    <td className="co-c-freq">
                      {p.freq > 0 ? (
                        <span className="co-freq" title={`${Math.round(p.freq)} out of 100`}>
                          <i style={{ width: `${Math.max(4, p.freq)}%` }} />
                          <span className="sr-only">{Math.round(p.freq)} out of 100</span>
                        </span>
                      ) : (
                        <span className="co-freq-none" title="Not in the latest full list">
                          –
                        </span>
                      )}
                    </td>
                    {mode === "colors" && (
                      <td className="c-schedule">
                        {next ? (
                          <span className={"sched-badge" + (today && next <= today ? " is-due" : "")}>
                            {today && next <= today ? "Due" : next}
                          </span>
                        ) : (
                          <span className="co-none">–</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {visible.length > limit && (
        <div className="co-more">
          <button type="button" className="striver-btn" onClick={() => setLimit((n) => n + PAGE)}>
            Show {Math.min(PAGE, visible.length - limit)} more
          </button>
        </div>
      )}
    </div>
  );
}
