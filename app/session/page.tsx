"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { sampleExercises } from "@/lib/sample-data";
import { buildSessionQueue } from "@/lib/session";
import type { Exercise } from "@/lib/types";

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
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-bold">החזרה הושלמה</h1>
        <p>
          {correctCount} מתוך {exercises.length} נכון.
        </p>
        <Link
          href="/summary"
          className="inline-block rounded-xl bg-amber-700 px-6 py-3 font-bold text-white hover:bg-amber-800"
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
      <div className="flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
        <span>
          תרגיל {index + 1} מתוך {exercises.length}
        </span>
        <span>
          {exercise.kindLabel} · {exercise.ref}
          {isNewMaterial ? " · חומר חדש" : " · חזרה"}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div
          className="h-full bg-amber-600 transition-all"
          style={{ width: `${((index + (answered ? 1 : 0)) / exercises.length) * 100}%` }}
        />
      </div>

      {isNewMaterial && index > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm dark:bg-amber-950">
          מכסת החזרות הושלמה — עכשיו מקטע חדש.
        </p>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h1 className="text-xl font-bold">{exercise.prompt}</h1>
        {exercise.quote && (
          <p className="gemara-text mt-4 rounded-xl bg-stone-100 px-4 py-3 dark:bg-stone-800">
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
            let cls =
              "border-stone-300 bg-white hover:border-amber-600 dark:border-stone-700 dark:bg-stone-900";
            if (answered && isCorrectOption)
              cls = "border-green-600 bg-green-50 dark:bg-green-950";
            else if (answered && isPicked && !isCorrectOption)
              cls = "border-red-600 bg-red-50 dark:bg-red-950";
            else if (isPicked)
              cls = "border-amber-700 bg-amber-50 dark:border-amber-500 dark:bg-amber-950";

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
                className={`gemara-text block w-full rounded-xl border px-4 py-3 text-start ${cls}`}
              >
                {isOrder && pickedOrderPos >= 0 && (
                  <span className="ms-0 me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-700 text-sm font-bold text-white">
                    {pickedOrderPos + 1}
                  </span>
                )}
                {!isOrder && (
                  <span className="me-2 text-sm text-stone-400">{i + 1}.</span>
                )}
                {option}
              </button>
            );
          })}
        </div>

        {exercise.hint && !answered && (
          <div className="mt-4">
            {showHint ? (
              <p className="text-sm text-stone-600 dark:text-stone-400">רמז: {exercise.hint}</p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="text-sm font-medium text-amber-700 dark:text-amber-400"
              >
                רמז
              </button>
            )}
          </div>
        )}

        {answered && (
          <div
            className={`mt-5 rounded-xl px-4 py-3 ${
              wasCorrect
                ? "bg-green-50 dark:bg-green-950"
                : "bg-red-50 dark:bg-red-950"
            }`}
          >
            <p className="font-bold">{wasCorrect ? "נכון." : "לא נכון."}</p>
            <p className="mt-1">{exercise.explanation}</p>
            <p className="gemara-text mt-2 border-s-4 border-amber-600 ps-3 text-stone-700 dark:text-stone-300">
              {exercise.sourceQuote}
            </p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={reportError}
            disabled={reported}
            className="text-sm text-stone-500 underline disabled:no-underline dark:text-stone-400"
          >
            {reported ? "הדיווח נשמר" : "דווח על טעות"}
          </button>
          {answered ? (
            <button
              type="button"
              onClick={next}
              className="rounded-xl bg-amber-700 px-6 py-3 font-bold text-white hover:bg-amber-800"
            >
              {index + 1 >= exercises.length ? "סיום" : "הבא"}
            </button>
          ) : (
            <button
              type="button"
              onClick={check}
              disabled={isOrder ? orderPicked.length !== exercise.options.length : selected === null}
              className="rounded-xl bg-amber-700 px-6 py-3 font-bold text-white hover:bg-amber-800 disabled:opacity-40"
            >
              בדוק
            </button>
          )}
        </div>
      </section>

      <p className="text-sm text-stone-500 dark:text-stone-400">
        מקלדת: 1–4 לבחירה, Enter לבדיקה ולהמשך.
      </p>
    </div>
  );
}
