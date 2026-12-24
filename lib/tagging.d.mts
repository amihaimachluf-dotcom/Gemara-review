import type { Segment, SegmentType } from "./types";

export const SEGMENT_TYPE_LABEL: Record<SegmentType, string>;

export interface SegmentTag {
  index: number;
  type: SegmentType;
  speaker: string | null;
  checked: boolean;
  note?: string;
  stepLabel?: string;
  quote?: string;
  sourceQuote?: string;
  quoteSegmentIndexes?: number[];
}

export interface AdjacentSage {
  name: string;
  ref: string;
  note?: string;
}

export interface TagsData {
  ref: string;
  heRef: string;
  note?: string;
  segments: SegmentTag[];
  sagesOnPage: string[];
  sagesOnAdjacentPages: AdjacentSage[];
}

export interface TagSuggestion {
  type: SegmentType | undefined;
  speaker: string | undefined;
  /** Always false: a keyword suggestion is "לא בדוק" until approved by hand. */
  checked: false;
  status: "לא בדוק";
  matchedKeyword: string | null;
  reason: string;
}

export function suggestSegmentTag(text: string): TagSuggestion;

export type TaggedSegment = Segment & { tag?: SegmentTag };

export function applyCheckedTags(
  segments: Segment[],
  tagsData: TagsData
): TaggedSegment[];
