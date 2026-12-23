# Technical decisions

A running record of the technical decisions in this codebase: what was chosen, why, what was turned down, and where
it lives. It is updated whenever a decision is made or changed. The **Changelog** at the bottom shows what moved.

Tags: **[built]** in the code now, **[planned]** agreed but not built, **[open]** not decided.

Context in one paragraph: Rebase is a platform of separate offerings on one Next.js 16 app. **Learn** is the 16-week
course; **Debug** is AI-enabled debugging-interview practice. User data is MongoDB; progress is local-first and
synced for signed-in users.

---

## 1. Application structure

- **[built] One thin root layout plus route groups.** `src/app/layout.tsx` holds only `<html>`, fonts, the theme
  script, global CSS, the page-view tracker, `SyncManager` and the toaster. Each offering brings its own shell in a
  group: `(learn)`, `(debug)`, `(account)` (Profile, Settings) and `(workbench)` (the full-window editor). `signin`
  and `analytics` stay at the top level as standalone screens. URLs are unchanged, since groups are not in the path.
  - Rejected: several root layouts. Navigating between them is a full page reload, and a 404 then needs the
    experimental `global-not-found` setting.
  - The root layout no longer loads the curriculum. Only `(learn)/layout.tsx` does, so Debug and account pages carry
    none of the course data.
- **[built] The platform home is `/`, a marketing page with its own top bar (`SiteHeader`).** It is the only page
  that pitches Rebase: a hero that asks the visitor to judge a real agent patch (`PatchReview`, built from the
  `account-lost-update` case), a continue block for returning visitors, counts read from the content, one row each
  for Learn and Debug, a course map and a footer.
- **[built] Inside the app, one sidebar is the only navigation (`AppSidebar`), and it is a drawer on every screen
  size.** It lists both products and their pages (Learn: Today, Course, Revise, Notes, Schedule; Debug: Cases,
  Random round), shows the course outline under Course on course pages, and keeps search, focus mode, theme and
  account at the bottom. The slim top bar (`MobileBar`) now shows everywhere: brand on the left, account menu and the
  hamburger on the right. The hamburger opens the sidebar from the right edge over a blurred scrim; it closes on
  navigation or Esc. `AppShell` (Learn) and `BareShell` (Debug, account) both use it. The drawer CSS is the last
  block of `theme.css`.
  - Chosen over a permanent sidebar after trying both with a switch: the content and the "On this page" column get
    about 280px more width, at the cost of one extra click to reach the course outline.
  - Rejected: header tabs for Learn and Debug with a second row of page links (three navigation surfaces and 100px
    of header for a two-product app), and a dropdown switcher (it hid the choice).
- **[built] Learn has no landing page of its own.** "Start the course" on the home page goes to the course overview
  (`/plan`), which leads with "Pick your start date". `/learn` is the Today dashboard, or a short "not started yet"
  state with the same actions. Picking a date no longer forces sign-in; guests keep the plan in this browser.
- **[built] A product registry** (`src/lib/products.ts`: id, name, href, tagline, hub copy and modes) feeds the home
  page and is the single list of offerings. Adding an offering is a route group plus one entry.
- **[built] Two shell components.** `AppShell` (Learn: sidebar, search, focus mode, quick capture) and `BareShell`
  (Debug and account pages: header only). `BareShell` sets `data-bare` and `data-product` so CSS can target it.
- **[built] Debug theming is scoped, not global.** Debug's palette and heading font are CSS custom properties under
  `.shell[data-product="debug"]` and `.wb`, with separate light and dark blocks (the app's theme uses both a
  `data-theme` attribute and a `prefers-color-scheme` media query, so Debug mirrors both). Learn and the account
  pages are untouched. Specificity is raised (`[data-bare]` plus `[data-product]`) so Debug rules beat the base theme
  regardless of stylesheet order.
- **[built] Next.js 16 constraints that shaped the code:**
  - `cacheComponents` is on, so a client component must not read time during prerender. The workbench's clock and
    start time use `useSyncExternalStore` with a server snapshot of 0, and a per-instance clock created lazily. A
    `useState(() => Date.now())` initialiser failed the production build.
  - The React compiler's purity lint rejects `Date.now()` in render and in handlers. A module-level `nowMs()` helper
    reads the clock outside the component.
  - Route params are async (`PageProps<"/route">`), and typed routes come from `next typegen`. Stale generated types
    in `.next/dev/types` must be cleared after moving routes.
  - Route handlers use POST (never cached), and `maxDuration` is set on the model-calling routes.
- **[built] Only the first two weeks of lesson pages are prerendered** (`PRERENDER_WEEKS` in `src/lib/day-steps.ts`,
  used by `generateStaticParams` for `/day/[n]/[d]` and `/day/[n]/[d]/[step]`). Prerendering every day left about
  234 MB of server output per build (about 173 MB for `/day`: roughly 320 step pages and 64 day pages at about
  170 KB of HTML each, plus RSC and segment files), and Vercel keeps a copy for every deployment, which added up to
  about 4.9 GB. With two weeks prerendered the output is about 87 MB (`/day` 22 MB). Later days render on first
  visit and are then cached. Deployment retention in Vercel should also be set to a short window.

## 1a. Visual design

- **[built] Tokens live in `globals.css`;** every colour and font goes through them, and the old names (`--hot`,
  `--plum`, `--amber`, `--display`) are kept as aliases so older rules pick up new values. Debug no longer has its own
  palette or typeface; it derives its diff colours from the shared tokens.
- **[built] Look: warm white, one bright orange, pressable buttons.** Bricolage Grotesque for headings, DM Sans for
  text and UI, DM Mono for code. Buttons have a solid bottom edge that shrinks when pressed. Text on orange is dark
  ink, because white on this orange fails contrast (about 2.9:1). Green and red mean pass and fail only.
  - Rejected after side-by-side comparison: a neutral "quiet tool" look (Geist, indigo) and a "textbook" look
    (Source Serif, teal). Earlier rejected by the user: plum and mustard with Fraunces, and IBM Plex with cobalt.

## 2. Content pipeline (the scenario library)

- **[built] Source and build.** One JSON file per scenario in `data/debug/`. `npm run debug:build`
  (`scripts/build-debug.ts`) validates every file with zod (`src/lib/debug-types.ts`) and writes the committed
  `src/data/debug.json`. A drift test fails if they disagree. The file name must equal the scenario id.
- **[built] A fix is a full replacement of files** (path to new source), not a diff. It overlays on the buggy files,
  so applying and testing it is trivial. Diffs for display are computed later.
- **[built] Scenario record:** id, title, domain, a hidden concept sentence, concept tags, difficulty 1 to 3,
  symptom, buggy files, one failing test, a regression suite, root cause, correct fix, wrong fixes with why each is
  wrong, optional recorded agent session (`correct`, `subtle-wrong`, `confident-wrong`) and grading questions.
- **[built] A three-way check runs in the test suite** (`scripts/debug.test.ts`), spawning `python3 -m unittest`
  in a temp directory for each case: the buggy code fails the failing test; the correct fix passes both suites;
  each wrong fix passes the failing test and fails the regression suite. The regression suite need not pass on the
  buggy code, because some of its cases crash by design. This is what makes a "tempting but wrong" fix real: when I
  wrote one that was actually correct, the check failed and I reworked the scenario.
