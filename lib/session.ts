import type { Exercise, ExerciseKind, Material } from "./types";

/** Maximum presentations (first tries + correction repeats) in one session. */
export const MAX_REVIEWS_PER_SESSION = 20;

/**
 * How many first-presentation exercises start in the queue.
 *
 * Reserve logic (round-2 fix): building the queue up front with all
 * exercises starved correction repeats — under a 20-presentation cap
 * only a few mistakes could return. Instead the session starts with
 * half the cap, so every starting exercise has a reserved slot for a
 * first correction repeat (10 first tries + 10 possible repeats = 20).
 * Further exercises are admitted from the pool only while the reserve
 * invariant holds (see canAdmitFromPool); the rest are honestly
 * deferred to the next session rather than presented without a
 * correction slot.
 */
export const INITIAL_QUEUE_SIZE = Math.floor(MAX_REVIEWS_PER_SESSION / 2);

/**
 * Exercise-kind priority per study mode. This is what makes
 * בקיאות/עיון a real choice: it changes both which exercises enter
 * the starting queue and the order they are presented in.
 * - בקיאות: מי־אמר, הבנה, השלמה, ארמית first; קושיא־תירוץ וסדר last.
 * - עיון: קושיא־תירוץ, סדר, הבנה first; the rest last.
 */
const MODE_KIND_PRIORITY: Record<Material["mode"], ExerciseKind[]> = {
  bekiyut: ["who-said", "comprehension", "cloze", "aramaic", "kushia-terutz", "order"],
  iyun: ["kushia-terutz", "order", "comprehension", "who-said", "cloze", "aramaic"],
};

export const modeDescription: Record<Material["mode"], string> = {
  bekiyut:
    "בתוך תרגילי החזרה: קודם מי־אמר, הבנה, השלמת מילה ותרגום ארמית; קושיא־תירוץ וסדר המהלך אחר כך, אם נשאר מקום בסשן",
  iyun:
    "בתוך תרגילי החזרה: קודם קושיא־תירוץ, סדר השקלא וטריא והבנה; מי־אמר, השלמה וארמית אחר כך, אם נשאר מקום בסשן",
};

/**
 * Order the exercise pool for a session:
 * 1. Exercises still owed a return (missed / "לא ידעתי" / "לא בטוח" /
 *    skipped / hint-assisted in an earlier session and not yet
 *    corrected known-correct on a later day) come first.
 * 2. Then exercises deferred by the previous session (never
 *    presented because slots were reserved for correction repeats).
 *    They outrank ordinary review exercises, and splitSessionQueue
 *    also guarantees them a starting slot — otherwise a user who
 *    misses everything would keep getting the same starting set and
 *    the deferred exercises would starve forever.
 * 3. Then other review exercises.
 * 4. New material last — it is also admitted last, and deferred while
 *    correction repeats are pending. (The one exception is a new
 *    exercise that was itself deferred last session: group 2, so the
 *    promise that it returns next session holds.)
 * Within each group, the mode's kind priority decides, then dueRank.
 * FSRS scheduling itself arrives in stage 4; dueRank is the placeholder
 * for the FSRS due order.
 */
export function orderExercisesForSession(
  exercises: Exercise[],
  mode: Material["mode"],
  returningIds: ReadonlySet<string>,
  deferredIds: ReadonlySet<string> = new Set()
): Exercise[] {
  const priority = MODE_KIND_PRIORITY[mode];
  const group = (e: Exercise) =>
    returningIds.has(e.id) ? 0 : deferredIds.has(e.id) ? 1 : e.isNew ? 3 : 2;
  return [...exercises].sort(
    (a, b) =>
      group(a) - group(b) ||
      priority.indexOf(a.kind) - priority.indexOf(b.kind) ||
      a.dueRank - b.dueRank
  );
}

/**
 * Split the ordered pool into the starting queue and the waiting
 * pool. Normally the starting queue is simply the first
 * INITIAL_QUEUE_SIZE exercises. The exception is anti-starvation:
 * an exercise deferred by the previous session is guaranteed a
 * starting slot in this session, even when owed-return exercises
 * alone would fill the starting queue (the all-wrong user). It
 * displaces the lowest-priority non-deferred starting exercises to
 * the front of the pool; if those are not admitted this session
 * they become this session's deferred exercises and are guaranteed
 * a slot next session instead — the sets rotate, nothing starves,
 * and "deferred exercises return next session" is literally true
 * (as long as the deferred set itself fits in the starting queue,
 * which it does for the current catalog: at most 4 deferred).
 * Presentation order inside the starting queue still follows
 * `ordered`: owed first, then deferred, then review, then new.
 */
export function splitSessionQueue(
  ordered: Exercise[],
  deferredIds: ReadonlySet<string>,
  initialSize: number = INITIAL_QUEUE_SIZE
): { initial: Exercise[]; pool: Exercise[] } {
  const size = Math.max(0, Math.min(initialSize, ordered.length));
  let initial = ordered.slice(0, size);
  const missingDeferred = ordered
    .slice(size)
    .filter((e) => deferredIds.has(e.id));
  if (missingDeferred.length > 0 && size > 0) {
    const kept = [...initial];
    let displaced = 0;
    for (let i = kept.length - 1; i >= 0 && displaced < missingDeferred.length; i--) {
      if (!deferredIds.has(kept[i].id)) {
        kept.splice(i, 1);
        displaced++;
      }
    }
    const admitted = new Set([
      ...kept.map((e) => e.id),
      ...missingDeferred.slice(0, displaced).map((e) => e.id),
    ]);
    initial = ordered.filter((e) => admitted.has(e.id));
  }
  const initialIds = new Set(initial.map((e) => e.id));
  return { initial, pool: ordered.filter((e) => !initialIds.has(e.id)) };
}

