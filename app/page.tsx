import Link from "next/link";
import { sampleStats } from "@/lib/sample-data";
import { MAX_REVIEWS_PER_SESSION } from "@/lib/session";
import { currentDaf } from "@/lib/daf-data";
import { Divider, Medallion } from "@/components/Ornaments";

export default function HomePage() {
  const due = sampleStats.dueReviews;
  const inSession = Math.min(due, MAX_REVIEWS_PER_SESSION);
  const deferred = Math.max(0, due - MAX_REVIEWS_PER_SESSION);

  return (
    <div className="space-y-6">
      <section className="card corners p-6 pt-8 text-center">
        <div className="mb-4 flex justify-center">
          <Medallion label={sampleStats.masechet} sub={sampleStats.range} />
        </div>
        <h1 className="foil font-display text-3xl font-bold">החזרה של היום</h1>
        <div className="mx-auto my-4 max-w-xs">
          <Divider />
        </div>
        <p className="muted">
          {inSession} תרגילי חזרה מחכים לך, כ-{sampleStats.minutesEstimate} דקות.
          הדחופים קודם.
        </p>
        {deferred > 0 && (
          <p className="muted mt-1 text-sm">
            עוד {deferred} חזרות נדחות לסשן הבא — עד {MAX_REVIEWS_PER_SESSION} בסשן.
            חומר חדש ייפתח אחרי שהמכסה תושלם.
          </p>
        )}
        <Link
          href="/session"
          className="btn-gold font-display mt-5 block px-6 py-4 text-center text-xl"
        >
          התחל חזרה
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="card-plain p-5">
          <p className="muted text-sm">המסכת שלי</p>
          <p className="mt-1 text-xl font-bold">
            {sampleStats.masechet} {sampleStats.range}
          </p>
          <p className="muted text-sm">{sampleStats.mode}</p>
          <Link href="/choose" className="link-gold mt-2 inline-block text-sm">
            שינוי חומר
          </Link>
        </div>
        <div className="card-plain p-5">
          <p className="muted text-sm">רצף ימים</p>
          <p className="mt-1 text-xl font-bold">{sampleStats.streakDays} ימים</p>
          <p className="muted text-sm">
            תרגיל אחד ביום שומר על הרצף. שבת וחגים מוקפאים אוטומטית.
          </p>
        </div>
      </section>

      <section className="card corners p-6">
        <h2 className="font-display mb-1 text-xl font-bold">הדף שלי: {currentDaf.heRef}</h2>
        <p className="muted mb-3 text-sm">
          {currentDaf.gemara.segments.length} מקטעים, טקסט אמיתי מגרסת Wikisource
          Talmud Bavli דרך Sefaria (CC BY-SA), שמור במטמון בפרויקט.
        </p>
        <details>
          <summary className="link-gold cursor-pointer">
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