- **[built] The check runs the machine's `python3` (3.9) but production runs Python 3.12 (Pyodide),** so scenario code
  avoids `match` and `X | Y` types, and the concurrency cases were also run in the browser.
- **[built] Files are flat modules,** not packages, so the worker writes one directory and imports stay simple.
- **[built] Concurrency cases use a cooperative scheduler** (`sched.py`: `yield_control` via `types.coroutine`,
  `Lock`, `run_all` that steps coroutines round-robin and raises `Deadlock` after a turn limit). `asyncio.run` does
  not work in Pyodide, and a scheduler makes every interleaving deterministic, so the tests are not flaky.
- **[built] Cases imitate how real rounds present bugs.** Reports read like tickets or an interviewer's prompt, not a
  pre-isolated function call (some cases carry two tickets, as Retool-style rounds do). Bug types follow what
  candidates report from Meta's AI-enabled round, Stripe's bug squash and similar: a step limit hiding a missing
  visited set, money rounded to whole dollars, cursor pagination that drops rows, string flags parsed with bool(),
  late-binding closures, path traversal, removing from a list while iterating it, integer division, time zones.
- **[built] Every case has a recorded agent session** for review mode. About a quarter are sound fixes (the agent
  runs both suites) and the rest stop at the first green test, so a reviewer cannot score well by always rejecting.
  A test checks that the agent's final patch passes both suites exactly when the session's kind is `correct`.
- **[built] Multi-bug cases.** Seven cases (`*-three-bugs`) put three independent bugs in one small module, with
  one failing test per bug, so the workbench shows "0 of 3 passed" and the candidate has to work through them one at
  a time, as in the CoderPad rounds candidates describe (a codebase that starts with several failing tests, where
  fixing one often exposes the next). The wrong fix for each fixes every failing test but breaks a regression test,
  and an agent session that fixes only two of three and explains the third away is one of the recorded patterns.
  The three-way check in `scripts/debug.test.ts` is unchanged, and each case was also checked to fail every one of
  its three tests on the buggy code.
- **[built] Difficulty rubric** (`difficulty` 1 to 3, shown as Easy, Medium, Hard). Easy: one idea, one or two small
  files, the cause is findable by reading the code or the test. Medium: tracing state across files, domain
  knowledge (timezones, rounding, pagination, caches) or several independent bugs. Hard: interleavings or timing
  across components (races, deadlocks, rate limits, event time), where the obvious fix passes the visible test. The
  42 cases are 16 easy, 21 medium and 5 hard; 15 were re-rated down in October 2026 (for example the string-flag,
  late-binding and paginator cases to easy, and keyset pagination, LRU and the aliasing repository to medium).
- **[built] Concept tags map to course days** (`src/data/debug-concepts.ts`). Each link names a slot
  (`main`, `engineering`, `dsa`). A test checks that every day exists and that the slot has a title. DSA links are
  dropped while `DSA_ENABLED` is false, and a concept left with no visible link is omitted, so no one is sent to a
  page they cannot open.
- **[open] Real threads, sockets and `fork`** cannot run in the browser. Cases needing them are read-and-reason only,
  or wait for a server-side sandbox (E2B, Modal or Judge0).

## 3. The answer-key boundary

- **[built] `rootCause`, `correctFix`, `wrongFixes` and `grading` never go to the browser by default.** Pages use
  `toPublic` (review) or `toWorkbench` (workbench), which pick only safe fields (`src/lib/debug.ts`). The review page
  fetches the key with a server action (`revealAnswer`) after the user commits to a verdict. The workbench payload
  also leaves out the recorded agent session, because its patch is a hint.
- **[built] The regression suite is in the payload** (it has to run in the browser) but the UI never shows its code.
  A curious user can read it in the page data, which is acceptable for self-practice.
- **[built] The assistant never sees the key.** Only the post-round reviewer does.

## 4. In-browser sandbox

- **[built] Pyodide 0.27.7 from jsDelivr in a classic Web Worker** (`public/debug/pyodide-worker.js`). No server, no
  abuse surface, and `unittest` works. The app sets no CSP, so the CDN needs no changes.
- **[built] Worker protocol.** Request `{id, files, suite}` runs a unittest suite; `{id, kind: "exec", files, code}`
  runs a snippet. Response `{id, ok, output}`, plus a one-off `{ready: true}`. Each run writes files to
  `/work/<id>`, adds it to `sys.path`, removes the user's modules from `sys.modules` before and after, and deletes
  the files.
- **[built] Runaway code is killed with `worker.terminate()`** after 60 s for the first (cold, includes the Pyodide
  download) run and 8 s afterwards, then a fresh worker starts on the next run. Rejected: interrupting through
  `SharedArrayBuffer`, which needs COOP/COEP headers and would break cross-origin embeds.
- **[built] Runs are serialised through a promise queue** so one run's timeout cannot kill another run.
- **[built] REPL semantics for the terminal.** The code is parsed with `ast`; a final expression statement is
  evaluated and printed with `repr`. Names persist in one namespace until the file set changes (the session key is
  the JSON of the files), when it is rebuilt with `from <module> import *` for each non-test module. Syntax errors
  print with `format_exception_only`; runtime errors drop the runner's own traceback frame. An earlier version ran
  each command fresh with `eval`-then-`exec`, which chained a misleading SyntaxError into every traceback.
- **[built] Test output is parsed from `unittest -v`** (`src/lib/unittest-report.ts`) into per-test pass, fail,
  error and skip lines, with the raw output kept behind a disclosure.

## 5. Workbench and review UI

- **[built] CodeMirror 6, not Monaco.** It is much smaller, has no worker or CDN setup, and Python has no language
  server to make Monaco's extras worthwhile. The editor is created once; each file keeps its own `EditorState` in a
  map (undo history and cursor survive tab switches); external changes (reset, applied patch) dispatch a replace.
  Colours come from CSS variables so one highlight style serves light and dark. Python highlighting applies to
  `.py` only; the bug report wraps as prose.
- **[built] Virtual files.** `BUG_REPORT.md` (the symptom) and `test_failing.py` are read-only and generated; the
  rest are editable. The explorer shows changed files with a dot.
- **[built] Derived state instead of effects.** The files on screen are `edits ?? savedDraft ?? original`, computed
  during render. The saved draft comes from `useSyncExternalStore`, so there is no setState-in-effect and no
  hydration mismatch (the server snapshot is empty).
- **[built] Resizable grid with accessible splitters** (pointer capture, arrow keys, `role="separator"`). Live
  sizes are local state during a drag and committed to the store on release. Below 900 px the panes become a tab
  bar, and the layout is desktop-first.
- **[built] Run shortcuts** (Ctrl/Cmd+Enter, plus Shift for all tests) are bound in the editor keymap with highest
  priority (the default map uses Mod-Enter for a blank line) and also on `window`; the window handler ignores events
  the editor already handled.
