"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { sampleExercises } from "@/lib/sample-data";
import { buildSessionQueue } from "@/lib/session";
import type { Exercise } from "@/lib/types";
import { Divider, Medallion } from "@/components/Ornaments";

export default function SessionPage() {
  const queue = useMemo(() => buildSessionQueue(sampleExercises), []);
  // Reviews first (urgent first, capped at 20); new material only after.
  const exercises = useMemo(
    () => [...queue.reviews, ...queue.newMaterial],
    [queue]
  );

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [orderPicked, setOrderPicked] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [reported, setReported] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const exercise: Exercise | undefined = exercises[index];
  const isOrder = exercise?.kind === "order";
  const isNewMaterial = exercise?.isNew === true;

  const finish = useCallback(
    (finalCorrect: number, finalWrong: string[]) => {
      localStorage.setItem(
        "gemara-last-session",
        JSON.stringify({
          total: exercises.length,
          correct: finalCorrect,
          wrongIds: finalWrong,
          finishedAt: new Date().toISOString(),
        })
      );
      setDone(true);
    },
    [exercises.length]
  );

  const check = useCallback(() => {
    if (!exercise || answered) return;
    let correct = false;
    if (isOrder && exercise.correctOrder) {
      correct =
        orderPicked.length === exercise.correctOrder.length &&
        orderPicked.every((v, i) => v === exercise.correctOrder![i]);
    } else if (selected !== null) {
      correct = selected === exercise.correctIndex;
    } else {
      return;
    }
    setWasCorrect(correct);
    setAnswered(true);
    if (correct) setCorrectCount((c) => c + 1);
    else setWrongIds((w) => [...w, exercise.id]);
  }, [exercise, answered, isOrder, orderPicked, selected]);

  const next = useCallback(() => {
    if (index + 1 >= exercises.length) {
      finish(correctCount, wrongIds);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setOrderPicked([]);
    setAnswered(false);
    setShowHint(false);
    setReported(false);
  }, [index, exercises.length, finish, correctCount, wrongIds]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done || !exercise) return;
      if (e.key >= "1" && e.key <= "4" && !answered && !isOrder) {
        const i = Number(e.key) - 1;
        if (i < exercise.options.length) setSelected(i);
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        if (answered) next();
        else check();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, exercise, answered, isOrder, check, next]);

  if (done) {
    return (
      <div className="card corners space-y-4 p-8 text-center">
        <div className="flex justify-center">
          <Medallion label="✓" size={88} />
        </div>
        <h1 className="foil font-display text-3xl font-bold">החזרה הושלמה</h1>
        <Divider />
        <p>
          {correctCount} מתוך {exercises.length} נכון.
        </p>
        <Link
          href="/summary"
          className="btn-gold inline-block px-6 py-3"
        >
          לסיכום הסשן
        </Link>
      </div>
    );
  }

  if (!exercise) return <p>אין תרגילים להיום.</p>;

  function reportError() {
    const raw = localStorage.getItem("gemara-error-reports");
    const list = raw ? JSON.parse(raw) : [];
    list.push({ exerciseId: exercise!.id, at: new Date().toISOString() });
    localStorage.setItem("gemara-error-reports", JSON.stringify(list));
    setReported(true);
  }

  return (
    <div className="space-y-5">
      <div className="muted flex items-center justify-between text-sm">
        <span>
          תרגיל {index + 1} מתוך {exercises.length}
        </span>
        <span>
          {exercise.kindLabel} · {exercise.ref}
          {isNewMaterial ? " · חומר חדש" : " · חזרה"}
        </span>
      </div>
      <div className="progress-track h-2.5 overflow-hidden rounded-full">
        <div
          className="progress-bar h-full transition-all"
          style={{ width: `${((index + (answered ? 1 : 0)) / exercises.length) * 100}%` }}
        />
      </div>

      {isNewMaterial && index > 0 && (
        <p className="notice rounded-xl px-4 py-2 text-sm">
          מכסת החזרות הושלמה — עכשיו מקטע חדש.
        </p>
      )}

      <section className="card corners p-6">
        <h1 className="font-display text-xl font-bold">{exercise.prompt}</h1>
        {exercise.quote && (
          <p className="gemara-text quote-box mt-4 rounded-xl px-4 py-3">
            {exercise.quote}
          </p>
        )}

        <div className="mt-5 space-y-3">
          {exercise.options.map((option, i) => {
            const pickedOrderPos = orderPicked.indexOf(i);
            const isPicked = isOrder ? pickedOrderPos >= 0 : selected === i;
            const isCorrectOption = isOrder
              ? exercise.correctOrder?.[pickedOrderPos] === i
              : i === exercise.correctIndex;
            let cls = "option";
            if (answered && isCorrectOption) cls = "option option-correct";
            else if (answered && isPicked && !isCorrectOption)
              cls = "option option-wrong";
            else if (isPicked) cls = "option option-selected";

            return (
              <button
                key={i}
                type="button"
                disabled={answered}
                onClick={() => {
                  if (isOrder) {
                    setOrderPicked((p) =>
                      p.includes(i) ? p.filter((x) => x !== i) : [...p, i]
                    );
                  } else {
                    setSelected(i);
                  }
                }}
                className={`gemara-text block w-full rounded-xl px-4 py-3 text-start ${cls}`}
              >
                {isOrder && pickedOrderPos >= 0 && (
                  <span className="medallion ms-0 me-2 inline-flex h-7 w-7 items-center justify-center align-middle text-sm font-bold">
                    {pickedOrderPos + 1}
                  </span>
                )}
                {!isOrder && (
                  <span className="muted me-2 text-sm">{i + 1}.</span>
                )}
                {option}
              </button>
            );
          })}
        </div>

        {exercise.hint && !answered && (
          <div className="mt-4">
            {showHint ? (
              <p className="muted text-sm">רמז: {exercise.hint}</p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="link-gold text-sm"
              >
                רמז
              </button>
            )}
          </div>
        )}

        {answered && (
          <div
            className={`mt-5 rounded-xl px-4 py-3 ${
              wasCorrect ? "feedback-correct" : "feedback-wrong"
            }`}
          >
            <p className="font-bold">{wasCorrect ? "נכון." : "לא נכון."}</p>
            <p className="mt-1">{exercise.explanation}</p>
            <p className="gemara-text quote-box mt-2 rounded-lg px-3 py-2">
              {exercise.sourceQuote}
            </p>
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
              className="btn-gold px-6 py-3"
            >
              {index + 1 >= exercises.length ? "סיום" : "הבא"}
            </button>
          ) : (
            <button
              type="button"
              onClick={check}
              disabled={isOrder ? orderPicked.length !== exercise.options.length : selected === null}
              className="btn-gold px-6 py-3"
            >
              בדוק
            </button>
          )}
        </div>
      </section>

      <p className="muted text-sm">
        מקלדת: 1–4 לבחירה, Enter לבדיקה ולהמשך.
      </p>
    </div>
  );
}
