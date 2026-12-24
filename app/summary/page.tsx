"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { sampleExercises } from "@/lib/sample-data";
import type { SessionResult } from "@/lib/types";
import { Divider } from "@/components/Ornaments";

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
      <h1 className="foil font-display text-3xl font-bold">סיכום סשן</h1>
      <Divider />

      {result ? (
        <>
          <section className="card corners p-6">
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

          <section className="card corners p-6">
            <h2 className="font-display text-xl font-bold">דף חזרה לשבת</h2>
            <div className="mt-3 space-y-3">
              {sampleExercises.map((e) => (
                <div key={e.id}>
                  <p className="font-medium">
                    {e.kindLabel} · {e.ref}
                  </p>
                  <p className="gemara-text">{e.sourceQuote}</p>
                  <p className="muted text-sm">{e.explanation}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-gold no-print mt-4 px-6 py-3"
            >
              הדפס דף חזרה לשבת
            </button>
          </section>
        </>
      ) : (
        <p>
          עוד לא סיימת סשן.{" "}
          <Link href="/session" className="link-gold">
            התחל חזרה
          </Link>
        </p>
      )}
    </div>
  );
}