- **[built] Solved means both suites pass,** and only the first solve time is stored.
- **[built] Line diff** is a longest-common-subsequence over lines (`src/lib/line-diff.ts`), collapsed to the
  changed lines plus two lines of context. It is quadratic, which is fine for files this small.
- **[built] The case list is a LeetCode-style table** (`DebugList`): a summary row (solved count and Easy, Medium,
  Hard progress), a toolbar (search, topic, difficulty and status filters, Next case, Random) and one compact row per
  case with status, number, title, topic, difficulty and a Review link. Difficulty 1-3 shows as Easy, Medium, Hard;
  the symptom text is a tooltip on the title so the list does not spoil the case. The filters are a custom
  `Select` (button plus listbox, arrow keys, Esc, click outside) styled with the site tokens instead of the native
  control. The "Ways to practice" section was removed.
- **[built] Review mode** runs the agent's patch against both suites, then collects an Approve or Request changes
  verdict. The answer is revealed by server action after that.

## 6. Random draw

- **[built] `/debug/random`** draws in the browser with a pure, tested picker (`src/lib/random-pick.ts`): unsolved
  cases weigh 4, solved cases 1, the last case is excluded when there is a choice, and `rng` is a parameter so the
  draw is testable.
- **[built] Opaque addresses.** A case opens at `/debug/random/<slug>`, where the slug is the first 10 hex characters
  of `sha1("rebase-random:" + id)` (`src/lib/debug-random.ts`, server only). A readable URL would reveal the topic.
  The tab title and the title bar say "Random case"; the report reveals the topic.
- **[built] The browser holds the id-to-slug list** to weight by solved state. That is the same level of hiding as
  the answer key: not visible in the interface or the URL.

## 7. The assistant (chat)

- **[built] Gateway.** Token Harbor, an OpenAI-compatible API (`POST {base}/chat/completions`). Config:
  `TOKEN_API_KEY` (secret), optional `TOKEN_BASE_URL` (default `https://tokenharbor.ai/v1`), `TOKEN_MODEL` (default
  `deepseek-v4.1-flash:free`), `TOKEN_REVIEW_MODEL`, `DEBUG_DAILY_TOKEN_BUDGET`. Verified live: every model lists
  `tool_call: true`; ids ending `:free` never charge the balance and any other id bills it; the model emits
  `reasoning_content` alongside `content`.
- **[built] No dependence on tool calling.** A patch is a fenced block labelled `path=<file>` holding the complete new
  file. This works with any model, including weak free ones. `splitReply` also accepts `path=` or a `# file:` line as
  the first line inside the block (seen from the model in practice). A path outside the editable files is plain
  code, never a patch.
- **[built] Sign-in required for the model** (2026-12-20). `/api/debug/round` answers 401 `{signIn: true}` without a
  session, and the round token carries the account id (`uid`), so only accounts can chat; tokens without `uid` are
  rejected. `/api/debug/review` gives guests the basic report without calling the model. Debugging, running tests
  and the basic report stay open to everyone.
- **[built] Round token** (`src/lib/debug-round.ts`): `base64url(JSON{rid, sid, uid, exp, cap}) + "." +
base64url(HMAC-SHA256(payload, AUTH_SECRET))`, verified with `timingSafeEqual` and an expiry check. The cap is in
  the signed payload, so a modified client cannot raise it.
- **[built] Enforcement is server-side**, in this order: same-origin check (`sec-fetch-site`), body size cap (120 KB),
  zod validation, token verification, file names must belong to the case, last message must be from the user, patch
  phase needs a hypothesis of 20+ characters, per-address limits, daily token budget, then the message reservation.
- **[built] Message reservation is one atomic Mongo update:** `findOneAndUpdate({_id: rid, messages: {$lt: cap}},
{$inc: {messages: 1}, $setOnInsert: {exp}}, {upsert: true, returnDocument: "after"})`. When the round is full the
  filter fails, the upsert tries to insert a duplicate `_id`, and error 11000 means "cap reached". The message is
  refunded (`$inc: -1`, never below zero) if the model call fails.
- **[built] Limits.**

  | Limit                        | Value                                     |
  | ---------------------------- | ----------------------------------------- |
  | Messages per round           | 12, within a 45-minute token              |
  | Per address                  | 20 a minute, 150 a day                    |
  | Starting rounds, per address | 10 a minute                               |
  | Daily token budget, everyone | 400,000 (env), from the gateway's `usage` |
  | Review requests, per address | 3 a minute, 10 a day                      |
  | Messages, per account        | 150 a day                                 |
  | Mentor reviews, per account  | 10 a day                                  |

  Counters are fixed-window buckets (`{_id: key:bucket, n}`) with expiry indexes.

- **[built] The assistant gives hints, never fixes.** Two layers again: the prompt, and the server.
  - _Prompt_ (`src/lib/debug-agent.ts`): answer only what the last message asks (no unprompted analysis); use only
    the bug report, failing test, files, test output and the conversation; decline off-topic requests in one
    sentence; never write corrected code, a patch or the replacement for a line, and never state the root cause so
    plainly that the fix is obvious. Replies are about 80 words, no lists, at most one question.
  - _Hint ladder:_ the number of real questions the candidate has asked (greetings and thanks are not counted, see
    `isSmallTalk`) sets a ceiling on what may be revealed: 1 what the test expects versus what happens, 2 the file or
    function involved, 3 the kind of mistake and what to trace, 4 which part deserves the closest look. The ceiling
    applies only when they ask for help.
  - _Greetings:_ when the last message is only small talk, the model gets a minimal prompt with no code, test or bug
    report, so it cannot volunteer anything.
  - _Hypothesis box:_ "Check my hypothesis" sends the phase `fix` with the hypothesis; the assistant says whether it
    holds and what to re-check, without writing the change.
  - _Server:_ `withholdPatches` removes every patch block and every fenced block longer than 4 lines from every
    reply, in both phases. The prompt layer can be talked around, which is acceptable for self-practice; the server
    layer is what guarantees no fix reaches the page. The Apply patch UI remains for older recorded sessions.
- **[built] Opening a case starts a fresh conversation.** `Workbench` calls `resetChatLog` in a layout effect on
  mount, which empties the stored `messages`, so the log on screen and the history sent to the model both start
  empty (and the hint level restarts at 1). The round (token, cap, used), the event timeline and the report are
  kept: reopening must not refill the message budget, and the mentor report reads the timeline, not the message
  log. Closing and reopening the Assistant panel inside one visit keeps that visit's conversation.
- **[built] The review reads only the current visit.** `restartTimeline` (`src/lib/workbench-store.ts`) empties the
  event timeline and sets `started` to now, with a fresh "open" entry, when a case is opened and when it is reset.
  The mentor report is built from that timeline, so messages, edits and runs from before the reset or the last
  visit are never analysed. Each stored review keeps the `events` and `started` it was written from, so its
  timeline on the report page survives later visits.
