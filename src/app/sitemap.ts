import type { MetadataRoute } from "next";
import { getCurriculum } from "@/lib/curriculum";
import { COMPANIES, MIN_INDEXED } from "@/lib/companies";
import { allScenarios } from "@/lib/debug";
import { PRERENDER_WEEKS } from "@/lib/day-steps";
import { FOUNDATION_DAYS, foundationHref } from "@/data/foundations";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getCurriculum();
  const at = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority,
  });

  return [
    at("/", 1),
    at("/debug", 0.9),
    at("/plan", 0.9),
    ...allScenarios().map((s) => at(`/cases/${s.id}`, 0.7)),
    at("/guides/ai-enabled-coding-interview", 0.9),
    at("/machine-coding-course", 0.8),
    at("/dsa", 0.8),
    at("/dsa/companies", 0.8),
    ...COMPANIES.companies.filter((c) => c.total >= MIN_INDEXED).map((c) => at(`/dsa/companies/${c.slug}`, 0.7)),
    at("/foundations", 0.7),
    at("/python", 0.7),
    at("/notes", 0.5),
    at("/revise", 0.5),
    ...c.weeks.map((w) => at(`/week/${w.number}`, 0.6)),
    ...c.weeks.slice(0, PRERENDER_WEEKS).flatMap((w) =>
      w.days.map((d) => at(`/day/${w.number}/${d.numberInWeek}`, 0.6)),
    ),
    ...FOUNDATION_DAYS.map((d) => at(foundationHref(d.week, d.n), 0.5)),
  ];
}
