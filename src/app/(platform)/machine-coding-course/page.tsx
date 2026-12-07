import type { Metadata } from "next";
import Link from "next/link";
import { MC_LEVELS, MC_ITEMS } from "@/data/machine-coding";
import { PROBLEM_STEPS } from "@/lib/mc-types";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";
import "../platform.css";

const PATH = "/machine-coding-course";
const problemCount = MC_ITEMS.filter((i) => i.kind === "problem").length;
const TITLE = `Machine coding round course: OOP, SOLID, design patterns and ${problemCount} timed problems`;
const DESCRIPTION = `A free, level-by-level plan for the machine coding (low level design) round: object-oriented design, SOLID, the patterns that matter, concurrency and ${problemCount} timed problems, each worked through a five-step loop.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
};

const KIND_LABEL = { concept: "Concept", pattern: "Pattern", method: "Method", problem: "Problem" } as const;

export default function MachineCodingCourse() {
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        name: "Machine coding round course",
        description: DESCRIPTION,
        url: `${SITE_URL}${PATH}`,
        isAccessibleForFree: true,
        provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        hasCourseInstance: MC_LEVELS.map((l) => ({
          "@type": "CourseInstance",
          name: `${l.name}: ${l.tagline}`,
          courseMode: "online",
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Machine coding course" },
        ],
      },
    ],
  };

  return (
    <div className="plt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <article className="plt-wrap plt-prose">
        <h1>Machine coding course</h1>
        <p className="plt-sub">
          The machine coding round gives you about 90 minutes to design and build a small system, such as a parking
          lot or a rate limiter, as runnable, extensible code. This course takes you there in three levels.
        </p>
        <p className="plt-cta">
          <Link className="btn primary big" href="/machine-coding">
            Start the course and track your progress
          </Link>
        </p>

        <h2>How every problem is practised</h2>
        <ol>
          {PROBLEM_STEPS.map((s) => (
            <li key={s.id}>
              <b>{s.label}.</b> {s.hint}
            </li>
          ))}
        </ol>

        {MC_LEVELS.map((level) => (
          <section key={level.id}>
            <h2>
              {level.name}: {level.tagline}
            </h2>
            <p>
              <b>{level.weeks}</b> at about 1.5 hours a day. By the end you can:
            </p>
            <ul>
              {level.know.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
            {level.phases.map((phase) => (
              <div key={phase.id}>
                <h3>{phase.title}</h3>
                <p>{phase.blurb}</p>
                <ul>
                  {phase.items.map((item) => (
                    <li key={item.id}>
                      <b>{item.title}</b> <small>({KIND_LABEL[item.kind]})</small>: {item.summary}
                    </li>
                  ))}
                </ul>
                <p>
                  <i>Done when:</i> {phase.gate}
                </p>
              </div>
            ))}
          </section>
        ))}

        <p className="plt-cta">
          <Link className="btn primary big" href="/machine-coding">
            Start the course
          </Link>
          <Link className="btn big" href="/guides/ai-enabled-coding-interview">
            Preparing for AI-enabled rounds
          </Link>
        </p>
      </article>
    </div>
  );
}
