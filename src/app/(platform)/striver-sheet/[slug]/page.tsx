import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { STRIVER_PROBLEMS } from "@/lib/striver-problems";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";
import { findBySlug, notesFor, publicSlug } from "@/lib/striver-public";
import "../../platform.css";

export function generateStaticParams() {
  return STRIVER_PROBLEMS.map((p) => ({ slug: publicSlug(p) }));
}

export async function generateMetadata({ params }: PageProps<"/striver-sheet/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = findBySlug(slug);
  if (!p) return {};
  const n = notesFor(p);
  return {
    title: `${p.label}: approach, complexity and common mistake (Striver SDE Sheet)`,
    description: n
      ? `${p.label} (${p.topic}): ${n.pattern}, ${n.time} time, ${n.space} space. ${n.pitfall}`.slice(0, 300)
      : `${p.label} from Striver's SDE sheet (${p.topic}).`,
    alternates: { canonical: `/striver-sheet/${publicSlug(p)}` },
  };
}

export default async function StriverProblemPage({ params }: PageProps<"/striver-sheet/[slug]">) {
  const { slug } = await params;
  const p = findBySlug(slug);
  if (!p) notFound();
  const n = notesFor(p);
  const sameTopic = STRIVER_PROBLEMS.filter((x) => x.topic === p.topic);
  const i = sameTopic.findIndex((x) => x.id === p.id);
  const prev = sameTopic[i - 1];
  const next = sameTopic[i + 1];
  const url = `${SITE_URL}/striver-sheet/${publicSlug(p)}`;

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        name: p.label,
        url,
        description: n?.idea ?? `${p.label} from Striver's SDE sheet.`,
        learningResourceType: "Practice problem",
        about: p.topic,
        isAccessibleForFree: true,
        provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Striver SDE Sheet", item: `${SITE_URL}/striver-sheet` },
          { "@type": "ListItem", position: 3, name: p.label },
        ],
      },
    ],
  };

  return (
    <div className="plt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <article className="plt-wrap plt-prose">
        <nav aria-label="Breadcrumb">
          <Link href="/striver-sheet">Striver SDE Sheet</Link> / {p.topic}
        </nav>
        <h1>{p.label}</h1>
        <p className="plt-sub">
          {p.topicPath.join(" › ")} · {p.difficulty}
        </p>

        {n ? (
          <>
            <h2>The idea</h2>
            <p>{n.idea}</p>
            <p>
              <b>Pattern:</b> {n.pattern}
            </p>

            <h2>The brute force</h2>
            <p>{n.brute}</p>

            <h2>Complexity</h2>
            <p>
              <b>Time:</b> {n.time}. <b>Space:</b> {n.space}.
            </p>
            <p>{n.whyComplexity}</p>

            <h2>The common mistake</h2>
            <p>{n.pitfall}</p>
          </>
        ) : null}

        <h2>Practise it</h2>
        <ul>
          {p.leetcodeLink ? (
            <li>
              <a href={p.leetcodeLink} target="_blank" rel="noopener noreferrer">
                Solve it on LeetCode
              </a>
            </li>
          ) : null}
          {p.youtubeLink ? (
            <li>
              <a href={p.youtubeLink} target="_blank" rel="noopener noreferrer">
                Watch the video explanation
              </a>
            </li>
          ) : null}
          {p.articleLink ? (
            <li>
              <a href={p.articleLink} target="_blank" rel="noopener noreferrer">
                Read the article
              </a>
            </li>
          ) : null}
        </ul>
        <p className="plt-cta">
          <Link className="btn primary big" href="/striver">
            Track this problem and get review reminders
          </Link>
        </p>

        <nav aria-label="More in this topic">
          {prev ? (
            <p>
              Previous: <Link href={`/striver-sheet/${publicSlug(prev)}`}>{prev.label}</Link>
            </p>
          ) : null}
          {next ? (
            <p>
              Next: <Link href={`/striver-sheet/${publicSlug(next)}`}>{next.label}</Link>
            </p>
          ) : null}
        </nav>
      </article>
    </div>
  );
}
