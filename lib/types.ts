export type SegmentType =
  | "mishnah"
  | "memra"
  | "baraita"
  | "kushia"
  | "terutz"
  | "raaya"
  | "machloket";

export interface Segment {
  ref: string;
  index: number;
  text: string;
  /** Tagging (mishnah/kushia/...) arrives in stage 3. */
  type?: SegmentType;
  speaker?: string;
  source: string;
  license: string;
}

export type ExerciseKind =
  | "order"
  | "who-said"
  | "kushia-terutz"
  | "cloze"
  | "aramaic"
  | "comprehension";

export interface Exercise {
  id: string;
  kind: ExerciseKind;
  kindLabel: string;
  ref: string;
  prompt: string;
  quote?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
  /** Indexes of the segments this exercise's sourceQuote is taken from. */
  segmentIndexes: number[];
  /** For order exercises: option indexes in the correct sequence. */
  correctOrder?: number[];
  hint?: string;
  /** Review urgency: lower = more overdue. Used to sort the daily queue. */
  dueRank: number;
  isNew?: boolean;
}

/** Self-rated confidence, marked BEFORE the options are revealed. */
export type Confidence = "known" | "unsure" | "unknown";

export const confidenceLabel: Record<Confidence, string> = {
  known: "ידעתי",
  unsure: "לא בטוח",
  unknown: "לא ידעתי",
};

/** One answered presentation of an exercise (including in-session repeats). */
export interface AttemptRecord {
  exerciseId: string;
  confidence: Confidence;
  correct: boolean;
  /** ISO timestamp of the answer. */
  at: string;
  /** 0 = first presentation in the session, 1-2 = correction repeats. */
  repeat: number;
  /** True when the user chose "דלג / לא יודע" instead of answering. */
  skipped?: boolean;
  /** True when the hint was revealed before answering. */
  hintUsed?: boolean;
}

/**
 * Honest scoring categories. A correct guess ("לא ידעתי" + correct),
 * an unsure correct answer, a hint-assisted correct answer and a skip
 * are never counted as knowledge.
 */
export type AttemptCategory =
  | "known-correct"
  | "correct-not-confident"
  | "correct-with-hint"
  | "wrong-or-skipped";

export function categorizeAttempt(attempt: AttemptRecord): AttemptCategory {
  if (attempt.skipped || !attempt.correct) return "wrong-or-skipped";
  if (attempt.hintUsed) return "correct-with-hint";
  if (attempt.confidence === "known") return "known-correct";
  return "correct-not-confident";
}

export const attemptCategoryLabel: Record<AttemptCategory, string> = {
  "known-correct": "ידעתי וצדקתי",
  "correct-not-confident": "צדקתי בניחוש / בלי ביטחון מלא",
  "correct-with-hint": "צדקתי עם רמז",
  "wrong-or-skipped": "טעויות ודילוגים",
};

/** Knowledge = marked "ידעתי", answered correctly, no skip, no hint. */
export function isKnownCorrect(attempt: AttemptRecord): boolean {
  return categorizeAttempt(attempt) === "known-correct";
}

/**
 * An attempt that means the exercise still needs a spaced return:
 * wrong, skipped, marked "לא ידעתי" (even if the guess was right),
 * marked "לא בטוח" (even if the answer was right — it returns in
 * the next session, though it does not trigger an in-session
 * correction repeat), or answered correctly only with a hint.
 * In other words: anything that is not known-correct.
 */
export function needsReturn(attempt: AttemptRecord): boolean {
  return (
    attempt.skipped === true ||
    !attempt.correct ||
    attempt.confidence !== "known" ||
    attempt.hintUsed === true
  );
}

export interface Material {
  masechet: string;
  fromDaf: string;
  toDaf: string;
  mode: "bekiyut" | "iyun";
}

export interface SessionResult {
  /** Unique exercises presented (first presentations only). */
  total: number;
  /**
   * Of those, how many were known-correct on the first presentation
   * (marked "ידעתי", correct, no skip, no hint). Guesses never count.
   * Older saved records counted any correct answer; screens recompute
   * the breakdown from `attempts` instead of trusting this field.
   */
  correct: number;
  /** Exercises that still need a spaced return after this session. */
  wrongIds: string[];
  /**
   * Exercises never presented in this session because presentation
   * slots were reserved for correction repeats. They are guaranteed
   * a starting slot in the next session (see splitSessionQueue), so
   * they cannot be deferred forever.
   */
  deferredIds?: string[];
  finishedAt: string;
}

/** A finished session, persisted in localStorage history (for streak/progress/FSRS). */
export interface SessionRecord extends SessionResult {
  id: string;
  /** Total presentations, including in-session correction repeats. */
  presentations: number;
  attempts: AttemptRecord[];
  material: Material;
}
