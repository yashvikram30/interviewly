import drill from "@/data/striver-drill.json";
import { STRIVER_PROBLEMS } from "./striver-problems";
import type { StriverProblem } from "./striver-types";

/** The study notes written for each problem: the idea, the brute force, the complexity and the usual slip. */
export type ProblemNotes = {
  idea: string;
  brute: string;
  pattern: string;
  time: string;
  space: string;
  whyComplexity: string;
  pitfall: string;
};

const NOTES = drill as unknown as Record<string, ProblemNotes>;

export const notesFor = (p: StriverProblem): ProblemNotes | undefined => NOTES[String(p.id)];
/** The slug used in public URLs: the sheet's own slug with apostrophes dropped, so every URL is plain a-z, 0-9 and dashes. */
export const publicSlug = (p: StriverProblem) => p.slug.replace(/'/g, "");
export const findBySlug = (slug: string) => STRIVER_PROBLEMS.find((p) => publicSlug(p) === slug);

/** Topics in the order the sheet first reaches them, each with its problems in sheet order. */
export function problemsByTopic() {
  const groups = new Map<string, StriverProblem[]>();
  for (const p of STRIVER_PROBLEMS) groups.set(p.topic, [...(groups.get(p.topic) ?? []), p]);
  return [...groups].map(([topic, problems]) => ({ topic, problems }));
}

export const topicSlug = (topic: string) => topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
