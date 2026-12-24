"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buildSessionExercises } from "@/lib/catalog";
import {
  canAdmitFromPool,
  canScheduleCorrection,
  correctionInsertIndex,
  INITIAL_QUEUE_SIZE,
  MAX_CORRECTION_REPEATS,
  MAX_REVIEWS_PER_SESSION,
  orderExercisesForSession,
  shuffleExercise,
  splitSessionQueue,
} from "@/lib/session";
import {
  appendSession,
  lastDeferredExerciseIds,
  loadHistory,
  loadMaterial,
  materialHasData,
  materialLabel,
  modeLabel,
  returningExerciseIds,
  seenExerciseIds,
} from "@/lib/storage";
import {
  attemptCategoryLabel,
  categorizeAttempt,
  confidenceLabel,
  isKnownCorrect,
  needsReturn,
  type AttemptCategory,
  type AttemptRecord,
  type Confidence,
  type Exercise,
  type Material,
} from "@/lib/types";
import { Divider, Medallion } from "@/components/Ornaments";

interface Presentation {
  exercise: Exercise;
  /** 0 = first presentation, 1-2 = in-session correction repeat. */
  repeat: number;
  key: string;
}

const CONFIDENCE_CHOICES: { value: Confidence; sub: string }[] = [
  { value: "known", sub: "יש לי תשובה בראש" },
  { value: "unsure", sub: "מתלבט" },
  { value: "unknown", sub: "אין לי תשובה" },
];

/** Brief lock after a state transition, so a double-tap cannot skip feedback. */
const TRANSITION_LOCK_MS = 550;

