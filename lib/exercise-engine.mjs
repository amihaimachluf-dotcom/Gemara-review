/**
 * Deterministic exercise engine (stage 3). Generates order / who-said /
 * cloze / aramaic-translation exercises in code from the real cached
 * segments — no AI at runtime. Given the same rng it produces the same
 * exercises; the session passes Math.random so distractor choice, hint
 * choice and (via selectSessionExercises) which candidates are picked
 * vary between runs, while exercise ids stay stable per content so
 * history / returning / deferred tracking keep working.
 *
 * Every exercise carries an exact sourceQuote from its segment(s);
 * scripts/validate-quotes.mjs runs this engine over many seeds and
 * checks every quote part against the cached Wikisource text.
 *
 * Order and who-said depend on manual tagging: only checked:true tags
 * (data/Berakhot.2a.tags.json) are used. Keyword suggestions from
 * lib/tagging.mjs are marked "לא בדוק" and never reach this engine.
 */
import { applyCheckedTags, SEGMENT_TYPE_LABEL } from "./tagging.mjs";

/** Seeded rng (mulberry32) for reproducible generation in tests/catalog. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, rng) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Strip punctuation for matching; the displayed text stays untouched. */
export function cleanWord(token) {
  return token.replace(/[.:״׳"'`()[\],;!?־-]/g, "").trim();
}

export function tokenize(text) {
  return text.split(/\s+/).filter(Boolean);
}

/**
 * Find a phrase as consecutive whole words in a segment.
 * Returns token index of the first match, or -1. Whole-word matching
 * matters: "ותו" must not match inside "ותיפוק", "תניא" not in "כדתניא".
 */
export function findPhrase(tokens, phrase) {
  const phraseTokens = tokenize(phrase).map(cleanWord);
  const clean = tokens.map(cleanWord);
  for (let i = 0; i + phraseTokens.length <= clean.length; i++) {
    if (phraseTokens.every((w, k) => clean[i + k] === w)) return i;
  }
  return -1;
}

/** Exact excerpt of `tokens` around [start, start+length), ±window words. */
function excerptAround(tokens, start, length, window = 5) {
  const from = Math.max(0, start - window);
  const to = Math.min(tokens.length, start + length + window);
  return tokens.slice(from, to).join(" ");
}

/**
 * Build the 4 options for a "who said it" exercise.
 * Rules: prefer sages who appear on the same page (daf); if the page has
 * fewer than 4 sages, fill from adjacent pages in the same masechet;
 * never include a name that appears inside the quote itself (it would
 * give the answer away), except the correct speaker.
 * (Moved here from lib/session.ts, which re-exports it, so the engine
 * and the validator share one implementation.)
 */
export function buildWhoSaidOptions(params) {
  const { correctSpeaker, quote, sagesOnPage, sagesOnAdjacentPages } = params;
  const seen = new Set([correctSpeaker]);
  const distractors = [];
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

/**
 * A dictionary hint for an exercise: reveal the meaning of a DIFFERENT
 * dictionary phrase that appears in the same segment text, never the
 * answer itself. Returns undefined when no such phrase exists.
 */
function dictionaryHint(segmentText, dictionary, rng, excludePhrase) {
  const tokens = tokenize(segmentText);
  const found = dictionary.filter(
    (entry) =>
      entry.phrase !== excludePhrase &&
      !(excludePhrase && entry.phrase.includes(excludePhrase)) &&
      !(excludePhrase && excludePhrase.includes(entry.phrase)) &&
      findPhrase(tokens, entry.phrase) >= 0
  );
  if (found.length === 0) return undefined;
  const entry = found[Math.floor(rng() * found.length)];
  return `ביטוי בקטע: ״${entry.phrase}״ = ${entry.translation}`;
}

/* ---------------- order (סדר שקלא וטריא) ---------------- */

function stepLabel(segment) {
  if (segment.tag?.stepLabel) return segment.tag.stepLabel;
  const tokens = tokenize(segment.text);
  return tokens.slice(0, 8).join(" ").replace(/[.:]$/, "");
}

function generateOrderExercises(segments, dictionary, rng, ctx) {
  const exercises = [];
  // Consecutive tagged sugya steps (the mishnah itself is not a
  // שקלא וטריא sequence, so windows stay within gemara segments).
  const steps = segments.filter(
    (s) => s.tag && s.type && s.type !== "mishnah"
  );
  for (const size of [3, 4]) {
    for (let i = 0; i + size <= steps.length; i++) {
      const window = steps.slice(i, i + size);
      const consecutive = window.every(
        (s, k) => k === 0 || s.index === window[k - 1].index + 1
      );
      if (!consecutive) continue;
      const labels = window.map(stepLabel);
      if (new Set(labels).size !== labels.length) continue;
      const typeChain = window
        .map((s) => SEGMENT_TYPE_LABEL[s.type] ?? s.type)
        .join(" ← ");
      exercises.push({
        id: `${ctx.idPrefix}-gen-order-${window[0].index}-${window[window.length - 1].index}`,
        kind: "order",
        kindLabel: "סדר השקלא וטריא",
        ref: ctx.refLabel,
        prompt: "סדר את שלבי המהלך בסדר הנכון, בהקשה על השלבים לפי הסדר.",
        options: labels,
        correctIndex: 0,
        correctOrder: labels.map((_, k) => k),
        explanation: `הסדר הנכון במהלך: ${typeChain}.`,
        sourceQuote: labels.join("... "),
        segmentIndexes: window.map((s) => s.index),
        hint: dictionaryHint(
          window.map((s) => s.text).join(" "),
          dictionary,
          rng,
          null
        ),
        dueRank: 20 + window[0].index,
        // A window that reaches into new material is new, even if it
        // starts in review segments.
        isNew: window[window.length - 1].index >= ctx.newFromSegment,
      });
    }
  }
  return exercises;
}

/* ---------------- who-said (מי אמר) ---------------- */

function whoSaidQuote(segment) {
  const { speaker, tag } = segment;
  if (!speaker) return null;
  if (tag?.quote) {
    return {
      quote: tag.quote,
      sourceQuote: tag.sourceQuote ?? tag.quote,
      segmentIndexes: tag.quoteSegmentIndexes ?? [segment.index],
    };
  }
  const text = segment.text;
  const divrei = `דברי ${speaker}`;
  if (text.includes(divrei)) {
    const before = text.slice(0, text.indexOf(divrei)).trim();
    const lastSentence = before.split(".").pop().trim();
    return {
      quote: lastSentence,
      sourceQuote: `${lastSentence} ${divrei}`,
      segmentIndexes: [segment.index],
    };
  }
  for (const verb of ["אומרים", "אומר"]) {
    const marker = `${speaker} ${verb}`;
    const at = text.indexOf(marker);
    if (at >= 0) {
      const after = text.slice(at + marker.length).trim().replace(/[.:]$/, "");
      return {
        quote: after,
        sourceQuote: `${marker} ${after}`,
        segmentIndexes: [segment.index],
      };
    }
  }
  return null;
}

function generateWhoSaidExercises(segments, rng, ctx) {
  const exercises = [];
  for (const segment of segments) {
    if (!segment.tag || !segment.speaker) continue;
    const found = whoSaidQuote(segment);
    if (!found || !found.quote) continue;
    // Adjacent-page sages are shuffled so the distractor set varies
    // between runs; same-page sages are always preferred first.
    const options = buildWhoSaidOptions({
      correctSpeaker: segment.speaker,
      quote: found.quote,
      sagesOnPage: ctx.sagesOnPage,
      sagesOnAdjacentPages: shuffled(ctx.sagesOnAdjacentPages, rng),
    });
    if (options.length < 4) continue;
    exercises.push({
      id: `${ctx.idPrefix}-gen-who-s${segment.index}`,
      kind: "who-said",
      kindLabel: "מי אמר",
      ref: ctx.refLabel,
      prompt: "למי מיוחסים הדברים הבאים?",
      quote: found.quote,
      options,
      correctIndex: 0,
      explanation: `אלה דברי ${segment.speaker}, כפי שמופיע במקור שלמטה.`,
      sourceQuote: found.sourceQuote,
      segmentIndexes: found.segmentIndexes,
      hint:
        segment.type === "mishnah"
          ? "הדברים נאמרו במשנה הפותחת את המסכת; חשוב על שלוש השיטות ועל סדר הזמנים מהמוקדם למאוחר."
          : undefined,
      dueRank: 10 + segment.index,
      isNew: segment.index >= ctx.newFromSegment,
    });
  }
  return exercises;
}

/* ---------------- cloze (השלמת מילה) ---------------- */

const CLOZE_STOPWORDS = new Set([
  "את", "של", "עד", "אם", "לא", "כל", "מה", "הוא", "היא", "זה", "על",
  "אל", "כי", "גם", "רק", "אין", "יש", "היה", "היו", "אמר", "אמרו",
  "אומר", "אומרים", "קתני", "דקתני", "דתני", "תני", "מתני", "גמ", "דברי",
  "להם", "לו", "בה", "בו", "אשר", "אלא", "מאי", "הכי", "אימת",
  "בעית", "אימא", "והאי", "דהאי", "ואי", "ויהי", "והכי", "וממאי",
  // Function words / numerals make absurd cloze distractors
  // (חלבים ואין מצותן, שהכהנים שתים לאכול).
  "ואין", "בלבד", "ואחת", "שתים",
]);

/**
 * Rough grammatical-form class, so cloze distractors are words from the
 * same daf in a similar role (prefixed noun / plural / feminine / verb /
 * other), not absurd fillers.
 */
function formClass(word) {
  // ב/ל/מ/כ/ש/ד prefixes, optionally after a conjunction ו
  // (בתרומתן, דשחרית, ובקומך, דערבית).
  if (/^ו?[בלמכשד]/.test(word) && word.length >= 5) return "prefixed";
  if (/(ים|ין)$/.test(word)) return "plural";
  if (/ה$/.test(word)) return "feminine";
  if (/ו$/.test(word) && word.length >= 4) return "verb-plural";
  if (/(ן|ם)$/.test(word)) return "possessive";
  return "other";
}

function clozeCandidates(segment, wordFreq, speakerTokens) {
  const tokens = tokenize(segment.text);
  const scored = [];
  tokens.forEach((token, pos) => {
    const word = cleanWord(token);
    if (word.length < 4 || word.length > 9) return;
    if (CLOZE_STOPWORDS.has(word) || speakerTokens.has(word)) return;
    if (pos === 0) return; // keep some left context
    const freq = wordFreq.get(word) ?? 0;
    // Prefer content words that are distinctive on the daf but not
    // one-off oddities, and mid-length words.
    const score =
      (freq === 1 ? 2 : freq === 2 ? 1.5 : freq <= 4 ? 0.5 : 0) +
      Math.min(word.length, 8) / 4;
    scored.push({ word, pos, score });
  });
  scored.sort((a, b) => b.score - a.score || a.pos - b.pos);
  const picked = [];
  for (const cand of scored) {
    if (picked.length >= 2) break;
    if (picked.some((p) => p.word === cand.word || Math.abs(p.pos - cand.pos) < 3)) {
      continue;
    }
    picked.push(cand);
  }
  return picked;
}

function clozeDistractors(answer, segment, vocabulary, rng) {
  const segmentWords = new Set(tokenize(segment.text).map(cleanWord));
  const answerClass = formClass(answer);
  const pool = vocabulary.filter(
    (w) =>
      w !== answer &&
      !segmentWords.has(w) &&
      !CLOZE_STOPWORDS.has(w) &&
      // Never a sage's name (חכמים / וחכמים / אליעזר / גמליאל).
      !/(חכמים|אליעזר|גמליאל)/.test(w) &&
      w.length >= 4 &&
      // Avoid same-root lookalikes that could also fit.
      w.slice(0, 3) !== answer.slice(0, 3)
  );
  const tiers = [
    pool.filter(
      (w) => formClass(w) === answerClass && Math.abs(w.length - answer.length) <= 2
    ),
    pool.filter((w) => formClass(w) === answerClass),
    pool.filter((w) => Math.abs(w.length - answer.length) <= 2),
    pool,
  ];
  const picked = [];
  for (const tier of tiers) {
    for (const word of shuffled(tier, rng)) {
      if (picked.length >= 3) break;
      if (!picked.includes(word)) picked.push(word);
    }
    if (picked.length >= 3) break;
  }
  return picked;
}

function generateClozeExercises(segments, dictionary, rng, ctx) {
  const wordFreq = new Map();
  const vocabularySet = new Set();
  for (const segment of segments) {
    for (const token of tokenize(segment.text)) {
      const word = cleanWord(token);
      if (!word) continue;
      wordFreq.set(word, (wordFreq.get(word) ?? 0) + 1);
      vocabularySet.add(word);
    }
  }
  const vocabulary = [...vocabularySet];
  const speakerTokens = new Set(
    ctx.sagesOnPage.flatMap((name) => tokenize(name))
  );

  const exercises = [];
  for (const segment of segments) {
    const tokens = tokenize(segment.text);
    for (const cand of clozeCandidates(segment, wordFreq, speakerTokens)) {
      const distractors = clozeDistractors(cand.word, segment, vocabulary, rng);
      if (distractors.length < 3) continue;
      const from = Math.max(0, cand.pos - 5);
      const to = Math.min(tokens.length, cand.pos + 6);
      const excerptTokens = tokens.slice(from, to);
      const blankAt = cand.pos - from;
      const sourceQuote = excerptTokens.join(" ");
      const quote = excerptTokens
        .map((t, i) =>
          i === blankAt ? t.replace(cleanWord(t), "____") : t
        )
        .join(" ");
      exercises.push({
        id: `${ctx.idPrefix}-gen-cloze-s${segment.index}-${cand.word}`,
        kind: "cloze",
        kindLabel: "השלמת מילה",
        ref: ctx.refLabel,
        prompt: "השלם את המילה החסרה מהטקסט.",
        quote,
        options: [cand.word, ...distractors],
        correctIndex: 0,
        explanation: `המילה החסרה היא ״${cand.word}״, כפי שמופיע במקור שלמטה.`,
        sourceQuote,
        segmentIndexes: [segment.index],
        hint: dictionaryHint(sourceQuote, dictionary, rng, cand.word),
        dueRank: 30 + segment.index,
        isNew: segment.index >= ctx.newFromSegment,
      });
    }
  }
  return exercises;
}

/* ---------------- aramaic (תרגום ארמית) ---------------- */

/**
 * The correct option as presented. Dictionary translations often carry
 * a second gloss ("בתחילה / בראש") or a parenthetical; distractors
 * never do, so presenting the full translation would let the user pick
 * the only slash/parenthetical option without knowing any Aramaic
 * (19 of the 27 Berakhot 2a entries). Present only the first gloss;
 * the full translation stays in the explanation and in hints.
 */
export function aramaicOptionText(translation) {
  return translation
    .split(" / ")[0]
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

function generateAramaicExercises(segments, dictionary, rng, ctx) {
  const exercises = [];
  for (const entry of dictionary) {
    const occurrences = [];
    for (const segment of segments) {
      const tokens = tokenize(segment.text);
      const at = findPhrase(tokens, entry.phrase);
      if (at >= 0) occurrences.push({ segment, tokens, at });
    }
    if (occurrences.length === 0) continue;
    // Which occurrence supplies the context quote varies between runs.
    const { segment, tokens, at } =
      occurrences[Math.floor(rng() * occurrences.length)];
    const phraseLength = tokenize(entry.phrase).length;
    const sourceQuote = excerptAround(tokens, at, phraseLength, 5);
    exercises.push({
      id: `${ctx.idPrefix}-gen-aramaic-${entry.phrase.replace(/\s+/g, "-")}`,
      kind: "aramaic",
      kindLabel: "תרגום ארמית",
      ref: ctx.refLabel,
      prompt: "מה פירוש הביטוי בהקשרו בגמרא?",
      quote: entry.phrase,
      options: [aramaicOptionText(entry.translation), ...entry.distractors],
      correctIndex: 0,
      explanation: `״${entry.phrase}״ = ${entry.translation}.`,
      sourceQuote,
      segmentIndexes: [segment.index],
      hint: dictionaryHint(segment.text, dictionary, rng, entry.phrase),
      dueRank: 40 + segment.index,
      // New/review is a property of the phrase's earliest occurrence,
      // so the same exercise id does not flip between runs.
      isNew:
        Math.min(...occurrences.map((o) => o.segment.index)) >=
        ctx.newFromSegment,
    });
  }
  return exercises;
}

/**
 * Generate the full candidate pool for one daf.
 * params: { segments, tagsData, dictionary, refLabel, idPrefix,
 *           newFromSegment, rng }
 * sagesOnPage / sagesOnAdjacentPages come from the tags data file;
 * adjacent-page sages are tagged as such there (name + ref).
 */
export function generateExercises(params) {
  const rng = params.rng ?? Math.random;
  const segments = applyCheckedTags(params.segments, params.tagsData);
  const ctx = {
    refLabel: params.refLabel ?? "ברכות ב.",
    idPrefix: params.idPrefix ?? "berakhot2a",
    newFromSegment: params.newFromSegment ?? Number.POSITIVE_INFINITY,
    sagesOnPage: params.tagsData?.sagesOnPage ?? [],
    sagesOnAdjacentPages: (params.tagsData?.sagesOnAdjacentPages ?? []).map(
      (s) => (typeof s === "string" ? s : s.name)
    ),
  };
  const dictionary = params.dictionary ?? [];
  return [
    ...generateOrderExercises(segments, dictionary, rng, ctx),
    ...generateWhoSaidExercises(segments, rng, ctx),
    ...generateClozeExercises(segments, dictionary, rng, ctx),
    ...generateAramaicExercises(segments, dictionary, rng, ctx),
  ];
}

/* ---------------- session selection ---------------- */

/** Exercises presented in one session (hand-written + generated). */
export const SESSION_EXERCISE_COUNT = 14;

/** Generated exercises per kind in a session (before priority fill). */
export const GENERATED_QUOTAS = {
  order: 2,
  "who-said": 2,
  cloze: 2,
  aramaic: 2,
};

/**
 * Pick this run's session catalog: hand-written kushia/comprehension
 * exercises plus a varied selection from the generated pool, so the
 * user does not memorize a fixed set. Exercises owed a return or
 * deferred by the previous session (priorityIds, in must-include
 * order — deferred first, since they were promised this session) are
 * always included when they fit; the rest of the generated slots are
 * filled by kind quota from a shuffled pool, with at most one
 * new-material generated exercise unless priority requires more.
 */
export function selectSessionExercises(params) {
  const rng = params.rng ?? Math.random;
  const size = params.size ?? SESSION_EXERCISE_COUNT;
  const hand = params.handExercises ?? [];
  const pool = params.generatedPool ?? [];
  const byId = new Map([...hand, ...pool].map((e) => [e.id, e]));

  const poolIds = new Set(pool.map((e) => e.id));
  // Hand-written exercises always keep their slots: generated
  // exercises (priority, quota and top-up alike) may fill at most the
  // remaining places. Without this cap, an unbalanced priority set
  // (e.g. 4 owed cloze exercises) pushed the generated count past its
  // share and silently dropped hand-written exercises from the
  // session. Priority ids are in must-include order (deferred first),
  // so the cap drops only the lowest-priority owed exercises, which
  // stay on the returning list for the next session.
  const generatedCap = Math.max(0, size - Math.min(hand.length, size));
  const selected = [];
  const selectedIds = new Set();
  const generatedSelected = () => selected.filter((e) => poolIds.has(e.id));
  const add = (exercise) => {
    if (!exercise || selectedIds.has(exercise.id) || selected.length >= size) {
      return false;
    }
    if (poolIds.has(exercise.id) && generatedSelected().length >= generatedCap) {
      return false;
    }
    selected.push(exercise);
    selectedIds.add(exercise.id);
    return true;
  };

  for (const id of params.priorityIds ?? []) add(byId.get(id));
  const newGeneratedCount = () =>
    generatedSelected().filter((e) => e.isNew).length;

  // Fill kind quotas from the shuffled pool, review before new.
  for (const [kind, quota] of Object.entries(GENERATED_QUOTAS)) {
    let have = selected.filter((e) => e.kind === kind).length;
    // Order windows overlap heavily (5-7, 6-8, 7-9...): prefer a
    // window that shares no step with an already-selected order
    // exercise, so the session's two order exercises are not mostly
    // the same steps re-sorted. Priority exercises are exempt (they
    // were added above, before this fill).
    const overlapsSelectedOrder = (e) =>
      kind === "order" &&
      (e.segmentIndexes ?? []).some((i) =>
        selected.some(
          (s) => s.kind === "order" && (s.segmentIndexes ?? []).includes(i)
        )
      );
    const candidates = shuffled(
      pool.filter((e) => e.kind === kind && !selectedIds.has(e.id)),
      rng
    ).sort(
      (a, b) =>
        Number(overlapsSelectedOrder(a)) - Number(overlapsSelectedOrder(b)) ||
        Number(a.isNew ?? false) - Number(b.isNew ?? false)
    );
    // Two passes: non-overlapping windows first (checked dynamically,
    // so the second pick also avoids the first), overlapping ones
    // only if the quota cannot be filled otherwise.
    for (const allowOverlap of [false, true]) {
      for (const candidate of candidates) {
        if (have >= quota || selected.length >= size) break;
        if (selectedIds.has(candidate.id)) continue;
        if (!allowOverlap && overlapsSelectedOrder(candidate)) continue;
        if (candidate.isNew && newGeneratedCount() >= 1) continue;
        if (add(candidate)) have++;
      }
    }
  }

  // New material must actually enter sometimes, or the new segments'
  // generated exercises would never be presented (review candidates
  // always fill the quotas first). With probability ~0.6, swap one
  // selected review cloze/aramaic exercise for a new-material one of
  // the same kind (never a priority exercise).
  const prioritySet = new Set(params.priorityIds ?? []);
  if (newGeneratedCount() === 0 && rng() < 0.6) {
    const newCandidates = shuffled(
      pool.filter(
        (e) => e.isNew && !selectedIds.has(e.id) && GENERATED_QUOTAS[e.kind]
      ),
      rng
    );
    for (const candidate of newCandidates) {
      const swapAt = selected.findIndex(
        (e) =>
          e.kind === candidate.kind &&
          !e.isNew &&
          !prioritySet.has(e.id) &&
          pool.some((p) => p.id === e.id)
      );
      // A swapped-in order window must not overlap the other selected
      // order exercise (the one not being swapped out).
      const overlapsOtherOrder =
        candidate.kind === "order" &&
        selected.some(
          (s, i) =>
            i !== swapAt &&
            s.kind === "order" &&
            (s.segmentIndexes ?? []).some((seg) =>
              (candidate.segmentIndexes ?? []).includes(seg)
            )
        );
      if (swapAt >= 0 && !overlapsOtherOrder) {
        selectedIds.delete(selected[swapAt].id);
        selected[swapAt] = candidate;
        selectedIds.add(candidate.id);
        break;
      }
    }
  }

  // Hand-written exercises (kushia / comprehension) stay in the session.
  for (const exercise of hand) add(exercise);

  // Top up from the pool if priority/quota left room.
  for (const candidate of shuffled(pool, rng)) {
    if (selected.length >= size) break;
    if (candidate.isNew && newGeneratedCount() >= 1) continue;
    add(candidate);
  }
  for (const candidate of shuffled(pool, rng)) {
    if (selected.length >= size) break;
    add(candidate);
  }

  return selected;
}