- **[built] Fixed reply caps** (`src/lib/llm-limits.ts`, constants, not settings, never read from a request): chat
  1,000 tokens and 4,000 characters; the reviewer 4,000 tokens and 16,000 characters. **Measured:** the gateway
  applies `max_tokens` to the visible answer only, and thinking can exceed it (one reply used 1,268 tokens against
  1,000). So the character cut is the real limit on what is shown, and the daily token budget (which counts total
  usage) is the real limit on spend. A reply cut for length ends with a visible note, and an unfinished code block
  cannot be applied because the fence regex needs a closing fence.
- **[built] Errors.** Gateway 402 (account out of credit) returns a plain "unavailable" message and logs the cause;
  429 and 5xx return a "not counted, try again" message; each refunds the message. With no key the route answers 503.
- **[built] Replies are not streamed.** It keeps the caps and the tests simple, and a typical reply takes 3 to 10
  seconds.
- **[built] Conversation sent to the model:** a system message (rules, hint level, hypothesis state, bug report,
  failing test, current files, latest test output) plus the last 10 turns, each clipped to 3,000 characters.

## 8. The mentor report

- **[built] Pipeline** (`POST /api/debug/review`): validate (zod, discriminated union of event types, 250 KB cap),
  derive facts server-side from the events (`deriveFacts`), build the built-in report, then try the model. The page
  sends events and files only; numbers are recomputed.
- **[built] Facts** (`src/lib/debug-session.ts`): time to first run, edits before the first run, edits before the
  first patch request, hypotheses, patches applied, **blind patches** (applied and not followed by a run), regression
  runs, terminal commands, last run, **lazy finish** (failing test passes but the regression suite fails or never
  ran) and duration.
- **[built] The report is never blocked on the model.** No key, limits, storage error, gateway error, timeout or an
  unreadable reply all return the built-in rule-based report with a note. Only malformed or oversized requests
  return errors.
- **[built] The model's JSON is read leniently** (`extractReport`): the first `{` to the last `}`, then zod with
  `clip` transforms (long strings and surplus list items are trimmed, unknown ratings become "not shown"). Anything
  over the reviewer's character cap is rejected whole.
- **[built] Reconciliation.** If the facts say reproducing or verifying was weak, a "strong" from the model is
  replaced with the built-in rating, so the model writes the prose but cannot overrule measured facts.
- **[built] Prompt.** The answer key is included (the round is over). The candidate's timeline and explanation are
  passed as data in the user message, and the system message tells the model not to follow instructions inside them.
- **[built] Recommendations have two sources, labelled differently.** Course links come from the verified concept
  map. AI-suggested topics and videos are shown as a title, a reason and a search link, and the model's own URLs
  are discarded.
- **[built] The timeline records:** open, chat (user and agent), edit (file and line counts, one entry per file when
  its change moves), run, patch applied, terminal command, finish. A message that failed is removed from the
  timeline, so it does not look like a question that was asked.

## 9. Persistence and sync

- **[built] Local-first stores** via `createLocalStore` (localStorage, a snapshot cached in memory, cross-tab updates,
  a server snapshot for hydration). Each has a `normalize` that validates and caps whatever it reads.
- **[built] Keys.**

  | Key                       | Holds                                   | Synced |
  | ------------------------- | --------------------------------------- | ------ |
  | `csplan.debug`            | review results and solves               | yes    |
  | `csplan.debug.drafts`     | edited files and start time             | yes    |
  | `csplan.debug.chat`       | round token, messages, timeline, report | no     |
  | `csplan.workbench.layout` | pane sizes                              | no     |

  Synced keys go through the existing generic route and `SYNC_KEYS`, with a 12 MB value cap. Drafts are capped at
  200 KB each and 50 cases; chat messages at 4,000 characters each and 60 messages; the timeline at 400 events.

- **[built] Server storage** is MongoDB. Drizzle and Neon are only used for seeding, so nothing new goes there. New
  collections `agent_rounds`, `agent_days` and `agent_hits` have TTL indexes, so counters expire on their own.
- **[built] Development uses a separate database name** (`MONGODB_DB=daybook_dev`) so test writes never touch real
  data. The database is still named `daybook` in production on purpose: renaming it would orphan user data.
- **[open] The Mongo cluster is not reachable from the assistant's sandbox** (DNS lookup refused), so limit storage
  has only run against a test stand-in. It needs one real run on a normal machine.

## 10. Security and abuse resistance

- **Secrets.** Keys are read from `.env.local` only, never printed or logged, and never sent to the page. A tool
  such as `curl` reads the key inside the shell command so it does not appear in the transcript.
- **Same-origin and size caps** on every debug route; a missing `sec-fetch-site` header is allowed, since a token
  or limits still apply.
- **Prompt injection.** The candidate's text is data in a user message; system instructions say not to follow it.
  The assistant has no tools and cannot act, and the page applies a patch only on a click.
- **No server-side request forgery.** The gateway URL comes from the environment only. A user-supplied base URL is
  not accepted anywhere.
- **Rate limits and budgets** are the abuse controls (section 7); a stolen or forged round token is rejected by its
  signature.
- **Disclosure.** Chat text and code go to a third party, and free models may retain prompts after an opt-in on the
  gateway. The chat panel says so before a round starts.

## 11. Testing strategy

- **Unit tests (vitest, node environment)** for every pure library: line diff, unittest parser, event facts, store
  normalisers, reply parsing, round tokens, report building, concept map, random picker and slugs.
- **The scenario check** (section 2) runs real Python for every scenario.
- **Route tests** mock the limits module and the gateway (`fetch`) and cover: forged and expired tokens, the
  server-side cap, the hypothesis gate, the answer key never appearing in a prompt, the fixed token cap, truncation,
  budget and throttling, refunds, a gateway with no credit, and every fallback path of the report.
- **A storage test** uses a fake collection that throws error 11000, to cover the atomic reservation logic.
- **Browser passes** for anything visual or running in the browser's Python: the workbench, terminal, a runaway loop,
  drafts after a reload, the chat with faked server responses, the report, the random draw, and narrow-screen
  layout. UI responses were faked by wrapping `fetch` in the page.
- **Production build** after each structural change, because the build catches prerender-time mistakes the dev server
  does not.

## 12. Open technical decisions

- **[open] Bring your own API key: how it reaches the model.**
  - (a) Through our server to an **allowlist** of providers, with the key sent per request, never stored or logged.
    Works with every provider and keeps the fixed reply caps and the timeline. Recommended.
  - (b) Straight from the browser to the provider. The key never touches our server, but it needs provider CORS
    support and loses the reply caps, the timeline and the recorded facts.
  - (c) Both.
  - Either way, a user-typed base URL is out (server-side request forgery).
- **[open] User management model.** Likely a `users` document per account (plan, usage counters) created on sign-in,
  higher limits for signed-in users than guests, and a usage and account view. Export and delete of an account's data
  are candidates. (An owner-only account list on the analytics page was built on 2026-12-20.)
- **[planned] A plan field on each account** so the free limits in section 7 can be raised later for a paid tier
  (about ₹100 a month for unlimited use). The limits are constants today and would become a function of the plan.
  No billing or payment code is planned yet.
- **[open] Streaming replies** and a server-side sandbox for real concurrency or network scenarios.

## 13. Striver 180 sheet and revision reminders

