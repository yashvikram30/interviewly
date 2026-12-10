import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CodeFrame } from "@/components/code-frame";
import { DOMAIN_LABEL, allScenarios, getScenario } from "@/lib/debug";
import { highlight } from "@/lib/highlight-code";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";

// A public, crawlable page for each case. It carries the symptom and the failing test, which the workbench
// already shows, and never the root cause, the fix or the concept tags (those are kept out of sight on purpose).
export function generateStaticParams() {
  return allScenarios().map((s) => ({ id: s.id }));
}

const LEVEL = ["Warm-up", "Easy", "Medium", "Hard", "Very hard"];
const levelName = (n: number) => LEVEL[Math.min(Math.max(n, 1), 5) - 1];

export async function generateMetadata({ params }: PageProps<"/cases/[id]">): Promise<Metadata> {
  const { id } = await params;
  const s = getScenario(id);
  if (!s) return {};
  return {
    title: `${s.title}: a Python debugging case (${DOMAIN_LABEL[s.domain]})`,
    description: `${s.symptom} Find the bug and fix it in your browser, like an AI-enabled coding interview round. Free, no account.`,
    alternates: { canonical: `/cases/${s.id}` },
  };
}

export default async function CasePage({ params }: PageProps<"/cases/[id]">) {
  const { id } = await params;
  const s = getScenario(id);
  if (!s) notFound();

  const fileNames = Object.keys(s.files);
  const related = allScenarios()
    .filter((x) => x.domain === s.domain && x.id !== s.id)
    .slice(0, 4);

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        name: s.title,
        description: s.symptom,
        url: `${SITE_URL}/cases/${s.id}`,
        learningResourceType: "Debugging exercise",
        educationalLevel: levelName(s.difficulty),
        inLanguage: "en",
        isAccessibleForFree: true,
        provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Debug cases", item: `${SITE_URL}/debug` },
          { "@type": "ListItem", position: 3, name: s.title },
        ],
      },
    ],
  };

  return (
    <article className="dbg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <nav className="dbg-muted" aria-label="Breadcrumb">
        <Link className="dbg-link" href="/debug">
          Debug cases
        </Link>{" "}
        / {DOMAIN_LABEL[s.domain]}
      </nav>
      <h1>{s.title}</h1>
      <p className="lead">{s.symptom}</p>
      <p className="dbg-muted">
        {levelName(s.difficulty)} · {DOMAIN_LABEL[s.domain]} · {fileNames.length} files
      </p>
      <p>
        <Link className="dbg-btn" href={`/debug/${s.id}`}>
          Try this case
        </Link>
      </p>

      <h2>The failing test</h2>
      <p>This is the test you start with. Reproduce it, say what you think is wrong, then make the smallest fix.</p>
      <CodeFrame text={s.failingTest}>
        <pre className="dbg-casefile">
          <code>{highlight(s.failingTest, "python")}</code>
        </pre>
      </CodeFrame>

      <h2>Files in the project</h2>
      <p>{fileNames.join(", ")}. You can run the tests and edit the code in the browser. Nothing is installed.</p>

      {related.length > 0 && (
        <>
          <h2>More in {DOMAIN_LABEL[s.domain]}</h2>
          <ul>
            {related.map((r) => (
              <li key={r.id}>
                <Link className="dbg-link" href={`/cases/${r.id}`}>
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
