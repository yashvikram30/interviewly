import type { Metadata } from "next";
import Link from "next/link";
import { problemsByTopic, publicSlug } from "@/lib/striver-public";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";
import "../platform.css";

const TITLE = "Striver SDE Sheet: all 180 problems with the idea, complexity and common mistake";
const DESCRIPTION =
  "Every problem on Striver's 180-problem DSA sheet, grouped by topic, with the core idea, the brute force, time and space complexity and the mistake people make. Track them with spaced repetition.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/striver-sheet" },
};

export default function StriverSheetIndex() {
  const groups = problemsByTopic();
  const total = groups.reduce((n, g) => n + g.problems.length, 0);
  const structured = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Striver SDE Sheet problems",
    numberOfItems: total,
    itemListElement: groups
      .flatMap((g) => g.problems)
      .map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.label,
        url: `${SITE_URL}/striver-sheet/${publicSlug(p)}`,
      })),
  };

  return (
    <div className="plt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <article className="plt-wrap plt-prose">
        <h1>Striver SDE Sheet: {total} problems, one page each</h1>
        <p className="plt-sub">
          Each problem has the idea in one paragraph, the brute force it beats, its time and space complexity and the
          mistake to avoid. The problems are Striver&apos;s; the notes are ours, so you can check your understanding
          before you look at a full solution.
        </p>
        <p className="plt-cta">
          <Link className="btn primary big" href="/striver">
            Track the sheet with spaced repetition
          </Link>
        </p>
        {groups.map((g) => (
          <section key={g.topic}>
            <h2>
              {g.topic} <small>({g.problems.length})</small>
            </h2>
            <ul>
              {g.problems.map((p) => (
                <li key={p.id}>
                  <Link href={`/striver-sheet/${publicSlug(p)}`}>{p.label}</Link>
                  {p.subtopic ? <small> · {p.subtopic}</small> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          Part of <Link href="/">{SITE_NAME}</Link>, free practice for coding interviews.
        </p>
      </article>
    </div>
  );
}
