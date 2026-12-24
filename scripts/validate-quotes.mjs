#!/usr/bin/env node
/**
 * Validate that every exercise sourceQuote appears in its segment text.
 * Quotes containing "..." are checked part by part.
 * Normalization: strip HTML, punctuation (. : ׳) and collapse whitespace,
 * so vocalization-free quotes match the Wikisource segment text.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "lib/sample-data.ts"), "utf8");

const normalize = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/[.:״׳"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Segments: index -> text
const segments = new Map();
for (const m of src.matchAll(/index:\s*(\d+),\s*\n\s*text:\s*"([^"]+)"/g)) {
  segments.set(Number(m[1]), m[2]);
}
if (segments.size === 0) {
  console.error("FAIL: no segments parsed from lib/sample-data.ts");
  process.exit(1);
}

// Exercises: id, sourceQuote, segmentIndexes
const exerciseBlocks = src.split(/\n  \{\n/).slice(1);
let checked = 0;
let failures = 0;

for (const block of exerciseBlocks) {
  const id = block.match(/id:\s*"([^"]+)"/)?.[1];
  if (!id) continue;
  const quoteMatch = block.match(/sourceQuote:\s*(?:"([^"]+)"|\n\s*"([^"]+)")/);
  const quote = quoteMatch?.[1] ?? quoteMatch?.[2];
  const idxMatch = block.match(/segmentIndexes:\s*\[([0-9,\s]+)\]/);
  if (!quote || !idxMatch) {
    console.error(`FAIL ${id}: missing sourceQuote or segmentIndexes`);
    failures++;
    continue;
  }
  const indexes = idxMatch[1].split(",").map((x) => Number(x.trim()));
  const haystack = normalize(
    indexes
      .map((i) => {
        if (!segments.has(i)) {
          console.error(`FAIL ${id}: segment index ${i} not found`);
          failures++;
          return "";
        }
        return segments.get(i);
      })
      .join(" ")
  );
  const parts = quote.split("...").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    checked++;
    if (haystack.includes(normalize(part))) {
      console.log(`OK   ${id}: "${part}"`);
    } else {
      console.error(`FAIL ${id}: quote part not in segment(s) [${indexes}]: "${part}"`);
      failures++;
    }
  }
}

console.log(
  `\n${checked} quote part(s) checked across ${segments.size} segment(s); ${failures} failure(s).`
);
process.exit(failures ? 1 : 0);
