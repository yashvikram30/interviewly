"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CompanyIndexEntry } from "@/lib/company-types";

/** Every company as a link, with a search box. All links are in the server HTML, so crawlers find each page. */
export function CompanyList({
  companies,
  limit,
}: {
  companies: CompanyIndexEntry[];
  /** Without a search, show only this many (the caller sorts them); a search always looks through every company. */
  limit?: number;
}) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return companies.filter((c) => c.name.toLowerCase().includes(q));
    return limit ? companies.slice(0, limit) : companies;
  }, [companies, query]);

  return (
    <>
      <div className="co-list-bar">
        <input
          type="search"
          className="striver-search"
          placeholder={`Search ${companies.length} companies…`}
          aria-label="Search companies"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className="co-count" role="status">
          {query.trim()
            ? `${shown.length} found`
            : limit
              ? `Top ${shown.length} of ${companies.length} companies`
              : `${companies.length} companies`}
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="striver-empty">No company by that name yet.</p>
      ) : (
        <ul className="co-list">
          {shown.map((c) => (
            <li key={c.slug}>
              <Link href={`/dsa/companies/${c.slug}`}>
                <b>{c.name}</b>
                <span>
                  {c.total} LeetCode question{c.total === 1 ? "" : "s"}
                  {c.recent > 0 && <em>{c.recent} in the last 6 months</em>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