/**
 * Reserve invariant: planned presentations + first-presentation
 * exercises still unanswered (each of which may need a first
 * correction repeat) must stay within the cap. Admitting one more
 * exercise from the pool costs 2 against the invariant (its own
 * presentation + its reserved correction slot), so it is allowed
 * only when both fit. This guarantees every presented exercise that
 * is missed can get a first correction repeat in the same session;
 * pool exercises that cannot be admitted are deferred, not dropped.
 */
export function canAdmitFromPool(params: {
  plannedPresentations: number;
  unansweredFirstPresentations: number;
}): boolean {
  return (
    params.plannedPresentations + 1 + (params.unansweredFirstPresentations + 1) <=
    MAX_REVIEWS_PER_SESSION
  );
}

/**
 * Whether a correction repeat may be scheduled.
 * A first correction repeat is guaranteed a slot by the reserve
 * invariant, so it only needs the raw cap. A repeat-of-a-repeat is
 * lower priority: it may take a slot only if doing so still leaves
 * room for the reserved first corrections of every unanswered
 * first-presentation exercise — first corrections for all mistakes
 * come before second corrections for any.
 */
export function canScheduleCorrection(params: {
  plannedPresentations: number;
  unansweredFirstPresentations: number;
  /** 1 = first correction repeat, 2 = repeat of a repeat. */
  repeat: number;
}): boolean {
  if (params.plannedPresentations + 1 > MAX_REVIEWS_PER_SESSION) return false;
  if (params.repeat <= 1) return true;
  return (
    params.plannedPresentations + 1 + params.unansweredFirstPresentations <=
    MAX_REVIEWS_PER_SESSION
  );
}

/** Max times one exercise may return as an in-session correction repeat. */
export const MAX_CORRECTION_REPEATS = 2;

/** How many exercises later a missed exercise returns within the session. */
export const CORRECTION_GAP = 3;

/**
 * Where to insert a correction repeat: after CORRECTION_GAP more
 * exercises, or at the end of the session if fewer remain — with
 * first corrections taking precedence over repeats-of-repeats:
 * a first correction is inserted before any pending second correction
 * that would otherwise come earlier, and a second correction is
 * inserted only after every pending first correction.
 * `pendingRepeats` is the repeat number of each queued presentation
 * after the current index, in queue order.
 */
export function correctionInsertIndex(
  currentIndex: number,
  queueLength: number,
  repeat: number,
  pendingRepeats: number[]
): number {
  const desired = Math.min(currentIndex + 1 + CORRECTION_GAP, queueLength);
  if (repeat <= 1) {
    const firstSecondCorrection = pendingRepeats.findIndex((r) => r >= 2);
    if (firstSecondCorrection >= 0) {
      return Math.min(desired, currentIndex + 1 + firstSecondCorrection);
    }
    return desired;
  }
  let afterLastFirstCorrection = currentIndex + 1;
  pendingRepeats.forEach((r, i) => {
    if (r === 1) afterLastFirstCorrection = currentIndex + 2 + i;
  });
  return Math.min(Math.max(desired, afterLastFirstCorrection), queueLength);
}

function shuffledIndexes(length: number, rng: () => number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Return a copy of the exercise with its options shuffled for this run,
 * so the correct answer has no fixed position. correctIndex (and
 * correctOrder for order exercises) are recomputed for the new layout.
 * For order exercises the displayed sequence is never already the
 * correct sequence. `avoidCorrectIndex` (the position used in the
 * previous presentation) is avoided when possible, so an in-session
 * correction repeat does not repeat the same layout.
 */
export function shuffleExercise(
  exercise: Exercise,
  options: { rng?: () => number; avoidCorrectIndex?: number } = {}
): Exercise {
  const rng = options.rng ?? Math.random;
  const n = exercise.options.length;
  if (n < 2) return { ...exercise };

  let perm = shuffledIndexes(n, rng);
  for (let attempt = 0; attempt < 20; attempt++) {
    const correctIndex = perm.indexOf(exercise.correctIndex);
    const displayedIsCorrectOrder =
      exercise.correctOrder !== undefined &&
      perm.every((originalIdx, pos) => exercise.correctOrder![pos] === originalIdx);
    const repeatsAvoidedPosition =
      options.avoidCorrectIndex !== undefined &&
      exercise.correctOrder === undefined &&
      correctIndex === options.avoidCorrectIndex;
    if (!displayedIsCorrectOrder && !repeatsAvoidedPosition) break;
    perm = shuffledIndexes(n, rng);
  }

  return {
    ...exercise,
    options: perm.map((i) => exercise.options[i]),
    correctIndex: perm.indexOf(exercise.correctIndex),
    correctOrder: exercise.correctOrder?.map((i) => perm.indexOf(i)),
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