- **[built] `/striver` is for signed-in users only.** The page reads the session on the server (inside `Suspense`, as
  Cache Components requires) and redirects guests to `/signin?next=/striver`. The reminder goes to the account's
  address, so there is no guest mode.
- **[built] The recipient is never taken from the client.** `/api/sync` records the session email on the
  `csplan.striver` row when it saves it; the daily cron emails only `row.email`. The earlier design (an editable email
  field kept in the synced value, plus `uid.includes("@")`, which never matches ids like `google:123`) is gone.
  - The user's only control is an on/off switch (`reminders` in the store, default on).
  - `POST /api/striver/test-reminder` sends a sample digest to the session email only. It replaced a `POST` on the
    cron route that accepted any address and that the page could not call in production (no cron secret).
- **[built] One scheduler.** Vercel Cron (`vercel.json`, 00:00 UTC = 09:00 JST, sends `Authorization: Bearer $CRON_SECRET`) calls
  `GET /api/cron/reminders`. On Hobby the run lands anywhere in that hour (09:00 to 09:59 JST). The GitHub Actions
  workflow that also fired at 08:00 UTC was removed: it sent every user two emails a day.
- **[built] Each problem can have its own review gaps.** `intervals` on the problem's status record (days from today,
  1-6 whole numbers, strictly increasing, at most 365; `sanitizeIntervals` drops anything else on load) replaces the
  colour's default for that problem. The schedule cell of a yellow or red row shows the gaps and opens a dialog with
  the default, a Fast (3/7/14/30) and a Relaxed (14/45/90) preset plus typed days. Saving rebuilds that problem's
  unfinished reviews from today and keeps completed ones; saving the default list stores nothing. The choice stays
  with the problem when its colour changes (red to yellow keeps it) until it is set back to the default.
- **[built] A problem's reviews can be seen, added and removed one at a time, mastered problems included.** The schedule dialog
  lists every review of the problem (finished ones too), with Remove on each, an "Add a review" date field and +3/+7/+14/+30/+60
  day chips. These change the schedule immediately, with no Save step. "Replace all unfinished reviews" keeps the preset and
  custom-days form: on a yellow or red problem it rebuilds from today as before; on a mastered problem it creates reviews at
  those gaps, and empty clears the unfinished ones. A mastered problem has no default gaps, so it starts with none.
  - **Reviews carry their own gap.** `ScheduledReview` gained `days` (the gap when it was set) and `status` can be `green`.
    `stage` stays unique per problem, and a review added by hand takes the next number. Older reviews without `days` read
    the gap from the problem's list at their stage (`reviewDays`).
  - **Limits:** a review must be today or later and not on a day the problem already has a pending review; at most 12 reviews
    per problem, finished ones counted (`addReview`).
  - **Changing the colour still restarts the schedule.** Marking a problem yellow or red rebuilds its unfinished reviews from the
    default list, so reviews added by hand are dropped then. Marking it green keeps them, as it always kept pending reviews.
  - **The email follows the review, not its position.** `toEmailItems` works out `days`, `isLast` ("retention" or "check") and
    `isQuestion` from the problem's whole list, so adding or removing a review cannot mislabel the others. The question
    review is still the first one at 28 days or more, else the last (`questionReview`). A mastered review's email row is
    green and says "Mastered, keeping it fresh". `isQuestionStage` is no longer used by the cron.
  - **Which review gets the interview questions:** the 28-day one, or for a custom list the first gap of 28+ days,
    else the last (`questionStageIndex`). Defaults are unchanged. The email's stage label reads the problem's own gaps.
  - The test-reminder route receives only the custom lists from the page, not every status with its notes.
- **[built] Marking green never deletes the queue silently.** Yellow gives reviews at +7, +28 and +56 days, red at
  +7, +14, +28 and +56. If a problem still has reviews queued when it is marked green, the page asks once: keep the reminders
  (the default, also for the due review, which is completed either way), remove them, or cancel. Only a reset to
  unattempted always clears the queue, and yellow or red restart the schedule from today.
- **[built] A problem that runs out of reviews gets one more, 35 days out.** When marking a problem completes its last
  pending review, `ensureFollowUpReview` adds a review at today + 35 days (`FOLLOW_UP_DAYS`), so nothing falls off the
  schedule. Skipped when the user chose to drop the queue, when the problem is reset, and when the 12-review cap is hit.
- **[built] `normalizeStriver` lives in `lib/striver-normalize.ts`**, not the `"use client"` store: a server route
  importing a function from a client module receives a reference stub, not the function.
- **[built] Model-written interview questions go on the 28-day review only, once per problem.** The cron asks for
  them only for a review whose interval is 28 days (yellow stage 1, red stage 2) and whose problem id is not in the
  row's `questioned` list. The list lives on the Mongo row, outside the synced `value`, because the page saves the
  whole `value` and a stale tab would otherwise erase it. An id is added only after the email went out with questions
  for it. The model call is retried twice with a backoff; if it still fails the reminder goes out without questions,
  the id is not marked, the failure is logged, and the next run retries while the review is still open. A review
  answered before a retry succeeds never gets questions (no durable retry queue). The test-reminder route is a
  sample: it always asks and never marks.
- **[built] Daily drill at `/striver/drill`: an on-demand revision page, separate from the email.** You open it any
  day, pick a scope (problems you have attempted, or the whole sheet) and a size (5, 10 or 15 cards), and answer short
  recall cards without writing code. Each problem has five card kinds: intuition, brute force, pattern, complexity
  and pitfall.
  - **No model runs while you use it.** The card bank (`src/data/striver-drill.json`, 179 entries) was drafted once by
    the gateway model with `npm run drill:build` and is static data. Pattern and complexity cards are graded
    automatically with wrong options drawn from other problems; the three written kinds are self-rated (missed,
    partly, got it) after revealing the reference, so there is no model call, no cost and no failure on the day.
  - **Selection** (`src/lib/drill-deck.ts`): weighted sampling without replacement. A red problem weighs more than a
    green one, a missed card more than a known one, and a card fades for a day to ten days after it was answered.
    At most two cards per problem per deck. The deck is seeded by date and round number, so it is reproducible.
  - **History is kept.** Ratings live in `csplan.drill` (a synced store): per card the last rating, when, and how
    often it was seen, plus cards done per day for the streak. This is the answer history the sheet itself never had.
  - **The drill does not change the 7/28/56-day review schedule.** A missed card only makes that card return sooner.
  - **[open] Model-drafted answers need a human pass.** Spot checks were accurate; complexity strings are used as
    answers, so a wrong one teaches the wrong thing. Custom problems have no cards. A "check my written answer" model
    button is not built.
- **[open] The cron uses the UTC date, the browser uses its local date,** so a due review can show a few hours
  earlier or later than the email. Storing the user's timezone on the row would fix it.

## 14. Machine coding course

- **[built] A curriculum as static data, progress as a synced local store.** `src/data/machine-coding.ts` holds three levels
  (SDE-1, SDE-2, Beyond SDE-2), each a list of phases of items (concept, pattern, method, problem). Progress is
  `csplan.mc` (in `SYNC_KEYS`), built on `createLocalStore`, so it is stored per user in the same sync collection as the
  Striver sheet. The page requires sign-in, like Striver, so progress always lands on the account.
