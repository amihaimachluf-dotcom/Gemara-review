#!/usr/bin/env node
/**
 * Validate exercise quotes against the REAL cached segments, and the
 * stage-3 data files behind the deterministic exercise engine:
 *
 * 1. Hand-written kushia/comprehension exercises (lib/sample-data.ts):
 *    every sourceQuote part ("..." separated) appears in its segment(s).
 * 2. Generated exercises: run lib/exercise-engine.mjs over many seeds
 *    and check every generated exercise the same way, plus option
 *    sanity (4 options / order permutation / no duplicates), who-said
 *    names not appearing inside the quote, cloze answers present in
 *    the source quote, aramaic phrases present in their segment.
 * 3. Manual tags (data/Berakhot.2a.tags.json): all 14 segments tagged
 *    checked:true with a valid type; stepLabel/quote/sourceQuote are
 *    exact substrings; adjacent-page sages really appear in the cached
 *    Berakhot 2b/3a text; keyword suggestions are always "לא בדוק"
 *    (checked:false) and unchecked tags generate no order/who-said.
 * 4. Aramaic dictionary (data/aramaic-dictionary.json): every phrase
 *    occurs as whole words in Berakhot 2a/2b/3a cache, occursIn matches
 *    reality, 3 distinct distractors, none equal to the translation.
 *
 * Normalization: strip HTML, punctuation (. : ׳) and collapse
 * whitespace, so vocalization-free quotes match the Wikisource text.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  generateExercises,
  mulberry32,
  findPhrase,
  tokenize,
  cleanWord,
  aramaicOptionText,
} from "../lib/exercise-engine.mjs";
import { suggestSegmentTag } from "../lib/tagging.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJSON = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const normalize = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/[.:״׳"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

let failures = 0;
let checked = 0;
const fail = (msg) => {
  console.error(`FAIL ${msg}`);
  failures++;
};
const ok = (msg) => console.log(`OK   ${msg}`);

/* ---------- cached dapim ---------- */
const dapim = {};
for (const ref of ["Berakhot.2a", "Berakhot.2b", "Berakhot.3a"]) {
  const cache = readJSON(`data/${ref}.json`);
  if (cache.gemara.license !== "CC-BY-SA") {
    fail(`${ref}: gemara license is ${cache.gemara.license}, expected CC-BY-SA (Wikisource)`);
  }
  dapim[ref] = cache;
}
const segments2a = new Map(
  dapim["Berakhot.2a"].gemara.segments.map((s) => [s.index, s.text])
);
if (segments2a.size === 0) {
  console.error("FAIL: no segments in data/Berakhot.2a.json");
  process.exit(1);
}

function checkQuote(id, quote, segmentIndexes) {
  const haystack = normalize(
    segmentIndexes
      .map((i) => {
        if (!segments2a.has(i)) {
          fail(`${id}: segment index ${i} not found`);
          return "";
        }
        return segments2a.get(i);
      })
      .join(" ")
  );
  for (const part of quote.split("...").map((p) => p.trim()).filter(Boolean)) {
    checked++;
    if (!haystack.includes(normalize(part))) {
      fail(`${id}: quote part not in segment(s) [${segmentIndexes}]: "${part}"`);
      return false;
    }
  }
  return true;
}

/* ---------- 1. hand-written exercises ---------- */
const src = readFileSync(join(root, "lib/sample-data.ts"), "utf8");
let handCount = 0;
for (const block of src.split(/\n  \{\n/).slice(1)) {
  const id = block.match(/id:\s*"([^"]+)"/)?.[1];
  if (!id) continue;
  handCount++;
  const quoteMatch = block.match(/sourceQuote:\s*(?:"([^"]+)"|\n\s*"([^"]+)")/);
  const quote = quoteMatch?.[1] ?? quoteMatch?.[2];
  const idxMatch = block.match(/segmentIndexes:\s*\[([0-9,\s]+)\]/);
  if (!quote || !idxMatch) {
    fail(`${id}: missing sourceQuote or segmentIndexes`);
    continue;
  }
  const indexes = idxMatch[1].split(",").map((x) => Number(x.trim()));
  if (checkQuote(id, quote, indexes)) ok(`${id}: "${quote}"`);
}

