import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";
import "../../platform.css";

const PATH = "/guides/ai-enabled-coding-interview";
const TITLE = "How to prepare for the AI-enabled coding interview";
const DESCRIPTION =
  "What an AI-enabled coding round is, what interviewers look for, and a practical way to prepare: reading code, forming a hypothesis, judging an AI's patch and making the smallest fix.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
};

export default function AiEnabledInterviewGuide() {
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: TITLE,
        description: DESCRIPTION,
        url: `${SITE_URL}${PATH}`,
        inLanguage: "en",
        author: { "@type": "Organization", name: SITE_NAME },
        publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: TITLE },
        ],
      },
    ],
  };

  return (
    <div className="plt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <article className="plt-wrap plt-prose">
        <h1>{TITLE}</h1>
        <p className="plt-sub">
          Some companies now let you use an AI assistant during the coding round. The question changes from &ldquo;can
          you write this?&rdquo; to &ldquo;can you tell when the code in front of you is wrong?&rdquo;
        </p>

        <h2>What an AI-enabled round is</h2>
        <p>
          In the usual format you get a codebase, a failing test or a bug report, and an assistant you may use. Formats
          differ between companies, so check what your recruiter says. The common thread is that the assistant can
          write code quickly, and you are judged on what you do with it.
        </p>

        <h2>What interviewers tend to look for</h2>
        <ul>
          <li>
            <b>You understand the problem before you change anything.</b> You run the failing test and read what it
            says.
          </li>
          <li>
            <b>You say what you think is wrong.</b> A stated hypothesis shows you are reasoning, not hoping.
          </li>
          <li>
            <b>You do not trust the assistant blindly.</b> You read its patch, ask what it would break, and reject it
            when it only hides the symptom.
          </li>
          <li>
            <b>You keep the fix small.</b> The smallest change that fixes the cause, with the other tests still
            passing.
          </li>
          <li>
            <b>You can explain it.</b> You say what the bug was, why it happened and how you know it is fixed.
          </li>
        </ul>

        <h2>The routine to practise</h2>
        <ol>
          <li>
            <b>Reproduce.</b> Run the failing test. Read the error and the line it points at.
          </li>
          <li>
            <b>Hypothesise.</b> Write one sentence: &ldquo;I think X happens because Y.&rdquo; Only then ask the
            assistant, and ask a specific question.
          </li>
          <li>
            <b>Review the patch.</b> Does it fix the cause or the symptom? What inputs does it not handle? Would it
            break a test that passes today?
          </li>
          <li>
            <b>Make the smallest fix.</b> Change as little as you can, then run all the tests, not only the failing one.
          </li>
          <li>
            <b>Explain.</b> Say the root cause, the fix and the check you ran, out loud.
          </li>
        </ol>

        <h2>The bugs that come up again and again</h2>
        <p>
          Practice is more useful when it covers the same families of mistakes AI tools make. Each of these links to a
          case you can try in the browser:
        </p>
        <ul>
          <li>
            Shared mutable state:{" "}
            <Link href="/cases/cart-mutable-default">Ghost Items in New Carts</Link>,{" "}
            <Link href="/cases/deal-shared-hands">Everyone Gets the Same Hand</Link>
          </li>
          <li>
            Concurrency and races: <Link href="/cases/account-lost-update">Double Withdrawal</Link>,{" "}
            <Link href="/cases/checkout-oversell-race">The Last Three Mugs</Link>
          </li>
          <li>
            Boundaries and off-by-one errors: <Link href="/cases/agent-paginator-total-pages">The Missing Last Page</Link>,{" "}
            <Link href="/cases/moving-average-last-window">Short Moving Average</Link>
          </li>
          <li>
            Caches and performance: <Link href="/cases/lru-recency-not-updated">LRU Evicts the Wrong Key</Link>,{" "}
            <Link href="/cases/report-n-plus-one">Slower With Every Book</Link>
          </li>
          <li>
            RAG and LLM code: <Link href="/cases/rag-chunk-overlap-ignored">The Policy Sentence Nobody Can Find</Link>
          </li>
        </ul>

        <h2>A simple plan</h2>
        <p>
          Do one case a day for two weeks. Start with the level-one cases, write your hypothesis before you ask the
          assistant, and finish each by explaining the cause in two sentences. Then try a random round under a timer.
          Nothing to install and no account needed.
        </p>
        <p className="plt-cta">
          <Link className="btn primary big" href="/debug">
            Try a broken case
          </Link>
          <Link className="btn big" href="/debug/random">
            Random round
          </Link>
        </p>
      </article>
    </div>
  );
}
