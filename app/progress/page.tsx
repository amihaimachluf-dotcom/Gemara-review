"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { berakhot2aExercises } from "@/lib/catalog";
import { currentDaf } from "@/lib/daf-data";
import {
  computeStreak,
  loadHistory,
  loadMaterial,
  materialHasData,
  materialLabel,
  progressByExercise,
  returningExerciseIds,
} from "@/lib/storage";
import {
  confidenceLabel,
  isKnownCorrect,
  needsReturn,
  type Material,
  type SessionRecord,
} from "@/lib/types";
import { Divider } from "@/components/Ornaments";

export default function ProgressPage() {
  const [material, setMaterial] = useState<Material | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);

  useEffect(() => {
    setMaterial(loadMaterial());
    setHistory(loadHistory());
  }, []);

  if (material === null) return <p className="muted">טוען…</p>;

  const byExercise = progressByExercise(history);
  const answered = berakhot2aExercises.filter((e) => byExercise.has(e.id));
  const totalAttempts = history.reduce((sum, s) => sum + s.attempts.length, 0);
  const knownCorrectAttempts = history.reduce(
    (sum, s) => sum + s.attempts.filter(isKnownCorrect).length,
    0
  );
  const segmentsTouched = new Set(
    answered.flatMap((e) => e.segmentIndexes)
  ).size;
  const totalSegments = currentDaf.gemara.segments.length;
  const streak = computeStreak(history);
  // Keep returningExerciseIds order (oldest uncorrected mistake first).
  const returning = returningExerciseIds(history).flatMap(
    (id) => berakhot2aExercises.find((e) => e.id === id) ?? []
  );
  const everNeededReturn = history.some((s) => s.attempts.some(needsReturn));
  // "Acquired" is per segment (the generated pool has many variants,
  // so requiring every variant would never be reached): a segment is
  // acquired after known-correct ("ידעתי", correct, no hint/skip)
  // answers on single-segment exercises covering it, on the first
  // presentation of a session, on at least two distinct days.
  // In-session correction repeats and correct guesses never count.
  const segmentKnownDays = new Map<number, Set<string>>();
  for (const e of berakhot2aExercises) {
    if (e.segmentIndexes.length !== 1) continue;
    const p = byExercise.get(e.id);
    if (!p) continue;
    const seg = e.segmentIndexes[0];
    const days = segmentKnownDays.get(seg) ?? new Set<string>();
    p.knownCorrectDays.forEach((d) => days.add(d));
    segmentKnownDays.set(seg, days);
  }
  const acquiredSegments = [...segmentKnownDays.values()].filter(
    (days) => days.size >= 2
  ).length;
  const acquired = totalSegments > 0 && acquiredSegments >= totalSegments;
  // List only exercises actually answered or owed a return; the full
  // generated pool is a candidate pool, not a checklist.
  const returningIdSet = new Set(returning.map((e) => e.id));
  const listed = berakhot2aExercises.filter(
    (e) => byExercise.has(e.id) || returningIdSet.has(e.id)
  );
  const dafStatus =
    answered.length === 0
      ? "טרם התחלת"
      : acquired
        ? "נרכש"
        : "בתהליך חזרה";

  return (
    <div className="space-y-6">
      <h1 className="foil font-display text-3xl font-bold">התקדמות</h1>
      <Divider />
      <p className="muted">
        החומר שבחרת: {materialLabel(material)}. כל המספרים כאן מחושבים מהסשנים
        שסיימת בפועל במכשיר זה.
      </p>

      {!materialHasData(material) && (
        <p className="notice rounded-xl px-4 py-3 text-sm">
          אין עדיין נתונים לחומר זה. במטמון יש כרגע טקסט ותרגילים רק לברכות ב.
          {history.length > 0
            ? " ההתקדמות שלמטה היא מהתרגול הקודם שלך על ברכות ב."
            : ""}
        </p>
      )}

      {history.length === 0 ? (
        <section className="card corners p-6">
          <p>
            עוד לא סיימת סשן, אז אין התקדמות להציג — הרצף 0, ו־0 תרגילים
            נענו מתוך מאגר של {berakhot2aExercises.length} תרגילי ברכות ב.
            אפשריים (הסשן בוחר מהם בכל הרצה).
          </p>
          {materialHasData(material) && (
            <Link href="/session" className="btn-gold mt-4 inline-block px-6 py-3">
              התחל חזרה ראשונה
            </Link>
          )}
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-4">
            <div className="card-plain p-5">
              <p className="muted text-sm">רצף ימים</p>
              <p className="mt-1 text-xl font-bold">
                {streak === 0 ? "0" : streak === 1 ? "יום אחד" : `${streak} ימים`}
              </p>
              <p className="muted text-sm">
                {history.length} סשנים הושלמו בסך הכול.
              </p>
            </div>
            <div className="card-plain p-5">
              <p className="muted text-sm">ידעתי וצדקתי</p>
              <p className="mt-1 text-xl font-bold">
                {knownCorrectAttempts} מתוך {totalAttempts} ניסיונות
              </p>
              <p className="muted text-sm">
                כולל חזרות תיקון; ניחוש נכון, ״לא בטוח״ ורמז לא נספרים כידע.
              </p>
            </div>
            <div className="card-plain p-5">
              <p className="muted text-sm">
                תרגילים שנענו (ברכות ב., מתוך מאגר אפשרי)
              </p>
              <p className="mt-1 text-xl font-bold">
                {answered.length} מתוך {berakhot2aExercises.length}
              </p>
            </div>
            <div className="card-plain p-5">
              <p className="muted text-sm">מקטעי דף שנגעו בהם</p>
              <p className="mt-1 text-xl font-bold">
                {segmentsTouched} מתוך {totalSegments}
              </p>
            </div>
          </section>

          <section className="card corners p-6">
            <h2 className="font-display mb-2 text-xl font-bold">
              ברכות ב. — {dafStatus}
            </h2>
            <p className="muted mb-3 text-sm">
              הדף יסומן ״נרכש״ רק אחרי שכל מקטע נענה ״ידעתי וצדקתי״ (בלי
              ניחוש, בלי רמז) בתרגיל על אותו מקטע, בהצגה הראשונה של הסשן,
              בשני ימים שונים — חזרת תיקון בתוך סשן לא נספרת, כי זו לא
              שליפה מרווחת. עד כה נרכשו {acquiredSegments} מתוך{" "}
              {totalSegments} מקטעים. הרשימה שלמטה היא התרגילים שנענו או
              שמחכים לחזרה, לא כל המאגר.
              זה הדף היחיד עם נתונים במטמון כרגע; לדפים אחרים אין עדיין נתונים.
            </p>
            <ul className="space-y-2">
              {listed.map((e) => {
                const p = byExercise.get(e.id);
                return (
                  <li
                    key={e.id}
                    className={`rounded-xl px-4 py-3 ${
                      !p
                        ? "option"
                        : p.lastKnownCorrect
                          ? "feedback-correct"
                          : "feedback-wrong"
                    }`}
                  >
                    <span className="font-medium">
                      {e.kindLabel} · {e.ref}
                    </span>{" "}
                    — {e.prompt}
                    {e.quote && (
                      <span className="gemara-text"> ״{e.quote}״</span>
                    )}
                    <span className="muted block text-sm">
                      {!p
                        ? "טרם נענה"
                        : `${p.knownCorrectAttempts} מתוך ${p.attempts} ניסיונות ״ידעתי וצדקתי״ · בהצגה ראשונה ב־${p.knownCorrectDays.size} ימים שונים`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card corners p-6">
            <h2 className="font-display mb-2 text-xl font-bold">מה חוזר בסשן הבא</h2>
            {returning.length === 0 ? (
              <p className="muted">
                {everNeededReturn
                  ? `אין תרגילים שמחכים לחזרה — כל טעות, דילוג, ״${confidenceLabel.unknown}״, ״${confidenceLabel.unsure}״ או תשובה עם רמז כבר תוקנו ״ידעתי וצדקתי״ ביום אחרי הטעות האחרונה.`
                  : "אין תרגילים שמחכים לחזרה — עד כה לא הייתה טעות, דילוג, ״לא ידעתי״, ״לא בטוח״ או תשובה עם רמז שמחייבים חזרה."}
              </p>
            ) : (
              <ul className="list-disc space-y-1 ps-5">
                {returning.map((e) => (
                  <li key={e.id}>
                    {e.kindLabel} · {e.ref} — {e.prompt}
                  {e.quote && <span className="gemara-text"> ״{e.quote}״</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
