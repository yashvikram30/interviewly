import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompanyTracker } from "@/components/companies/company-tracker";
import { COMPANIES, MIN_INDEXED, findCompany, getCompany } from "@/lib/companies";
import { DIFFICULTY_LABEL, askedWithin, longDate } from "@/lib/company-types";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";

export function generateStaticParams() {
  return COMPANIES.companies.map((c) => ({ slug: c.slug }));
}

const SOURCES = [
  { name: "liquidslr/leetcode-company-wise-problems", url: "https://github.com/liquidslr/leetcode-company-wise-problems" },
  {
    name: "snehasishroy/leetcode-companywise-interview-questions",
    url: "https://github.com/snehasishroy/leetcode-companywise-interview-questions",
  },
  { name: "krishnadey30/LeetCode-Questions-CompanyWise", url: "https://github.com/krishnadey30/LeetCode-Questions-CompanyWise" },
  { name: "hxu296/leetcode-company-wise-problems-2022", url: "https://github.com/hxu296/leetcode-company-wise-problems-2022" },
];

export async function generateMetadata({ params }: PageProps<"/dsa/companies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCompany(slug);
  if (!c) return {};
  const topics = c.focus
    .slice(0, 3)
    .map((f) => f.topic.toLowerCase())
    .join(", ");
  return {
    title: `${c.name} LeetCode interview questions: ${c.problems.length} DSA problems`,
    description: `The DSA problems ${c.name} asks in coding interviews, with when each was last asked (data as of ${longDate(c.asOf)}). Focus on ${topics}. Track them with spaced reviews or checkmarks.`,
    alternates: { canonical: `/dsa/companies/${c.slug}` },
    // Very short lists are thin pages: keep them usable but out of search results.
    robots: c.problems.length < MIN_INDEXED ? { index: false, follow: true } : undefined,
  };
}

export default async function CompanyPage({ params }: PageProps<"/dsa/companies/[slug]">) {
  const { slug } = await params;
  if (!findCompany(slug)) notFound();
  const c = await getCompany(slug);
  if (!c) notFound();

  const total = c.problems.length;
  const recent = c.problems.filter((p) => askedWithin(p, COMPANIES.asOf, 6)).length;
  const byDiff = (["E", "M", "H"] as const).map((d) => [d, c.problems.filter((p) => p.difficulty === d).length] as const);
  const topShare = Math.max(1, ...c.focus.map((f) => f.share));

  // Similar companies: the nearest in size among the indexed ones, so every page links to eight others.
  const ranked = COMPANIES.companies.filter((o) => o.total >= MIN_INDEXED).sort((a, b) => b.total - a.total);
  const at = ranked.findIndex((o) => o.slug === c.slug);
  const centre = at === -1 ? ranked.findIndex((o) => o.total <= total) : at;
  const similar = ranked
    .filter((o) => o.slug !== c.slug)
    .map((o) => [o, Math.abs(ranked.indexOf(o) - centre)] as const)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 8)
    .map(([o]) => o);

  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "DSA", item: `${SITE_URL}/dsa` },
      { "@type": "ListItem", position: 3, name: "By company", item: `${SITE_URL}/dsa/companies` },
      { "@type": "ListItem", position: 4, name: c.name },
    ],
  };

  return (
    <div className="dsa-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <nav className="co-crumbs" aria-label="Breadcrumb">
        <Link href="/dsa">DSA</Link> <span aria-hidden="true">/</span>{" "}
        <Link href="/dsa/companies">By company</Link> <span aria-hidden="true">/</span> {c.name}
      </nav>
      <header className="dsa-header">
        <span className="dsa-eyebrow">Company-wise DSA</span>
        <h1>{c.name}</h1>
        <p className="dsa-lead">
          {total} LeetCode problem{total === 1 ? "" : "s"} {c.name} has asked in coding interviews
          {recent > 0 ? `, ${recent} of them in the last 6 months` : ""}. Data as of {longDate(c.asOf)}.
        </p>
      </header>

      <section className="co-focus" aria-labelledby="co-focus-title">
        <div className="co-focus-main">
          <h2 id="co-focus-title">Topics to focus on</h2>
          <p className="co-focus-note">
            The topics behind {c.name}&apos;s problems, weighted by how often each problem comes up
            {c.focusBasis === "recent" ? " in the last 6 months" : ""}.
          </p>
          {c.focus.length > 0 ? (
            <ol className="co-focus-list">
              {c.focus.map((f) => (
                <li key={f.topic}>
                  <span className="co-focus-name">{f.topic}</span>
                  <span className="co-focus-bar" aria-hidden="true">
                    <i style={{ width: `${(f.share / topShare) * 100}%` }} />
                  </span>
                  <span className="co-focus-pct">{f.share}%</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="co-focus-note">Not enough tagged problems to say yet.</p>
          )}
        </div>
        <dl className="co-stats">
          {byDiff.map(([d, n]) => (
            <div key={d}>
              <dt>{DIFFICULTY_LABEL[d]}</dt>
              <dd>{n}</dd>
            </div>
          ))}
          <div>
            <dt>Last 6 months</dt>
            <dd>{recent}</dd>
          </div>
        </dl>
      </section>

      <CompanyTracker company={c.name} problems={c.problems} asOf={COMPANIES.asOf} />

      {similar.length > 0 && (
        <section className="co-similar" aria-labelledby="co-similar-title">
          <h2 id="co-similar-title">Similar companies</h2>
          <ul className="co-list">
            {similar.map((o) => (
              <li key={o.slug}>
                <Link href={`/dsa/companies/${o.slug}`}>
                  <b>{o.name}</b>
                  <span>{o.total} LeetCode questions</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="co-sources">
        <p>
          Compiled from public company-tag lists on GitHub, read across every dated snapshot to work out when each
          problem was last asked:{" "}
          {SOURCES.map((s, i) => (
            <span key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.name}
              </a>
              {i < SOURCES.length - 1 ? ", " : "."}
            </span>
          ))}{" "}
          &quot;How often&quot; is relative to {c.name}&apos;s most asked problem. Problems link to LeetCode.
        </p>
      </footer>
    </div>
  );
}
