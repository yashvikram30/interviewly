import type { Metadata } from "next";
import Link from "next/link";
import { CompanyList } from "@/components/companies/company-list";
import { COMPANIES } from "@/lib/companies";
import { STRIVER_PROBLEMS } from "@/lib/striver-problems";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";

const PATH = "/dsa";
const TITLE = "Company-wise DSA questions: LeetCode problems by company, plus Striver's sheet";
const DESCRIPTION =
  "Company-wise LeetCode problems for Google, Amazon, Meta and hundreds more, with when each was last asked and the topics to focus on. Plus Striver's SDE sheet with reviews scheduled for you.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
};

export default function DsaHub() {
  const total = STRIVER_PROBLEMS.length;
  const companies = COMPANIES.companies.length;
  const bySize = [...COMPANIES.companies].sort((a, b) => b.total - a.total);
  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "DSA" },
    ],
  };

  return (
    <div className="dsa-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <header className="dsa-header">
        <span className="dsa-eyebrow">DSA practice</span>
        <h1>Company-wise DSA questions</h1>
        <p className="dsa-lead">
          Pick a company to see the LeetCode problems it asks, when each was last asked and the topics to focus on.
          Free, and no sign-in needed.
        </p>
      </header>

      <section className="dsa-section" aria-labelledby="dsa-company">
        <h2 id="dsa-company">Find a company</h2>
        <CompanyList companies={bySize} limit={24} />
        <p className="dsa-actions">
          <Link className="btn primary" href="/dsa/companies">
            Browse all {companies} companies
          </Link>
        </p>
      </section>

      <section className="dsa-section" aria-labelledby="dsa-sheets">
        <h2 id="dsa-sheets">Sheets</h2>
        <div className="dsa-grid">
          <article className="dsa-card">
            <div className="dsa-card-top">
              <h3>Striver&apos;s SDE sheet</h3>
              <span className="dsa-tag">{total} problems</span>
            </div>
            <p>
              Grouped by topic, from arrays to graphs. Problems you needed a hint for or struggled with come back for
              review, and a daily email tells you what to redo.
            </p>
            <div className="dsa-actions">
              <Link className="btn primary" href="/striver">
                Open the sheet
              </Link>
              <Link className="btn" href="/striver/drill">
                Daily drill
              </Link>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
