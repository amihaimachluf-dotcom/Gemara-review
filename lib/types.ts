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

export interface SessionResult {
  total: number;
  correct: number;
  wrongIds: string[];
  finishedAt: string;
}
