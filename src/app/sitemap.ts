import type { MetadataRoute } from "next";
import { getCurriculum } from "@/lib/curriculum";
import { allScenarios } from "@/lib/debug";
import { PRERENDER_WEEKS } from "@/lib/day-steps";
import { FOUNDATION_DAYS, foundationHref } from "@/data/foundations";
import { publicSlug } from "@/lib/striver-public";
import { STRIVER_PROBLEMS } from "@/lib/striver-problems";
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
    at("/striver-sheet", 0.9),
    ...STRIVER_PROBLEMS.map((p) => at(`/striver-sheet/${publicSlug(p)}`, 0.6)),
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