/* ---------- 3. tags (before engine, it depends on them) ---------- */
const tags = readJSON("data/Berakhot.2a.tags.json");
const VALID_TYPES = new Set([
  "mishnah", "memra", "baraita", "kushia", "terutz", "raaya", "machloket",
]);
if (tags.segments.length !== segments2a.size) {
  fail(`tags: ${tags.segments.length} tagged segments, expected ${segments2a.size}`);
}
for (const tag of tags.segments) {
  checked++;
  if (!segments2a.has(tag.index)) fail(`tags: segment ${tag.index} not in cache`);
  if (tag.checked !== true) fail(`tags: segment ${tag.index} is not checked:true`);
  if (!VALID_TYPES.has(tag.type)) fail(`tags: segment ${tag.index} bad type "${tag.type}"`);
  const text = normalize(segments2a.get(tag.index) ?? "");
  for (const field of ["stepLabel", "quote", "sourceQuote"]) {
    if (tag[field] && !text.includes(normalize(tag[field]))) {
      fail(`tags: segment ${tag.index} ${field} not in segment text: "${tag[field]}"`);
    }
  }
}
ok(`tags: ${tags.segments.length} segments, all checked, types valid`);

// Adjacent-page sages must really appear in 2b/3a (allowing ר' for רבי).
const adjacentText = normalize(
  ["Berakhot.2b", "Berakhot.3a"]
    .flatMap((ref) => dapim[ref].gemara.segments.map((s) => s.text))
    .join(" ")
);
for (const sage of tags.sagesOnAdjacentPages) {
  checked++;
  const alt = sage.name.replace("רבי ", "ר׳ ");
  if (!adjacentText.includes(normalize(sage.name)) && !adjacentText.includes(normalize(alt))) {
    fail(`tags: adjacent sage "${sage.name}" not found in Berakhot 2b/3a cache`);
  }
}
ok(`tags: ${tags.sagesOnAdjacentPages.length} adjacent-page sages verified in 2b/3a`);

// Keyword suggestions are always unchecked / "לא בדוק".
for (const sample of [
  "אמר רבי מאיר משעה שהכהנים זכאין לאכול בתרומתן",
  "מתיבי מאימתי קורין את שמע בערבין",
  "אלא אמר רב הכי קאמר",
  "תא שמע והיו לנו הלילה משמר",
  "מאי טעמא דרבי אליעזר",
  "סתם טקסט בלי ביטוי מפתח",
]) {
  const suggestion = suggestSegmentTag(sample);
  checked++;
  if (suggestion.checked !== false || suggestion.status !== "לא בדוק") {
    fail(`suggestSegmentTag not marked unchecked for: "${sample}"`);
  }
}
ok("tagging: keyword suggestions are always checked:false / לא בדוק");

/* ---------- 4. dictionary ---------- */
const dictionary = readJSON("data/aramaic-dictionary.json").entries;
const dafTokens = {};
for (const ref of Object.keys(dapim)) {
  dafTokens[ref] = dapim[ref].gemara.segments.map((s) => tokenize(s.text));
}
for (const entry of dictionary) {
  checked++;
  const actual = Object.keys(dapim).filter((ref) =>
    dafTokens[ref].some((tokens) => findPhrase(tokens, entry.phrase) >= 0)
  );
  if (actual.length === 0) {
    fail(`dictionary: "${entry.phrase}" does not occur in Berakhot 2a/2b/3a`);
  } else if (JSON.stringify(actual) !== JSON.stringify(entry.occursIn)) {
    fail(
      `dictionary: "${entry.phrase}" occursIn=${entry.occursIn} but actual=${actual}`
    );
  }
  if (!entry.translation) fail(`dictionary: "${entry.phrase}" missing translation`);
  if (entry.distractors?.length !== 3) {
    fail(`dictionary: "${entry.phrase}" has ${entry.distractors?.length} distractors, expected 3`);
  } else {
    if (new Set(entry.distractors).size !== 3) {
      fail(`dictionary: "${entry.phrase}" distractors not distinct`);
    }
    if (entry.distractors.includes(entry.translation)) {
      fail(`dictionary: "${entry.phrase}" distractor equals translation`);
    }
    // The presented correct option is the first gloss only (see
    // aramaicOptionText); it must not collide with a distractor.
    if (entry.distractors.includes(aramaicOptionText(entry.translation))) {
      fail(
        `dictionary: "${entry.phrase}" distractor equals presented option "${aramaicOptionText(entry.translation)}"`
      );
    }
  }
}
ok(`dictionary: ${dictionary.length} entries, all occur in 2a/2b/3a, 3 distractors each`);