export default function SessionPage() {
  const [material, setMaterial] = useState<Material | null>(null);
  const [catalog, setCatalog] = useState<Exercise[]>([]);
  const [queue, setQueue] = useState<Presentation[] | null>(null);
  /** Exercises not yet admitted; admitted only while a correction slot can be reserved for them. */
  const [pool, setPool] = useState<Exercise[]>([]);
  const [index, setIndex] = useState(0);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [orderPicked, setOrderPicked] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [wasSkipped, setWasSkipped] = useState(false);
  const [orderScore, setOrderScore] = useState<number | null>(null);
  const [repeatGap, setRepeatGap] = useState<number | null>(null);
  const [repeatBlocked, setRepeatBlocked] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [reported, setReported] = useState(false);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [done, setDone] = useState(false);
  const [locked, setLocked] = useState(false);
  const initRef = useRef(false);
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const engageLock = useCallback((ms = TRANSITION_LOCK_MS) => {
    lockedRef.current = true;
    setLocked(true);
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      lockedRef.current = false;
      setLocked(false);
    }, ms);
  }, []);

  useEffect(
    () => () => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    },
    []
  );

  // Build the session once, on the client: chosen material decides
  // whether there is anything to practice at all. Exercises still owed
  // a return come first, then exercises deferred by the previous
  // session, then reviews, then new material — ordered within each
  // group by the chosen mode (בקיאות/עיון). Only INITIAL_QUEUE_SIZE
  // exercises start in the queue, reserving a correction slot for
  // each; deferred exercises are guaranteed one of those starting
  // slots (splitSessionQueue) so they cannot starve, and the rest
  // wait in the pool and are admitted as correct answers free up
  // reserve capacity.
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    const chosen = loadMaterial();
    setMaterial(chosen);
    if (!materialHasData(chosen)) {
      setQueue([]);
      return;
    }
    const history = loadHistory();
    const returningIds = returningExerciseIds(history);
    const deferredIds = lastDeferredExerciseIds(history);
    const returning = new Set(returningIds);
    const deferred = new Set(deferredIds);
    const seen = seenExerciseIds(history);
    // This run's catalog: hand-written kushia/comprehension plus a
    // varied selection of generated exercises (order / who-said /
    // cloze / aramaic), regenerated with fresh distractors so the set
    // is not memorized. Deferred exercises are must-include first
    // (promised a slot in this session), then returning ones.
    const sessionExercises = buildSessionExercises([
      ...deferredIds,
      ...returningIds,
    ]);
    // "New" is not forever: an exercise answered in an earlier
    // session is a review exercise now.
    const effective = sessionExercises.map((e) => ({
      ...e,
      isNew: e.isNew === true && !seen.has(e.id),
    }));
    setCatalog(effective);
    const ordered = orderExercisesForSession(
      effective,
      chosen.mode,
      returning,
      deferred
    );
    const { initial, pool: waiting } = splitSessionQueue(
      ordered,
      deferred,
      INITIAL_QUEUE_SIZE
    );
    setPool(waiting);
    setQueue(
      initial.map((exercise) => ({
        exercise: shuffleExercise(exercise),
        repeat: 0,
        key: `${exercise.id}-0`,
      }))
    );
  }, []);

  const presentation = queue?.[index];
  const exercise = presentation?.exercise;
  const isOrder = exercise?.kind === "order";

  const finish = useCallback(
    (finalAttempts: AttemptRecord[], deferred: Exercise[]) => {
      if (finishedRef.current || !material) return;
      finishedRef.current = true;
      const firstAttempts = finalAttempts.filter((a) => a.repeat === 0);
      const wrongIds: string[] = [];
      for (const a of finalAttempts) {
        if (needsReturn(a) && !wrongIds.includes(a.exerciseId)) {
          wrongIds.push(a.exerciseId);
        }
      }
      appendSession({
        id: `session-${Date.now()}`,
        total: firstAttempts.length,
        correct: firstAttempts.filter(isKnownCorrect).length,
        presentations: finalAttempts.length,
        wrongIds,
        deferredIds: deferred.map((e) => e.id),
        attempts: finalAttempts,
        material,
        finishedAt: new Date().toISOString(),
      });
      setDone(true);
    },
    [material]
  );

  const answer = useCallback(
    (skipped: boolean) => {
      if (!presentation || !exercise || answered || confidence === null || !queue) return;
      if (lockedRef.current) return;
      let correct = false;
      let partial: number | null = null;
      if (!skipped) {
        if (isOrder && exercise.correctOrder) {
          if (orderPicked.length !== exercise.correctOrder.length) return;
          partial = orderPicked.filter(
            (v, i) => v === exercise.correctOrder![i]
          ).length;
          correct = partial === exercise.correctOrder.length;
        } else if (selected !== null) {
          correct = selected === exercise.correctIndex;
        } else {
          return;
        }
      }

      const attempt: AttemptRecord = {
        exerciseId: exercise.id,
        confidence,
        correct,
        at: new Date().toISOString(),
        repeat: presentation.repeat,
        skipped,
        hintUsed: showHint,
      };
      setAttempts((a) => [...a, attempt]);
      setWasCorrect(correct);
      setWasSkipped(skipped);
      setOrderScore(partial);
      setAnswered(true);
      engageLock();

      // Correction loop: a missed / skipped / "לא ידעתי" exercise
      // returns after ~3 more exercises (or at the end), reshuffled,
      // at most MAX_CORRECTION_REPEATS times. ("לא בטוח" + correct
      // does NOT repeat inside the session; it joins the
      // return-next-session list instead — see needsReturn.)
      // A first correction is
      // guaranteed a slot by the reserve invariant; a repeat-of-a-
      // repeat is scheduled only if it does not take a slot reserved
      // for a first correction of another mistake.
      const needsRepeat = skipped || !correct || confidence === "unknown";
      const future = queue.slice(index + 1);
      const unansweredFirst = future.filter((p) => p.repeat === 0).length;
      let newQueue = queue;
      setRepeatGap(null);
      setRepeatBlocked(false);
      if (needsRepeat && presentation.repeat < MAX_CORRECTION_REPEATS) {
        const repeat = presentation.repeat + 1;
        if (
          canScheduleCorrection({
            plannedPresentations: queue.length,
            unansweredFirstPresentations: unansweredFirst,
            repeat,
          })
        ) {
          const repeatPresentation: Presentation = {
            exercise: shuffleExercise(
              catalog.find((e) => e.id === exercise.id) ?? exercise,
              { avoidCorrectIndex: exercise.correctIndex }
            ),
            repeat,
            key: `${exercise.id}-${repeat}`,
          };
          const at = correctionInsertIndex(
            index,
            queue.length,
            repeat,
            future.map((p) => p.repeat)
          );
          setRepeatGap(at - index - 1);
          newQueue = [...queue.slice(0, at), repeatPresentation, ...queue.slice(at)];
        } else {
          setRepeatBlocked(true);
        }
      } else if (needsRepeat) {
        setRepeatBlocked(true);
      }

      // Admit more exercises from the pool while the reserve
      // invariant holds. New material is deferred while correction
      // repeats are pending; whatever cannot be admitted stays in
      // the pool and is reported honestly as deferred.
      const remainingPool = [...pool];
      while (remainingPool.length > 0) {
        const nextExercise = remainingPool[0];
        const pendingCorrections = newQueue
          .slice(index + 1)
          .some((p) => p.repeat > 0);
        if (nextExercise.isNew && pendingCorrections) break;
        const futureFirst = newQueue
          .slice(index + 1)
          .filter((p) => p.repeat === 0).length;
        if (
          !canAdmitFromPool({
            plannedPresentations: newQueue.length,
            unansweredFirstPresentations: futureFirst,
          })
        ) {
          break;
        }
        remainingPool.shift();
        newQueue = [
          ...newQueue,
          {
            exercise: shuffleExercise(nextExercise),
            repeat: 0,
            key: `${nextExercise.id}-0`,
          },
        ];
      }
      setQueue(newQueue);
      setPool(remainingPool);
    },
    [
      presentation,
      exercise,
      answered,
      confidence,
      isOrder,
      orderPicked,
      selected,
      queue,
      index,
      pool,
      catalog,
      showHint,
      engageLock,
    ]
  );

  const check = useCallback(() => answer(false), [answer]);
  const skip = useCallback(() => answer(true), [answer]);

  const next = useCallback(() => {
    if (!queue || lockedRef.current) return;
    if (index + 1 >= queue.length) {
      finish(attempts, pool);
      return;
    }
    setIndex(index + 1);
    setConfidence(null);
    setSelected(null);
    setOrderPicked([]);
    setAnswered(false);
    setWasSkipped(false);
    setOrderScore(null);
    setRepeatGap(null);
    setRepeatBlocked(false);
    setShowHint(false);
    setReported(false);
    engageLock();
  }, [queue, index, finish, attempts, pool, engageLock]);

  const chooseConfidence = useCallback(
    (value: Confidence) => {
      if (lockedRef.current || answered) return;
      setConfidence(value);
      // Options appear where the confidence buttons were; lock
      // briefly so the second half of a double-tap cannot pick one.
      engageLock(350);
    },
    [answered, engageLock]
  );

  const pickOption = useCallback(
    (i: number) => {
      if (lockedRef.current || answered || !exercise) return;
      if (isOrder) {
        setOrderPicked((p) =>
          p.includes(i) ? p.filter((x) => x !== i) : [...p, i]
        );
      } else {
        setSelected(i);
      }
    },
    [answered, exercise, isOrder]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done || !exercise) return;
      // Never treat modified shortcuts (Ctrl+1, Cmd+Enter, ...) as answers.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest?.(
        'button, a, input, select, textarea, [contenteditable="true"], [role="button"], [role="link"]'
      );
      if (e.key === "Enter") {
        // Enter on a focused button/link/input belongs to that
        // element (דווח על טעות, רמז, ניווט...) — do not hijack it.
        if (interactive) return;
        e.preventDefault();
        if (e.repeat) return;
        if (answered) next();
        else if (confidence !== null) check();
        return;
      }
      if (e.repeat || answered) return;
      if (target?.closest?.('input, select, textarea, [contenteditable="true"]')) return;
      if (e.key === "0" && confidence !== null) {
        e.preventDefault();
        skip();
        return;
      }
      if (e.key < "1" || e.key > "4") return;
      const i = Number(e.key) - 1;
      if (confidence === null) {
        // Confidence stage: 1 = ידעתי, 2 = לא בטוח, 3 = לא ידעתי.
        const choice = CONFIDENCE_CHOICES[i];
        if (choice) {
          e.preventDefault();
          chooseConfidence(choice.value);
        }
      } else if (i < exercise.options.length) {
        e.preventDefault();
        pickOption(i);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, exercise, answered, confidence, check, skip, next, chooseConfidence, pickOption]);

  if (material === null || queue === null) {
    return <p className="muted">טוען…</p>;
  }

  if (!materialHasData(material)) {
    return (
      <div className="card corners space-y-4 p-8 text-center">
        <h1 className="foil font-display text-3xl font-bold">אין עדיין נתונים לחומר זה</h1>
        <Divider />
        <p>
          בחרת {materialLabel(material)} ({modeLabel[material.mode]}),
          אבל במטמון יש כרגע טקסט ותרגילים רק לברכות ב. — לכן אין כאן סשן לחומר שבחרת,
          ולא נציג את ברכות ב. כאילו זה מה שבחרת.
        </p>
        <Link href="/choose" className="btn-gold inline-block px-6 py-3">
          לשינוי חומר
        </Link>
      </div>
    );
  }

  if (done) {
    const firstAttempts = attempts.filter((a) => a.repeat === 0);
    const repeats = attempts.length - firstAttempts.length;
    const categories = (Object.keys(attemptCategoryLabel) as AttemptCategory[])
      .map((c) => ({
        label: attemptCategoryLabel[c],
        count: firstAttempts.filter((a) => categorizeAttempt(a) === c).length,
      }))
      .filter((c) => c.count > 0);
    const owedCount = new Set(
      attempts.filter(needsReturn).map((a) => a.exerciseId)
    ).size;
    return (
      <div className="card corners space-y-4 p-8 text-center">
        <div className="flex justify-center">
          <Medallion label="✓" size={88} />
        </div>
        <h1 className="foil font-display text-3xl font-bold">הסשן הסתיים</h1>
        <Divider />
        <p>
          בניסיון הראשון:{" "}
          {categories.map((c) => `${c.label} ${c.count}`).join(" · ")}
          {repeats > 0 ? `, ועוד ${repeats} חזרות תיקון בתוך הסשן` : ""}.
        </p>
        {pool.length > 0 ? (
          <p className="muted text-sm">
            {pool.length} תרגילים לא הוצגו בסשן הזה — המקום נשמר לחזרות
            תיקון של הטעויות, כדי שכל טעות תקבל חזרה. הם יחזרו בסשן הבא:
            מובטח להם מקום בתור ההתחלתי שלו, לפני תרגילי חזרה רגילים.
          </p>
        ) : (
          <p className="muted text-sm">כל החומר של הסשן הוצג.</p>
        )}
        {owedCount > 0 && (
          <p className="muted text-sm">
            {owedCount} תרגילים שטעית בהם, דילגת עליהם, סימנת ״לא ידעתי״ או
            ״לא בטוח״, או נעזרת בהם ברמז, יחזרו בסשן הבא — ויישארו ברשימה
            עד שתענה עליהם ״ידעתי וצדקתי״ ביום אחר.
          </p>
        )}
        <Link href="/summary" className="btn-gold inline-block px-6 py-3">
          לסיכום הסשן
        </Link>
      </div>
    );
  }

  if (!presentation || !exercise) return <p>אין תרגילים להיום.</p>;

  function reportError() {
    const raw = localStorage.getItem("gemara-error-reports");
    const list = raw ? JSON.parse(raw) : [];
    list.push({ exerciseId: exercise!.id, at: new Date().toISOString() });
    localStorage.setItem("gemara-error-reports", JSON.stringify(list));
    setReported(true);
  }

  const needsRepeatFeedback =
    answered && (wasSkipped || !wasCorrect || confidence === "unknown");
  const category: AttemptCategory | null =
    answered && confidence !== null
      ? categorizeAttempt({
          exerciseId: exercise.id,
          confidence,
          correct: wasCorrect,
          at: "",
          repeat: presentation.repeat,
          skipped: wasSkipped,
          hintUsed: showHint,
        })
      : null;
  const feedbackHeading = wasSkipped
    ? "דילגת — לא נספר כידע."
    : category === "known-correct"
      ? "נכון — ידעת."
      : category === "correct-not-confident"
        ? confidence === "unknown"
          ? "צדקת בניחוש — לא נספר כידע."
          : "נכון, אבל סימנת ״לא בטוח״ — לא נספר כידע מלא."
        : category === "correct-with-hint"
          ? "נכון, עם רמז — לא נספר כידע מלא."
          : isOrder && orderScore !== null
            ? `לא מדויק — ${orderScore} מתוך ${exercise.options.length} שלבים במקום הנכון.`
            : "לא נכון.";
  const feedbackClass =
    category === "known-correct"
      ? "feedback-correct"
      : category === "wrong-or-skipped"
        ? "feedback-wrong"
        : "notice";

  // "מכסת החזרות הושלמה" is claimed only when every review exercise
  // has actually had its first presentation before new material starts.
  const reviewsDone = catalog
    .filter((e) => !e.isNew)
    .every((e) => attempts.some((a) => a.exerciseId === e.id && a.repeat === 0));
  const isFirstNew =
    exercise.isNew === true &&
    presentation.repeat === 0 &&
    !attempts.some(
      (a) =>
        a.repeat === 0 &&
        a.exerciseId !== exercise.id &&
        catalog.find((e) => e.id === a.exerciseId)?.isNew
    );

  return (
    <div className="space-y-5">
      <div className="muted flex items-center justify-between text-sm">
        <span>
          בוצעו {attempts.length} מתוך מכסה של {MAX_REVIEWS_PER_SESSION} הצגות
        </span>
        <span>
          {modeLabel[material.mode]} · {exercise.kindLabel} · {exercise.ref}
          {presentation.repeat > 0
            ? " · חזרת תיקון"
            : exercise.isNew
              ? " · חומר חדש"
              : " · חזרה"}
        </span>
      </div>
      <div
        className="progress-track h-2.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-label="התקדמות בסשן"
        aria-valuemin={0}
        aria-valuemax={MAX_REVIEWS_PER_SESSION}
        aria-valuenow={attempts.length}
      >
        <div
          className="progress-bar h-full transition-all"
          style={{ width: `${(attempts.length / MAX_REVIEWS_PER_SESSION) * 100}%` }}
        />
      </div>
      <p className="muted text-sm">
        הפס מול מכסה קבועה של {MAX_REVIEWS_PER_SESSION} הצגות, כולל חזרות
        תיקון — לכן הוא לא הולך אחורה. הסשן יכול להסתיים לפני המכסה אם כל
        החומר הוצג
        {pool.length > 0
          ? `; עוד ${pool.length} תרגילים ממתינים וייכנסו רק אם יישאר מקום גם לחזרת התיקון שלהם, אחרת יידחו לסשן הבא`
          : ""}
        .
      </p>

      {isFirstNew && (
        <p className="notice rounded-xl px-4 py-2 text-sm">
          {reviewsDone
            ? "מכסת החזרות הושלמה — עכשיו מקטע חדש."
            : "מקטע חדש — עוד יש חזרות שיחזרו בסשן הבא."}
        </p>
      )}

      <section className="card corners p-6">
        <h1 className="font-display text-xl font-bold">{exercise.prompt}</h1>
        {exercise.quote && (
          <p className="gemara-text quote-box mt-4 rounded-xl px-4 py-3">
            {exercise.quote}
          </p>
        )}

        {confidence === null ? (
          <div className="mt-5">
            <p className="muted text-sm">
              חשוב על התשובה בראש, ואז סמן — האפשרויות ייחשפו רק אחרי הסימון.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {CONFIDENCE_CHOICES.map((choice, i) => (
                <button
                  key={choice.value}
                  type="button"
                  disabled={locked}
                  onClick={() => chooseConfidence(choice.value)}
                  className="option rounded-xl px-3 py-4 text-center"
                >
                  <span className="muted block text-sm">{i + 1}.</span>
                  <span className="block font-bold">{confidenceLabel[choice.value]}</span>
                  <span className="muted block text-sm">{choice.sub}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <p className="muted mt-4 text-sm">סימנת: {confidenceLabel[confidence]}</p>
            <div className="mt-3 space-y-3">
              {exercise.options.map((option, i) => {
                const pickedOrderPos = orderPicked.indexOf(i);
                const isPicked = isOrder ? pickedOrderPos >= 0 : selected === i;
                const isCorrectOption = isOrder
                  ? pickedOrderPos >= 0 && exercise.correctOrder?.[pickedOrderPos] === i
                  : i === exercise.correctIndex;
                let cls = "option";
                if (answered && !isOrder && isCorrectOption) cls = "option option-correct";
                else if (answered && isPicked && isCorrectOption) cls = "option option-correct";
                else if (answered && isPicked && !isCorrectOption)
                  cls = "option option-wrong";
                else if (isPicked) cls = "option option-selected";

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={answered || locked}
                    aria-pressed={isPicked}
                    onClick={() => pickOption(i)}
                    className={`gemara-text block w-full rounded-xl px-4 py-3 text-start ${cls}`}
                  >
                    {isOrder && pickedOrderPos >= 0 && (
                      <span className="medallion ms-0 me-2 inline-flex h-7 w-7 items-center justify-center align-middle text-sm font-bold">
                        {pickedOrderPos + 1}
                      </span>
                    )}
                    {!isOrder && <span className="muted me-2 text-sm">{i + 1}.</span>}
                    {option}
                  </button>
                );
              })}
            </div>

            {!answered && (
              <div className="mt-4 flex items-center gap-4">
                {exercise.hint &&
                  (showHint ? (
                    <p className="muted text-sm">רמז: {exercise.hint}</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="link-gold text-sm"
                    >
                      רמז
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={locked}
                  onClick={skip}
                  className="muted text-sm underline"
                >
                  דלג / לא יודע
                </button>
              </div>
            )}
          </>
        )}

        {answered && (
          <div
            className={`mt-5 rounded-xl px-4 py-3 ${feedbackClass}`}
            role="status"
            aria-live="polite"
          >
            <p className="font-bold">
              {feedbackHeading}
              {isOrder && wasCorrect && orderScore !== null
                ? ` ${orderScore} מתוך ${exercise.options.length} שלבים במקום הנכון.`
                : ""}
            </p>
            {isOrder && exercise.correctOrder && (
              <ol className="mt-2 space-y-1">
                {exercise.correctOrder.map((optionIdx, pos) => {
                  const stepCorrect = orderPicked[pos] === optionIdx;
                  return (
                    <li
                      key={pos}
                      className={`gemara-text rounded-lg px-3 py-2 ${
                        wasSkipped
                          ? "notice"
                          : stepCorrect
                            ? "feedback-correct"
                            : "feedback-wrong"
                      }`}
                    >
                      {pos + 1}. {exercise.options[optionIdx]}{" "}
                      <span className="text-sm font-bold">
                        {wasSkipped
                          ? "השלב הנכון"
                          : stepCorrect
                            ? "✓ במקום"
                            : "✗ לא במקום שבחרת"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            <p className="mt-2">{exercise.explanation}</p>
            <p className="gemara-text quote-box mt-2 rounded-lg px-3 py-2">
              {exercise.sourceQuote}
            </p>
            {needsRepeatFeedback && (
              <p className="muted mt-2 text-sm">
                {repeatGap !== null
                  ? repeatGap === 0
                    ? "התרגיל יחזור מיד בהמשך הסשן הזה, עם אפשרויות מעורבבות מחדש."
                    : `התרגיל יחזור אחרי עוד ${repeatGap} תרגילים בסשן הזה, עם אפשרויות מעורבבות מחדש.`
                  : repeatBlocked && presentation.repeat === 0
                    ? `לא נשאר מקום לחזרת תיקון בסשן הזה (מכסת ${MAX_REVIEWS_PER_SESSION} הצגות) — התרגיל יחזור בסשן הבא.`
                    : "זו כבר הייתה חזרת תיקון, ולא נשאר מקום לחזרה נוספת בסשן בלי לדחוק חזרות ראשונות של טעויות אחרות — התרגיל יחזור בסשן הבא."}
              </p>
            )}
            {!needsRepeatFeedback &&
              wasCorrect &&
              (showHint || confidence === "unsure") && (
                <p className="muted mt-2 text-sm">
                  {showHint
                    ? "נעזרת ברמז, אז התרגיל יחזור בסשן הבא לבדיקה בלי רמז."
                    : "סימנת ״לא בטוח״, אז התרגיל יחזור בסשן הבא — בלי חזרת תיקון בתוך הסשן הזה."}
                </p>
              )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={reportError}
            disabled={reported}
            className="muted text-sm underline disabled:no-underline"
          >
            {reported ? "הדיווח נשמר" : "דווח על טעות"}
          </button>
          {answered ? (
            <button
              type="button"
              onClick={next}
              disabled={locked}
              className="btn-gold px-6 py-3"
            >
              {index + 1 >= queue.length ? "סיום" : "הבא"}
            </button>
          ) : (
            <button
              type="button"
              onClick={check}
              disabled={
                locked ||
                confidence === null ||
                (isOrder
                  ? orderPicked.length !== exercise.options.length
                  : selected === null)
              }
              className="btn-gold px-6 py-3"
            >
              בדוק
            </button>
          )}
        </div>
      </section>

      <p className="muted text-sm">
        {confidence === null
          ? "מקלדת: 1 ידעתי · 2 לא בטוח · 3 לא ידעתי."
          : "מקלדת: 1–4 לבחירה, 0 לדילוג, Enter לבדיקה ולהמשך (כשאין כפתור בפוקוס)."}
      </p>
    </div>
  );
}