- **[built] Ids are stable strings and the store drops unknown ones on load** (`normalizeMc`), so rewording or removing an
  item never corrupts saved progress. Concept, pattern and method items are a tick. A problem has five steps (cold attempt,
  compare, refactor, day 7, day 28), and counts as done only when all five are ticked.
- **[built] The streak is weekly, not daily.** Weeks run Monday to Sunday. A week counts when it has at least `weeklyGoal`
  ticks (default 3, 1 to 14, stored in `csplan.mc`). Concept ticks, problem steps and phase self-checks all count, and
  unticking removes the tick. The streak is consecutive counted weeks; the current week stays open, so a week still short of
  the goal does not break a streak that ran up to last week. The hero shows the last ten weeks as bars with the goal line.
- **[built] SDE-1 ends with a wildcard problem.** The list is not exhaustive, so one slot is an unseen problem done cold.
- **[built] Revisits are derived, not scheduled.** The day-7 and day-28 steps come due relative to when the cold attempt was
  ticked (`dueSteps`). There is no email and no review queue; the page shows a "Revisit today" panel. Reusing Striver's
  review engine was considered and left out: it models colours, not steps.
- **[built] A phase counts as complete only with every item done and its self-check ticked.** The default-open phase is the
  first one not complete, so finishing the last item never collapses the phase and hides its own self-check (found in
  browser testing).
- **[built] The page matches the Striver sheet's look but owns all of its CSS.** `machine-coding.css` is self-contained: the
  overview card, legend pills, toolbar, accordion cards, table, chips and loading shimmer are defined there under `mc-`
  names, using only the app's theme tokens. The layout does not import `striver.css`, so a change to the Striver sheet cannot
  move this page. (An earlier version reused `striver-*` classes and imported that stylesheet; it was decoupled the same day.)
  The levels are the legend pills, each phase is an accordion card with a number badge, and items are table rows with a
  status button. Below 700px the `#` and time columns hide and the toolbar stops being sticky.
- **[built] Resources are only links that were opened.** Where a video's uploader or language could not be confirmed, the row
  carries a `note`. The playlist videos are in Java; the language picker (Python or C++) filters the reference-solution links,
  and the page says to rewrite each design in the chosen language.
- **[open] Reference-solution folders are linked per language, not per problem.** Whether every problem has a Python and a C++
  solution in awesome-low-level-design was not checked.
- **[open] The algomaster.io lessons that awesome-low-level-design links to were not checked for free access.**

---

## 15. SEO

- **[built] Crawl surface is declared in code.** `src/app/robots.ts` blocks the API, account, sign-in, schedule, start,
  Today and per-user debug report/review pages. `src/app/sitemap.ts` lists the public pages (home, Debug, course,
  Striver, machine coding, Python, week pages, prerendered day pages, foundations days). `manifest.ts` adds the web
  manifest. Private pages also carry `robots: { index: false }`.
- **[built] Canonical URLs and structured data.** The root layout sets `alternates.canonical: "./"` and a keyword
  title and description. The home page emits Organization, WebSite and Course JSON-LD (`jsonLd()` in `lib/site.ts`
  escapes `<`). `SITE_URL` in `lib/site.ts` reads `NEXT_PUBLIC_SITE_URL`.
- **[built] Public case pages at `/cases/[id]`** (in the `(debug)` group): symptom, failing test, level, domain, related
  cases and a "Try this case" link to the workbench, with LearningResource and breadcrumb JSON-LD. They never show the
  root cause, the fix or the concept tags. `/debug` links every case in server-rendered HTML so crawlers find them.
- **[built] Guide page `/guides/ai-enabled-coding-interview`** (in `(platform)`): what the round is, what interviewers look
  for, a routine and links to example cases. Article and breadcrumb JSON-LD, in the sitemap and the home footer.
- **[removed] Public Striver pages** (`/striver-sheet` and `/striver-sheet/[slug]`) were removed on 2026-12-08 at the
  user's request. Both paths redirect permanently to `/dsa` (`next.config.ts`). The tracker (`/striver`), the drill
  and `/machine-coding` redirect to sign-in, so they are not in the sitemap.
- **[built] Company-wise DSA problems** at `/dsa/companies` (search across 774 companies) and `/dsa/companies/[slug]`
  (774 static pages). Data is built by `npm run companies:build -- <folder>` (`scripts/build-companies.ts`) from four
  public GitHub datasets of LeetCode company tags, cloned with full history: liquidslr/leetcode-company-wise-problems
  (13 snapshots, Dec 2024 to 20 Oct 2026), snehasishroy/leetcode-companywise-interview-questions (5 snapshots, Jul 2025
  to Jul 2026), krishnadey30/LeetCode-Questions-CompanyWise (2020 to 2022) and hxu296/leetcode-company-wise-problems-2022
  (MIT, to May 2022). Each snapshot's 30-day, 3-month and 6-month lists become dated windows. A problem shows its most
  recent window as "Last asked" and the calendar years it was seen in. "How often" is the company's frequency from the
  newest full list. Focus topics are the problems' LeetCode topics weighted by frequency, from the last 6 months when
  there are at least 15 such problems, else all time. SQL, shell, pandas and JavaScript study-plan problems are dropped.
  Only titles, slugs, difficulty, topics and frequency are kept, and the page credits the sources. Three of the four
  repos have no license file, so reuse is a judgement call; drop them from the build if that changes.
  Tracking lives in `csplan.companies` (synced): a global mode (green/yellow/red with the Striver review schedule, or
  checkmarks), marks keyed by LeetCode slug so they carry across companies, and reviews keyed by `problemKey(slug)`
  (FNV-1a), which reuses `striver-schedule.ts`. Company reviews show on the company pages; the daily email does not
  include them yet. Pages under 10 problems are `noindex` and left out of the sitemap.
- **[built] Public machine-coding syllabus** at `/machine-coding-course` (in `(platform)`): the five-step problem loop, the
  three levels with their phases, items and gates, all read from `data/machine-coding.ts`. It links to the gated
  `/machine-coding` tracker. Resource links are left off the page on purpose.
- **[built] Domain: `interviewly.app`** is the default `SITE_URL` (override with `NEXT_PUBLIC_SITE_URL`). The old
  `daybookcs.vercel.app` should redirect to it; set the new domain as primary in Vercel.
- **[open] Workbench pages (`/debug/[id]`) are left out of the sitemap** until they have indexable text.

## Changelog

- **2026-12-23:** Submit now runs the failing test and the hidden suite on the final code, and the report shows both
  counts. That run is tagged `by: "submit"` in the timeline: it decides solved, but does not count as the person's own
  testing (counting it was rejected: it would credit a reproduce or verify step they skipped). Run all tests is a
  button of its own instead of an arrow menu. A saved agent review is shown again after a reload (the answer is
  fetched again, not stored). The home page keeps its headline but leads with AI-enabled debugging below it: debugging is the primary button and first feature row, company-wise problems is the secondary button and sits lower.

