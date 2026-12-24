"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { berakhot2aExercises } from "@/lib/catalog";
import {
  lastSession,
  loadHistory,
  materialLabel,
  returningExerciseIds,
} from "@/lib/storage";
import {
  attemptCategoryLabel,
  categorizeAttempt,
  confidenceLabel,
  needsReturn,
  type AttemptCategory,
  type Confidence,
  type SessionRecord,
} from "@/lib/types";
import { Divider } from "@/components/Ornaments";

export default function SummaryPage() {
  const [history, setHistory] = useState<SessionRecord[] | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  if (history === null) return <p className="muted">טוען…</p>;

  const result = lastSession(history);
  const returningIds = returningExerciseIds(history);
  // Keep returningExerciseIds order (oldest uncorrected mistake first).
  const returning = returningIds.flatMap(
    (id) => berakhot2aExercises.find((e) => e.id === id) ?? []
  );
  const everNeededReturn = history.some((s) => s.attempts.some(needsReturn));
  const attemptedIds = result
    ? [...new Set(result.attempts.map((a) => a.exerciseId))]
    : [];
  const attempted = berakhot2aExercises.filter((e) => attemptedIds.includes(e.id));
  const firstAttempts = result?.attempts.filter((a) => a.repeat === 0) ?? [];
  const confidenceCounts = (Object.keys(confidenceLabel) as Confidence[]).map(
    (c) => ({
      label: confidenceLabel[c],
      count: firstAttempts.filter((a) => a.confidence === c).length,
    })
  );
  // Honest breakdown recomputed from attempts (also for older saved
  // sessions): a correct guess is never counted as "ידעתי".
  const categoryCounts = (
    Object.keys(attemptCategoryLabel) as AttemptCategory[]
  ).map((c) => ({
    label: attemptCategoryLabel[c],
    count: firstAttempts.filter((a) => categorizeAttempt(a) === c).length,
  }));
  // Keep deferred order; each entry is identified by its prompt below,
  // since kind + ref alone repeat (e.g. several "שאלת הבנה · ברכות ב.").
  const deferred = (result?.deferredIds ?? []).flatMap(
    (id) => berakhot2aExercises.find((e) => e.id === id) ?? []
  );

  return (
    <div className="space-y-6">
      <h1 className="foil font-display text-3xl font-bold">סיכום סשן</h1>
      <Divider />

      {result ? (
        <>
          <section className="card corners p-6">
            <p className="muted text-sm">
              {materialLabel(result.material)} ·{" "}
              {new Date(result.finishedAt).toLocaleString("he-IL")}
            </p>
            <p className="mt-2 text-lg">
              בניסיון הראשון, מתוך <strong>{result.total}</strong> תרגילים:{" "}
              {categoryCounts
                .map((c) => `${c.label} ${c.count}`)
                .join(" · ")}
              {result.presentations > result.total
                ? ` (${result.presentations} הצגות בסך הכול, כולל חזרות תיקון)`
                : ""}
              .
            </p>
            {deferred.length > 0 && (
              <>
                <p className="muted mt-2 text-sm">
                  {deferred.length} תרגילים לא הוצגו בסשן הזה — המקום נשמר
                  לחזרות תיקון של הטעויות. הם יחזרו בסשן הבא, עם מקום
                  מובטח בתור ההתחלתי שלו לפני תרגילי חזרה רגילים:
                </p>
                <ul className="muted mt-1 list-disc space-y-1 ps-5 text-sm">
                  {deferred.map((e) => (
                    <li key={e.id}>
                      {e.kindLabel} · {e.ref} — {e.prompt}
                  {e.quote && <span className="gemara-text"> ״{e.quote}״</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="muted mt-2 text-sm">
              ביטחון בניסיון הראשון:{" "}
              {confidenceCounts.map((c) => `${c.label} ${c.count}`).join(" · ")}
            </p>
            {returning.length > 0 ? (
              <>
                <p className="mt-3 font-medium">
                  יחזור בסשן הבא — טעויות, דילוגים, ״{confidenceLabel.unknown}״
                  (כולל ניחוש נכון), ״{confidenceLabel.unsure}״ ותשובות עם
                  רמז, שטרם תוקנו ״ידעתי וצדקתי״ ביום אחרי הטעות האחרונה:
                </p>
                <ul className="mt-2 list-disc space-y-1 ps-5">
                  {returning.map((e) => (
                    <li key={e.id}>
                      {e.kindLabel} · {e.ref} — {e.prompt}
                  {e.quote && <span className="gemara-text"> ״{e.quote}״</span>}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3">
                {everNeededReturn
                  ? `אין תרגילים שמחכים לחזרה: כל טעות קודמת כבר תוקנה ביום אחר, ובסשן הזה לא טעית, לא דילגת, לא סימנת ״${confidenceLabel.unknown}״ או ״${confidenceLabel.unsure}״ ולא נעזרת ברמז.`
                  : "אין תרגילים שמחכים לחזרה — עד כה לא הייתה טעות, דילוג, ״לא ידעתי״, ״לא בטוח״ או תשובה עם רמז שמחייבים חזרה."}
              </p>
            )}
          </section>

          <section className="card corners p-6">
            <h2 className="font-display text-xl font-bold">דף חזרה לשבת</h2>
            <p className="muted mt-1 text-sm">
              התרגילים מהסשן האחרון, עם הציטוט מהמקור.
            </p>
            <div className="mt-3 space-y-3">
              {attempted.map((e) => (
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
          עוד לא סיימת סשן, אז אין סיכום ואין עדיין מה שיחזור בסשן הבא.{" "}
          <Link href="/session" className="link-gold">
            התחל חזרה
          </Link>
        </p>
      )}
    </div>
  );
}
