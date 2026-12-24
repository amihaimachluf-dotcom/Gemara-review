"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  berakhot2aExercises,
  SESSION_EXERCISE_COUNT,
} from "@/lib/catalog";
import { MAX_REVIEWS_PER_SESSION } from "@/lib/session";
import { currentDaf } from "@/lib/daf-data";
import {
  computeStreak,
  lastSession,
  loadHistory,
  loadMaterial,
  materialHasData,
  materialLabel,
  modeLabel,
  returningExerciseIds,
} from "@/lib/storage";
import { needsReturn, type Material, type SessionRecord } from "@/lib/types";
import { Divider, Medallion } from "@/components/Ornaments";

export default function HomePage() {
  const [material, setMaterial] = useState<Material | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);

  useEffect(() => {
    setMaterial(loadMaterial());
    setHistory(loadHistory());
  }, []);

  if (material === null) return <p className="muted">טוען…</p>;

  const hasData = materialHasData(material);
  const streak = computeStreak(history);
  const last = lastSession(history);
  const returningIds = returningExerciseIds(history);
  // Keep returningExerciseIds order (oldest uncorrected mistake first).
  const returning = returningIds.flatMap(
    (id) => berakhot2aExercises.find((e) => e.id === id) ?? []
  );
  const everNeededReturn = history.some((s) => s.attempts.some(needsReturn));
  // A session presents SESSION_EXERCISE_COUNT exercises selected from
  // the generated pool + hand-written ones; the pool itself is larger
  // and the selection varies between runs.
  const exerciseCount = SESSION_EXERCISE_COUNT;
  // Realistic pace: marking confidence, answering and reading the
  // explanation takes roughly 45-60 seconds per presentation, and a
  // session runs from all first tries up to the 20-presentation cap
  // when correction repeats are needed.
  const minutesLow = Math.max(1, Math.round(exerciseCount * 0.75));
  const minutesHigh = Math.round(MAX_REVIEWS_PER_SESSION * 0.75);

  return (
    <div className="space-y-6">
      <section className="card corners p-6 pt-8 text-center">
        <div className="mb-4 flex justify-center">
          <Medallion
            label={material.masechet}
            sub={`${material.fromDaf} – ${material.toDaf}`}
          />
        </div>
        <h1 className="foil font-display text-3xl font-bold">החזרה של היום</h1>
        <div className="mx-auto my-4 max-w-xs">
          <Divider />
        </div>
        {hasData ? (
          <>
            <p className="muted">
              עד {exerciseCount} תרגילים על ברכות ב. ({modeLabel[material.mode]}),
              נבחרים בכל הרצה ממאגר תרגילים שנוצרים מהטקסט עצמו, במכסה של{" "}
              {MAX_REVIEWS_PER_SESSION} הצגות כולל חזרות תיקון —
              כ־{minutesLow}–{minutesHigh} דקות. אם יהיו הרבה טעויות, חלק
              מהתרגילים האחרונים יידחו לסשן הבא כדי שכל טעות תקבל חזרת תיקון.
              {returning.length > 0
                ? ` ${returning.length} תרגילים שטרם תוקנו יחזרו קודם.`
                : ""}
            </p>
            {material.toDaf !== "ב." && (
              <p className="muted mt-1 text-sm">
                שים לב: מתוך הטווח שבחרת יש במטמון כרגע נתונים רק לברכות ב.
              </p>
            )}
            <Link
              href="/session"
              className="btn-gold font-display mt-5 block px-6 py-4 text-center text-xl"
            >
              התחל חזרה
            </Link>
          </>
        ) : (
          <>
            <p className="muted">
              אין עדיין נתונים לחומר זה ({materialLabel(material)}). במטמון יש כרגע
              טקסט ותרגילים רק לברכות ב., ולכן אין סשן לחומר שבחרת.
            </p>
            <Link
              href="/choose"
              className="btn-gold font-display mt-5 block px-6 py-4 text-center text-xl"
            >
              לשינוי חומר
            </Link>
          </>
        )}
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="card-plain p-5">
          <p className="muted text-sm">החומר שלי</p>
          <p className="mt-1 text-xl font-bold">{materialLabel(material)}</p>
          <p className="muted text-sm">{modeLabel[material.mode]}</p>
          <Link href="/choose" className="link-gold mt-2 inline-block text-sm">
            שינוי חומר
          </Link>
        </div>
        <div className="card-plain p-5">
          <p className="muted text-sm">רצף ימים</p>
          <p className="mt-1 text-xl font-bold">
            {streak === 0 ? "עוד לא התחיל" : streak === 1 ? "יום אחד" : `${streak} ימים`}
          </p>
          <p className="muted text-sm">
            {history.length === 0
              ? "סשן היום יתחיל את הרצף."
              : "מחושב מהסשנים שסיימת בפועל. הקפאת שבת וחגים תגיע בהמשך."}
          </p>
        </div>
      </section>

      <section className="card corners p-6">
        <h2 className="font-display mb-1 text-xl font-bold">מה חוזר בסשן הבא</h2>
        {!last ? (
          <p className="muted">
            עוד לא סיימת סשן, אז אין עדיין מה שיחזור בסשן הבא. אחרי הסשן
            הראשון יופיעו כאן התרגילים שתטעה בהם, תדלג עליהם, שתסמן
            ״לא ידעתי״ או ״לא בטוח״, או שתיעזר בהם ברמז — והם יישארו כאן
            עד שתענה עליהם ״ידעתי וצדקתי״ ביום אחר.
          </p>
        ) : returning.length === 0 ? (
          <p className="muted">
            {everNeededReturn
              ? "אין תרגילים שמחכים לחזרה — כל טעות קודמת כבר תוקנה ביום אחר."
              : "אין תרגילים שמחכים לחזרה — עד כה לא הייתה טעות, דילוג, ״לא ידעתי״, ״לא בטוח״ או תשובה עם רמז שמחייבים חזרה."}
          </p>
        ) : (
          <>
            <p className="muted mb-2 text-sm">
              טעויות, דילוגים, ״לא ידעתי״, ״לא בטוח״ ותשובות עם רמז שטרם
              תוקנו ״ידעתי וצדקתי״ ביום אחרי הטעות האחרונה (סשן נקי באותו
              יום לא מוחק אותם):
            </p>
            <ul className="list-disc space-y-1 ps-5">
              {returning.map((e) => (
                <li key={e.id}>
                  {e.kindLabel} · {e.ref} — {e.prompt}
                  {e.quote && <span className="gemara-text"> ״{e.quote}״</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {hasData && (
        <section className="card corners p-6">
          <h2 className="font-display mb-1 text-xl font-bold">הדף שלי: {currentDaf.heRef}</h2>
          <p className="muted mb-3 text-sm">
            {currentDaf.gemara.segments.length} מקטעים, טקסט אמיתי מגרסת Wikisource
            Talmud Bavli דרך Sefaria (CC BY-SA), שמור במטמון בפרויקט.
          </p>
          <details>
            <summary className="link-gold cursor-pointer">הצג את טקסט הדף</summary>
            <ol className="mt-3 space-y-3">
              {currentDaf.gemara.segments.map((seg) => (
                <li key={seg.index} className="gemara-text">
                  {seg.text}
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}
    </div>
  );
}
