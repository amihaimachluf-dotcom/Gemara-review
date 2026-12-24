import Link from "next/link";
import { sampleStats } from "@/lib/sample-data";
import { MAX_REVIEWS_PER_SESSION } from "@/lib/session";
import { currentDaf } from "@/lib/daf-data";

export default function HomePage() {
  const due = sampleStats.dueReviews;
  const inSession = Math.min(due, MAX_REVIEWS_PER_SESSION);
  const deferred = Math.max(0, due - MAX_REVIEWS_PER_SESSION);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h1 className="text-2xl font-bold">החזרה של היום</h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">
          {inSession} תרגילי חזרה מחכים לך, כ-{sampleStats.minutesEstimate} דקות.
          הדחופים קודם.
        </p>
        {deferred > 0 && (
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            עוד {deferred} חזרות נדחות לסשן הבא — עד {MAX_REVIEWS_PER_SESSION} בסשן.
            חומר חדש ייפתח אחרי שהמכסה תושלם.
          </p>
        )}
        <Link
          href="/session"
          className="mt-5 block rounded-xl bg-amber-700 px-6 py-4 text-center text-lg font-bold text-white hover:bg-amber-800"
        >
          התחל חזרה
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500 dark:text-stone-400">המסכת שלי</p>
          <p className="mt-1 text-xl font-bold">
            {sampleStats.masechet} {sampleStats.range}
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">{sampleStats.mode}</p>
          <Link href="/choose" className="mt-2 inline-block text-sm font-medium text-amber-700 dark:text-amber-400">
            שינוי חומר
          </Link>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-500 dark:text-stone-400">רצף ימים</p>
          <p className="mt-1 text-xl font-bold">{sampleStats.streakDays} ימים</p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            תרגיל אחד ביום שומר על הרצף. שבת וחגים מוקפאים אוטומטית.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <h2 className="mb-1 font-bold">הדף שלי: {currentDaf.heRef}</h2>
        <p className="mb-3 text-sm text-stone-500 dark:text-stone-400">
          {currentDaf.gemara.segments.length} מקטעים, טקסט אמיתי מגרסת Wikisource
          Talmud Bavli דרך Sefaria (CC BY-SA), שמור במטמון בפרויקט.
        </p>
        <details>
          <summary className="cursor-pointer font-medium text-amber-700 dark:text-amber-400">
            הצג את טקסט הדף
          </summary>
          <ol className="mt-3 space-y-3">
            {currentDaf.gemara.segments.map((seg) => (
              <li key={seg.index} className="gemara-text">
                {seg.text}
              </li>
            ))}
          </ol>
        </details>
      </section>
    </div>
  );
}
