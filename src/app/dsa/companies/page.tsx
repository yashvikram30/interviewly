import type { Metadata } from "next";
import Link from "next/link";
import { CompanyList } from "@/components/companies/company-list";
import { COMPANIES } from "@/lib/companies";
import { longDate } from "@/lib/company-types";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";

const PATH = "/dsa/companies";
const count = COMPANIES.companies.length;

export const metadata: Metadata = {
  title: `Company-wise LeetCode problems for ${count} companies`,
  description: `DSA problems grouped by the company that asks them, for ${count} companies including Google, Amazon, Meta and Microsoft. See when each was last asked and which topics to focus on, then track your progress.`,
  alternates: { canonical: PATH },
};

export default function CompaniesPage() {
  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "DSA", item: `${SITE_URL}/dsa` },
      { "@type": "ListItem", position: 3, name: "By company" },
    ],
  };

  return (
    <div className="dsa-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <nav className="co-crumbs" aria-label="Breadcrumb">
        <Link href="/dsa">DSA</Link> <span aria-hidden="true">/</span> By company
      </nav>
      <header className="dsa-header">
        <span className="dsa-eyebrow">DSA practice</span>
        <h1>Problems by company</h1>
        <p className="dsa-lead">
          Pick a company to see the problems it asks, when each was last asked and the topics to focus on. Lists are
          up to date as of {longDate(COMPANIES.asOf)}.
        </p>
      </header>
      <CompanyList companies={COMPANIES.companies} />
    </div>
  );
}
