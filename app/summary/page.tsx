"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { sampleExercises } from "@/lib/sample-data";
import type { SessionResult } from "@/lib/types";

export default function SummaryPage() {
  const [result, setResult] = useState<SessionResult | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("gemara-last-session");
    if (raw) {
      try {
        setResult(JSON.parse(raw));
      } catch {
        setResult(null);
      }
    }
  }, []);

  const wrong = result
    ? sampleExercises.filter((e) => result.wrongIds.includes(e.id))
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">סיכום סשן</h1>

      {result ? (
        <>
          <section className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-lg">
              ידעת <strong>{result.correct}</strong> מתוך <strong>{result.total}</strong>.
            </p>
            {wrong.length > 0 ? (
              <>
                <p className="mt-3 font-medium">מה שטעית בו יחזור מחר:</p>
                <ul className="mt-2 list-disc space-y-1 ps-5">
                  {wrong.map((e) => (
                    <li key={e.id}>
                      {e.kindLabel} · {e.ref} — {e.prompt}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3">הכול נכון. החזרות הבאות יתוזמנו למרווח ארוך יותר.</p>
            )}
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="font-bold">דף חזרה לשבת</h2>
            <div className="mt-3 space-y-3">
              {sampleExercises.map((e) => (
                <div key={e.id}>
                  <p className="font-medium">
                    {e.kindLabel} · {e.ref}
                  </p>
                  <p className="gemara-text">{e.sourceQuote}</p>
                  <p className="text-sm text-stone-600 dark:text-stone-400">{e.explanation}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print mt-4 rounded-xl bg-amber-700 px-6 py-3 font-bold text-white hover:bg-amber-800"
            >
              הדפס דף חזרה לשבת
            </button>
          </section>
        </>
      ) : (
        <p>
          עוד לא סיימת סשן.{" "}
          <Link href="/session" className="font-bold text-amber-700 dark:text-amber-400">
            התחל חזרה
          </Link>
        </p>
      )}
    </div>
  );
}
