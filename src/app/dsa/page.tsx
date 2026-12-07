import type { Metadata } from "next";
import Link from "next/link";
import { STRIVER_PROBLEMS } from "@/lib/striver-problems";
import { SITE_NAME, SITE_URL, jsonLd } from "@/lib/site";

const PATH = "/dsa";
const TITLE = "DSA interview practice: Striver's SDE sheet with scheduled reviews";
const DESCRIPTION =
  "Practise data structures and algorithms for interviews. Work through Striver's SDE sheet, mark each problem by how it went, and get reviews scheduled for you. Company-wise problems and more sheets are on the way.";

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
    <div className="dsa-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <header className="dsa-header">
        <span className="dsa-eyebrow">DSA practice</span>
        <h1>DSA</h1>
        <p className="dsa-lead">
          The first round at most companies. Pick a sheet, mark each problem by how it went, and the reviews are
          scheduled for you.
        </p>
      </header>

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
          <article className="dsa-card is-soon">
            <div className="dsa-card-top">
              <h3>More sheets</h3>
              <span className="dsa-tag">Not built yet</span>
            </div>
            <p>Other well-known problem lists, each tracked on its own.</p>
          </article>
        </div>
      </section>

      <section className="dsa-section" aria-labelledby="dsa-company">
        <h2 id="dsa-company">By company</h2>
        <div className="dsa-grid">
          <article className="dsa-card is-soon">
            <div className="dsa-card-top">
              <h3>Company-wise problems</h3>
              <span className="dsa-tag">Not built yet</span>
            </div>
            <p>Problems grouped by the company that asks them.</p>
          </article>
        </div>
      </section>
    </div>
  );
}
