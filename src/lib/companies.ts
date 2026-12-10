import index from "@/data/companies/index.json";
import dictionary from "@/data/company-problems.json";
import type { CompanyData, CompanyIndexEntry, CompanyProblem, Difficulty } from "./company-types";

// Server-side access to the company-wise data built by scripts/build-companies.ts. Client components get the
// rows they need as props and import only ./company-types.

type Row = { s: string; f: number; from: string | null; to: string; y: number[] };
type File = Omit<CompanyData, "problems"> & { problems: Row[] };
type Entry = { t: string; d?: Difficulty; g?: string[] };

const DICT = dictionary as Record<string, Entry>;
export const COMPANIES = index as { asOf: string; companies: CompanyIndexEntry[] };

/** Companies with at least this many problems get indexed by search engines and listed in the sitemap. */
export const MIN_INDEXED = 10;

export const findCompany = (slug: string) => COMPANIES.companies.find((c) => c.slug === slug);

export async function getCompany(slug: string): Promise<CompanyData | null> {
  if (!findCompany(slug)) return null;
  const file = (await import(`@/data/companies/${slug}.json`)).default as File;
  const problems: CompanyProblem[] = file.problems.map((r) => {
    const p = DICT[r.s];
    return {
      slug: r.s,
      title: p?.t ?? r.s,
      difficulty: p?.d ?? "M",
      topics: p?.g ?? [],
      freq: r.f,
      from: r.from,
      to: r.to,
      years: r.y,
    };
  });
  return { ...file, problems };
}
