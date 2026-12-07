import type { Metadata } from "next";
import Link from "next/link";
import { STRIVER_PROBLEMS } from "@/lib/striver-problems";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";
import "../platform.css";

const PATH = "/dsa";
const TITLE = "DSA interview practice: Striver's SDE sheet with scheduled reviews";
const DESCRIPTION =
  "Practise data structures and algorithms for interviews. Work through Striver's SDE sheet with reviews scheduled at 7, 14 and 28 days. Company-wise problems and more sheets are on the way.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
};

export default function DsaHub() {
  const total = STRIVER_PROBLEMS.length;
  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "DSA" },
    ],
  };

  return (
    <div className="plt">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <article className="plt-wrap plt-prose">
        <h1>DSA</h1>
        <p className="dsa-lede">
          The first round at most companies. Pick a sheet, mark each problem by how it went, and the reviews are
          scheduled for you.
        </p>

        <h2>Sheets</h2>
        <ul className="dsa-offers">
          <li>
            <b>Striver&apos;s {total} problems</b>
            <p>
              Grouped by topic. Each problem has the idea, the brute force, the complexity and the usual mistake.
              Reviews come back at 7, 14 and 28 days.
            </p>
            <div className="dsa-actions">
              <Link className="btn primary" href="/striver">
                Track the sheet
              </Link>
              <Link className="btn" href="/striver-sheet">
                Read all {total} problems
              </Link>
            </div>
          </li>
          <li className="is-soon">
            <b>More sheets</b> <span className="dsa-soon">Not built yet</span>
            <p>Other well-known problem lists, each as its own track.</p>
          </li>
        </ul>

        <h2>By company</h2>
        <ul className="dsa-offers">
          <li className="is-soon">
            <b>Company-wise problems</b> <span className="dsa-soon">Not built yet</span>
            <p>Problems grouped by the company that asks them.</p>
          </li>
        </ul>
      </article>
    </div>
  );
}