/* ---------- 2. generated exercises, many seeds ---------- */
const seenGenerated = new Map(); // id+quote+options -> exercise
const SEEDS = 30;
for (let seed = 1; seed <= SEEDS; seed++) {
  const pool = generateExercises({
    segments: dapim["Berakhot.2a"].gemara.segments,
    tagsData: tags,
    dictionary,
    refLabel: "ברכות ב.",
    idPrefix: "berakhot2a",
    newFromSegment: 12,
    rng: mulberry32(seed),
  });
  for (const exercise of pool) {
    const key = `${exercise.id}|${exercise.sourceQuote}|${exercise.options.join("|")}`;
    if (!seenGenerated.has(key)) seenGenerated.set(key, exercise);
  }
}

const byKind = {};
for (const exercise of seenGenerated.values()) {
  byKind[exercise.kind] = (byKind[exercise.kind] ?? 0) + 1;
  checkQuote(exercise.id, exercise.sourceQuote, exercise.segmentIndexes);

  checked++;
  if (new Set(exercise.options).size !== exercise.options.length) {
    fail(`${exercise.id}: duplicate options ${JSON.stringify(exercise.options)}`);
  }
  if (exercise.kind === "order") {
    const order = exercise.correctOrder ?? [];
    const isPermutation =
      order.length === exercise.options.length &&
      [...order].sort((a, b) => a - b).every((v, i) => v === i);
    if (!isPermutation) fail(`${exercise.id}: correctOrder is not a permutation`);
    if (exercise.options.length < 3) fail(`${exercise.id}: order with <3 steps`);
  } else {
    if (exercise.options.length !== 4) {
      fail(`${exercise.id}: ${exercise.options.length} options, expected 4`);
    }
    if (
      exercise.correctIndex < 0 ||
      exercise.correctIndex >= exercise.options.length
    ) {
      fail(`${exercise.id}: correctIndex out of range`);
    }
  }
  if (exercise.kind === "who-said") {
    // No distractor name may appear inside the quote (answer leak).
    for (const [i, name] of exercise.options.entries()) {
      if (i !== exercise.correctIndex && exercise.quote?.includes(name)) {
        fail(`${exercise.id}: distractor "${name}" appears in quote`);
      }
    }
  }
  if (exercise.kind === "cloze") {
    const answer = exercise.options[exercise.correctIndex];
    if (!normalize(exercise.sourceQuote).includes(normalize(answer))) {
      fail(`${exercise.id}: cloze answer "${answer}" not in sourceQuote`);
    }
    if (!exercise.quote?.includes("____")) {
      fail(`${exercise.id}: cloze quote has no blank`);
    }
  }
  if (exercise.kind === "aramaic") {
    const segmentTokens = tokenize(
      segments2a.get(exercise.segmentIndexes[0]) ?? ""
    );
    if (findPhrase(segmentTokens, exercise.quote) < 0) {
      fail(`${exercise.id}: phrase "${exercise.quote}" not in its segment`);
    }
  }
  if (exercise.hint && exercise.kind !== "order") {
    // A hint may reveal another phrase's meaning, never the answer
    // (aramaic translation, cloze word, or who-said speaker).
    const answer = exercise.options[exercise.correctIndex];
    if (exercise.hint.includes(answer)) {
      fail(`${exercise.id}: hint reveals the answer`);
    }
  }
  if (exercise.kind === "aramaic") {
    // No form cue: the correct option must not be the only one with a
    // second gloss ("/") or a parenthetical.
    const answer = exercise.options[exercise.correctIndex];
    if (answer.includes("/") || answer.includes("(")) {
      fail(`${exercise.id}: correct option carries a form cue: "${answer}"`);
    }
  }
}
ok(
  `generated: ${seenGenerated.size} distinct exercises over ${SEEDS} seeds ` +
    `(${Object.entries(byKind).map(([k, v]) => `${k}=${v}`).join(", ")})`
);

// Unchecked tags must generate no order / who-said exercises.
const uncheckedTags = {
  ...tags,
  segments: tags.segments.map((t) => ({ ...t, checked: false })),
};
const uncheckedPool = generateExercises({
  segments: dapim["Berakhot.2a"].gemara.segments,
  tagsData: uncheckedTags,
  dictionary,
  newFromSegment: 12,
  rng: mulberry32(1),
});
checked++;
if (uncheckedPool.some((e) => e.kind === "order" || e.kind === "who-said")) {
  fail("engine generated order/who-said from unchecked (לא בדוק) tags");
} else {
  ok("engine: unchecked tags produce no order/who-said exercises");
}

console.log(
  `\n${handCount} hand-written + ${seenGenerated.size} generated exercise variant(s); ` +
    `${checked} checks across ${segments2a.size} segment(s); ${failures} failure(s).`
);
process.exit(failures ? 1 : 0);
