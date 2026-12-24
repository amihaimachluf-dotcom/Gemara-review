import type { Exercise } from "./types";

/** Maximum review exercises in one session. The rest are deferred. */
export const MAX_REVIEWS_PER_SESSION = 20;

export interface SessionQueue {
  /** Review exercises for this session, most urgent first, capped at 20. */
  reviews: Exercise[];
  /** Reviews that did not fit the cap and are deferred to a later session. */
  deferred: Exercise[];
  /**
   * New material, opened only after the review quota is completed.
   * Empty while deferred reviews remain beyond the cap for today.
   */
  newMaterial: Exercise[];
}

/**
 * Build today's session queue.
 *
 * Rules (user additions, stage 1):
 * 1. At most 20 review exercises per session, most urgent (lowest dueRank) first.
 * 2. Reviews beyond the cap are deferred, not dropped.
 * 3. New material opens only after the review quota is completed.
 *    FSRS scheduling itself arrives in stage 4; dueRank is the placeholder
 *    for the FSRS due order.
 */
export function buildSessionQueue(exercises: Exercise[]): SessionQueue {
  const reviews = exercises
    .filter((e) => !e.isNew)
    .sort((a, b) => a.dueRank - b.dueRank);
  const newMaterial = exercises.filter((e) => e.isNew);

  return {
    reviews: reviews.slice(0, MAX_REVIEWS_PER_SESSION),
    deferred: reviews.slice(MAX_REVIEWS_PER_SESSION),
    newMaterial,
  };
}

/**
 * Build the 4 options for a "who said it" exercise.
 *
 * Rules (user additions, stage 1):
 * - Prefer sages who appear on the same page (daf).
 * - If the page has fewer than 4 sages, fill from adjacent pages
 *   in the same masechet.
 * - Never include a name that appears inside the quote itself
 *   (it would give the answer away), except the correct speaker.
 */
export function buildWhoSaidOptions(params: {
  correctSpeaker: string;
  quote: string;
  sagesOnPage: string[];
  sagesOnAdjacentPages: string[];
}): string[] {
  const { correctSpeaker, quote, sagesOnPage, sagesOnAdjacentPages } = params;
  const seen = new Set<string>([correctSpeaker]);
  const distractors: string[] = [];

  for (const pool of [sagesOnPage, sagesOnAdjacentPages]) {
    for (const name of pool) {
      if (distractors.length >= 3) break;
      if (seen.has(name)) continue;
      if (quote.includes(name)) continue;
      seen.add(name);
      distractors.push(name);
    }
  }

  return [correctSpeaker, ...distractors];
}
