import { currentDaf } from "./daf-data";
import { berakhot2aHandExercises } from "./sample-data";
import {
  generateExercises,
  mulberry32,
  selectSessionExercises,
  SESSION_EXERCISE_COUNT,
} from "./exercise-engine.mjs";
import type { TagsData } from "./tagging.mjs";
import type { Exercise } from "./types";
import tagsJson from "@/data/Berakhot.2a.tags.json";
import dictionaryJson from "@/data/aramaic-dictionary.json";

/**
 * Exercise catalog for Berakhot 2a (stage 3).
 *
 * - Hand-written: kushia-terutz + comprehension (lib/sample-data.ts).
 * - Generated deterministically in code (lib/exercise-engine.mjs, no AI
 *   at runtime): order, who-said, cloze, aramaic translation — from the
 *   real cached segments, the checked manual tags and the checked
 *   aramaic dictionary. Berakhot 2b / 3a are cached too, for the
 *   dictionary and the adjacent-page sages list; they have no exercises
 *   of their own yet.
 *
 * `berakhot2aExercises` is the full candidate pool (fixed seed), used
 * for lookup by id on the home / summary / progress screens. A session
 * does not present the whole pool: buildSessionExercises regenerates
 * the pool with a fresh rng (distractors, hints and context quotes
 * vary) and selects SESSION_EXERCISE_COUNT exercises — hand-written
 * plus a quota of each generated kind — so the set varies between runs
 * instead of being 14 fixed exercises to memorize. Exercise ids are
 * stable per content, so returning/deferred tracking still works;
 * priorityIds (deferred first, then returning) are always included.
 */

/** Segments 12-13 are the new material; earlier segments are review. */
const NEW_FROM_SEGMENT = 12;

const tagsData = tagsJson as TagsData;
const dictionary = dictionaryJson.entries;

function generatePool(rng: () => number): Exercise[] {
  return generateExercises({
    segments: currentDaf.gemara.segments,
    tagsData,
    dictionary,
    refLabel: "ברכות ב.",
    idPrefix: "berakhot2a",
    newFromSegment: NEW_FROM_SEGMENT,
    rng,
  });
}

/** Full candidate pool with a fixed seed, for id lookup and counts. */
export const generatedPool: Exercise[] = generatePool(mulberry32(1));

export const berakhot2aExercises: Exercise[] = [
  ...berakhot2aHandExercises,
  ...generatedPool,
];

export { SESSION_EXERCISE_COUNT };

/**
 * This run's session catalog. priorityIds are must-include exercise ids
 * in order: exercises deferred by the previous session first (they were
 * promised a slot in this session), then exercises still owed a return.
 */
export function buildSessionExercises(
  priorityIds: string[],
  rng: () => number = Math.random
): Exercise[] {
  return selectSessionExercises({
    handExercises: berakhot2aHandExercises,
    generatedPool: generatePool(rng),
    priorityIds,
    size: SESSION_EXERCISE_COUNT,
    rng,
  });
}
