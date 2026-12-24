import type { Segment } from "./types";
import berakhot2a from "@/data/Berakhot.2a.json";

/**
 * Real daf text, fetched once from Sefaria by scripts/fetch-daf.mjs and
 * cached as JSON in data/ (never fetched per exercise/request).
 * Gemara: Wikisource Talmud Bavli only (CC BY-SA). Rashi: Vilna Edition
 * (Public Domain). Licenses were checked at fetch time; NC/unknown
 * versions are discarded by the fetch script and never reach this file.
 *
 * To add a masechet/daf: run `npm run fetch-daf -- <Ref>`, import its JSON
 * here and add it to `dapim` — no other code changes needed.
 */

export interface DafText {
  versionTitle: string;
  versionSource: string | null;
  source: string;
  license: string;
  segments: Segment[];
}

export interface Daf {
  ref: string;
  heRef: string;
  fetchedAt: string;
  gemara: DafText;
  rashi: DafText | null;
  rashiRejectReason: string | null;
}

export const dapim: Daf[] = [berakhot2a as Daf];

export function getDaf(ref: string): Daf | undefined {
  return dapim.find((d) => d.ref === ref);
}

export const currentDaf: Daf = dapim[0];
