import type { Exercise, ExerciseKind, Segment } from "./types";
import type { TagsData } from "./tagging.mjs";

export function mulberry32(seed: number): () => number;

export function cleanWord(token: string): string;
export function tokenize(text: string): string[];
export function findPhrase(tokens: string[], phrase: string): number;

export function buildWhoSaidOptions(params: {
  correctSpeaker: string;
  quote: string;
  sagesOnPage: string[];
  sagesOnAdjacentPages: string[];
}): string[];

export interface DictionaryEntry {
  phrase: string;
  translation: string;
  distractors: string[];
  occursIn: string[];
}

export function aramaicOptionText(translation: string): string;

export function generateExercises(params: {
  segments: Segment[];
  tagsData: TagsData;
  dictionary: DictionaryEntry[];
  refLabel?: string;
  idPrefix?: string;
  /** Segments from this index on count as new material. */
  newFromSegment?: number;
  rng?: () => number;
}): Exercise[];

export const SESSION_EXERCISE_COUNT: number;
export const GENERATED_QUOTAS: Partial<Record<ExerciseKind, number>>;

export function selectSessionExercises(params: {
  handExercises: Exercise[];
  generatedPool: Exercise[];
  /** Must-include exercise ids, in order (deferred first, then returning). */
  priorityIds?: string[];
  size?: number;
  rng?: () => number;
}): Exercise[];