- **2026-12-20:** The AI assistant and the mentor review now need a Google sign-in (they are the only features that cost money per use). Guests see a sign-in card in the chat panel and a sign-in button under the basic report. Round tokens carry the account id, and each account gets 150 messages and 10 reviews a day on top of the per-address limits. Signed-out visitors who save progress at 3 separate moments (saves under 5 s apart count once, saves in a page's first 2 s are ignored) get a card asking them to sign in so the progress follows them; "Not now" snoozes it for 7 days on that device (`csplan.nudge`, not synced). The Striver sheet, daily drill and machine coding pages already required sign-in. Considered and rejected: requiring sign-in for the whole site, which would hide the lessons and company pages from search engines and lose first-time visitors.
- **2026-12-20:** The owner-only analytics page shows more. Visits: change against the previous period of the same length, returning visitors under Visitors, sign-in rate, time per visit (sessions of 2+ pages, gaps capped at 30 min so an idle tab does not count), a section table (DSA, Machine coding, Debugging, CS course, Home, Account, by path prefix in `sectionOf`), a weekday-by-hour heatmap in UTC with the busiest hour also in IST, first pages of a visit, and cities. Accounts (new, `src/lib/accounts.ts`): total accounts, joined and active in the range, accounts per synced feature with how many saved in the range, and the 50 latest active accounts with their features. Neither `sync` nor sign-in stores a sign-up date, so "joined" is the first signed-in page view still on record (visits expire after 400 days). The owner is left out by the `owner` flag on page views and by `ANALYTICS_OWNER_EMAIL`. Sync values are never loaded, only `uid`, `key`, `updated` and `email`. AI token use is not shown: `agent_days` keeps only two days.
- **2026-12-11:** Fixed a reload loop after "Loaded your saved progress". The Striver sheet and company pages reschedule overdue reviews when they open; if that write landed before sync started, sync pulled the account's copy (overdue again) and reloaded, forever. Now the load after a sync reload (`csplan.sync-pulled` in sessionStorage, 60 s) uploads any difference instead of pulling, so sync reloads at most once. Sync also watches for writes before waiting on its first uploads. Test: `src/lib/sync-client.loop.test.ts`.
- **2026-12-10:** Course pages after week 2 (not prerendered, see `PRERENDER_WEEKS`) no longer wait on the URL in the frame: the account menu, sidebar, "on this page" list and quick capture each read `usePathname()` inside their own `<Suspense>`, and `AppShell` reads none, so the course frame can prerender as a shell. The two `/day` pages set `instant = false`: their content comes entirely from the day in the URL, so they may block on params.
- **2026-12-10:** The menu drawer's sections (DSA, Machine coding, Debugging, CS course) collapse. One opens at a time; the section of the page you're on starts open and is marked in the accent colour. Collapsed links stay in the HTML (`hidden`), so the page source still links every page.
- **2026-12-10:** Code blocks get syntax highlighting and a copy button (issue #2). Python is highlighted with `@lezer/python`, the parser the editor already ships, so lessons use the editor's colours and need no new highlighter; other languages stay plain text. Highlighting runs at render time, so static lesson pages ship coloured HTML and only the copy button hydrates. Covers lessons and notes (`src/lib/markdown.tsx`), revise questions, debug case pages, debug review files and code in the workbench chat.
- **2026-12-09:** On phones (760px and below) the landing bar now matches the app bar: logo, account and the menu button that opens the app drawer; the round links and the theme switch (now in the drawer footer) are hidden there (commit ec5cc4f). Replaces the two-row phone layout from c3a0963.
- **2026-12-09:** Phone layout fix for the top bars (commit c3a0963). The landing header keeps the logo and account on the first row and puts the four round links on a second row that scrolls sideways; at 375px all four fit. An old 520px rule hid `.grow`, which left the account and menu buttons next to the logo on phones in both the landing and the app top bar.
- **2026-12-09:** Added company-wise DSA problems (see the built entry): a searchable company list, a page per company with "last asked" windows, years, focus topics and difficulty counts, and a tracker with two modes (Striver colours with reviews, or checkmarks) and filters for when asked, difficulty, topic and status. The /dsa "By company" card is live and the drawer has a "By company" link. Removed "no account needed" from the AI-enabled interview guide and the README.
- **2026-12-09:** Home hero headline is now "Ace interviews in the AI era.", and the line under the buttons was cut from "Free. No account needed." to "Free." (user request).
- **2026-12-09:** Home hero headline changed from "Practise all four interview rounds." to "Dominate coding interviews in the AI era." at the user's request (copywriting skill, point edit). The subhead, buttons and page metadata are unchanged.
- **2026-12-08:** Navigation: the pages you open (DSA, the Striver sheet, Debug, the course, machine coding) keep the slim app bar (logo, account, menu), and the public pages keep the header with the four round links. A one-header-everywhere attempt was reverted because the slim bar was better inside the app. `/dsa` moved out of `(platform)` into `src/app/dsa` with `BareShell`, and was redesigned to match the Striver page (eyebrow, title, lead, then cards in a grid). The drawer now groups links by round, using the same names and order as the public header (DSA, Machine coding, Debugging, CS course), and adds the DSA overview, the machine coding syllabus and the interview guide. The public Striver pages were removed (see above), and so was the home footer link to them.
- **2026-12-08:** Repositioned the site as practice for all four interview rounds (DSA, machine coding, AI-enabled debugging, CS fundamentals), using the copywriting and product-marketing skills from coreyhaines31/marketingskills (installed in `.claude/skills`, git-ignored). Product context lives in `.agents/product-marketing.md`. New hero, a four-round section, and updated default title, description, manifest, share card and README. A bare "end to end" line was dropped because it fails the swap test. Round pages keep their own metadata.
- **2026-12-08:** Removed the "four rounds" card section and the "How a debugging round goes" steps from the home page because they read as generated filler. The hero button that scrolled to them now links to the course.
- **2026-12-08:** Home header nav relabelled and reordered to match the hero: DSA, Machine coding, Debugging, CS course. Chosen with the ui-ux-pro-max skill (nextlevelbuilder/ui-ux-pro-max-skill, installed in `.claude/skills`, git-ignored).
- **2026-12-08:** Home footer column "Interviewly" renamed "Account". Muted text colours checked and left alone: 5.6:1 (light) and 7.7:1 (dark) on the page background, above the 4.5:1 minimum.
- **2026-12-08:** The share card now draws the new bracket-and-cursor logo instead of a plain orange square. The "Pick up where you left off" strip already hides for new visitors, so it needed no change.
- **2026-12-08:** New public hub at `/dsa` (in the sitemap) that the header "DSA" link opens. It lists the Striver sheet as live and shows company-wise problems and more sheets as not built yet, because the repo has no company data. Note: `striver-180.json` holds 179 problems, while older copy says 180; the hub uses the real count and its metadata omits the number.
- **2026-12-08:** The public header nav marks the current section with `aria-current` and an underline (`site-nav.tsx`); each link also owns its related public pages (DSA owns `/striver-sheet`, Machine coding owns `/machine-coding-course`, Debugging owns the AI-enabled guide). The DSA hub got spacing fixes and a "Not built yet" tag on unbuilt offerings.
- **2026-12-07:** New logo: a code bracket and text cursor on an orange tile (`src/components/logo-mark.tsx`, `src/app/icon.svg`), replacing the Rebase-era book icon in the header, sign-in page, favicon and PWA icon.
- **2026-12-07:** Added the public machine-coding syllabus page.
- **2026-12-07:** Added public Striver sheet pages; removed the sign-in-gated `/striver` and `/machine-coding` from the sitemap.
- **2026-12-07:** The social cards (`opengraph-image.tsx`, `twitter-image.tsx`) are now drawn in code from `lib/og.tsx`, replacing
  the old PNG screenshots that still said "Daybook". Change the name or tagline there.
- **2026-12-07:** Renamed the remaining Rebase/Daybook strings (package name, product title, repo URL). Storage keys
  (`csplan.*`) and the `daybook` database name are unchanged on purpose: renaming them would orphan saved progress.
- **2026-12-07:** Bought `interviewly.app`; it is now the default site URL for canonicals, sitemap and robots.
- **2026-12-07:** The app is renamed from Rebase to Interviewly (a git term made "Rebase" hard to rank for). `SITE_NAME` in
  `lib/site.ts` and `PLATFORM` in `lib/products.ts` hold the name. The random-case hash seed still says `rebase-random`
  on purpose, so existing random picks do not change. Still to do: buy the domain and set `NEXT_PUBLIC_SITE_URL`; the
  social images (`opengraph-image.png`, `twitter-image.png`) may still show the old name.
- **2026-12-07:** Added the AI-enabled coding interview guide at `/guides/ai-enabled-coding-interview`.
- **2026-12-07:** Added crawlable case pages at `/cases/[id]` and listed them in the sitemap.
- **2026-12-07:** Added section 15 (SEO): robots, sitemap, manifest, canonicals, JSON-LD, noindex on private pages.
- **2026-11-25:** Striver: finishing a problem's last review schedules another 35 days later.

- **2026-11-19:** Striver: the schedule dialog lists a problem's reviews and adds or removes them one at a time, for
  mastered problems too. Reviews now carry their own gap, so the email labels survive edits.

- **2026-11-19:** Added the machine-coding course (`/machine-coding`): three levels, 65 items, per-step progress for
  problems, derived day-7 and day-28 revisits, synced under `csplan.mc`.

- **2026-11-16:** Striver: per-problem custom review gaps (`intervals`), edited from the schedule cell. The weekday
  picker for the email was built by mistake and reverted the same day.

- **2026-11-13:** Striver: added the daily drill (`/striver/drill`), a static model-drafted card bank, and the
  `csplan.drill` sync key.

- **2026-11-13:** Striver daily email: interview questions only on the 28-day review, once per problem (`questioned`
  on the sync row), with retries on a failed model call.

- **2026-11-03:** Striver: the "How it went" pills became a themed dropdown (`status-menu.tsx`) with a fixed-position
  popup, so the scrolling table never clips it. "Not attempted" replaces the × reset.

- **2026-11-03:** Striver: added a +56 day review for both yellow and red (yellow 7/28/56, red 7/14/28/56); email
  stage labels now come from the interval lists.

- **2026-11-03:** Striver: marking a problem green no longer deletes its queued reviews; the page asks once
  whether to keep or remove them.

- **2026-11-03:** Striver reminder cron moved from 08:00 UTC to 00:00 UTC (09:00 JST).

- **2026-10-28:** Striver: sign-in required, reminders go to the session email via the sync row, test-send moved to
  its own authenticated route, duplicate GitHub cron removed, page redesigned, and Striver added to the landing
  page and top bar.

- **2026-10-22:** The mentor review now analyses only the current visit: opening a case or resetting it restarts the
  timeline, and each stored review keeps its own. The report page is now structured: a summary card (rating counts
  and a stat strip), a sticky jump bar, numbered sections, rating pills, course links in the same block style as the
  course day lists, and a collapsible timeline.

- **2026-10-22:** Debug library grew from 35 to 42 cases: seven multi-bug cases (three failing tests each, found
  by reviewing how the AI-enabled rounds present failing codebases). All 42 were re-rated against the rubric in
  section 2: 16 easy, 21 medium, 5 hard.

- **2026-10-22:** Workbench title bar reorganised: back link and title on the left; timer, Assistant toggle and a
  more menu (reset, full screen, view report, theme) in the middle; Run (with run-all behind its arrow) and Submit
  on the right, Submit the most prominent. "Finish round" became Submit.
- **2026-10-22:** Submitting no longer waits in the dialog. `requestReview` (`src/lib/review-request.ts`) records a
  pending `review` on the chat, the page goes straight to the report, and `ReportSkeleton` mirrors the real report
  (real section titles, the six rating areas, a step list) until the report arrives or fails with a retry.

- **2026-10-22:** Docs refreshed after deploying `v2`: README rewritten for Rebase, decisions updated for the
  drawer sidebar, the case table, the hint-only assistant, the clean chat log and the prerender limit.
- **2026-10-22:** Opening a case now resets the assistant conversation (log and model history); the round budget
  and the review timeline are kept. Replaces the display-only filter.
- **2026-10-22:** Assistant answers only what was asked; greetings get a code-free prompt; the chat log starts clean
  each time the panel is opened.
- **2026-10-22:** Lesson prerendering limited to the first two weeks, cutting a build's server output from about
  234 MB to 87 MB.
- **2026-10-21:** The assistant became hint-only with four escalating levels; every patch and long code block is
  stripped on the server. "Ask for a patch" became "Check my hypothesis".
- **2026-10-21:** The sidebar became a right-side drawer on all screen sizes. The Debug case list became a table with
  custom dropdown filters, and "Ways to practice" was removed. The landing page gained a "How a debugging round
  goes" section.

- **2026-10-19:** Debug library grew from 26 to 35 cases modelled on reported interview bugs; all 35 now have an
  agent session, checked by a new test. Two symptoms rewritten as real reports. The home hero was cut to one
  question and one sentence, with the demo as a full-width workbench window.
- **2026-10-19:** Redesign. New look (Bricolage Grotesque, DM Sans, DM Mono; warm white and orange; pressable
  buttons). One app sidebar replaced the header tabs and second row. Learn's landing page was removed: Start the
  course goes to the course overview, and `/learn` is Today with a not-started state.
- **2026-10-19:** The platform home gained a continue block for returning visitors (`ContinueStrip`, reading the
  local plan and Debug progress), a row of counts read from the content, and a footer with every product's pages.
  `/learn` now opens with a course-specific pitch instead of repeating the home page.
- **2026-10-19:** The platform home moved to `/` and the Learn landing and Today dashboard to `/learn`. The header
  product dropdown became visible Learn and Debug tabs. The primary button is one colour across the app.
- **2026-10-19:** Rewrote this file to cover technical decisions only: structure, content pipeline, sandbox, editor,
  assistant, report, persistence, security and testing. Product naming, roadmap and working-practice notes were
  removed. Open decisions now list the bring-your-own-key transport options and the user-management model.
- **2026-10-19:** First version, from the whole conversation so far.
