"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [dark, setDark] = useState(false);
  const [fontSize, setFontSize] = useState(1.25);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const size = localStorage.getItem("gemara-font-size");
    if (size) setFontSize(Number(size));
  }, []);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("gemara-theme", next ? "dark" : "light");
  }

  function changeFontSize(size: number) {
    setFontSize(size);
    document.documentElement.style.setProperty("--gemara-size", `${size}rem`);
    localStorage.setItem("gemara-font-size", String(size));
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">מקורות והגדרות</h1>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">הגדרות</h2>
        <label className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
          <span>מצב לילה</span>
          <input type="checkbox" checked={dark} onChange={toggleDark} className="h-5 w-5" />
        </label>
        <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
          <p className="mb-2">גודל גופן הגמרא</p>
          <div className="flex gap-2">
            {[1.1, 1.25, 1.45].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => changeFontSize(s)}
                className={`rounded-lg border px-4 py-2 ${
                  fontSize === s
                    ? "border-amber-700 bg-amber-50 font-bold dark:border-amber-500 dark:bg-amber-950"
                    : "border-stone-300 dark:border-stone-700"
                }`}
                style={{ fontSize: `${s}rem` }}
              >
                א
              </button>
            ))}
          </div>
          <p className="gemara-text mt-3">מאימתי קורין את שמע בערבין</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">מקורות ורישיונות</h2>
        <ul className="list-disc space-y-2 ps-5 text-stone-700 dark:text-stone-300">
          <li>
            טקסט הגמרא: גרסת Wikisource Talmud Bavli דרך Sefaria, ברישיון CC BY-SA
            (ייחוס ושיתוף זהה). לא נעשה שימוש בתרגום או בניקוד שטיינזלץ
            (William Davidson, CC BY-NC).
          </li>
          <li>
            רש&quot;י לברכות ב.: מהדורת וילנא דרך Sefaria, נחלת הכלל (Public
            Domain) — הרישיון נבדק לפני השמירה. תוספות: רק גרסאות שרישיונן
            אומת כנחלת הכלל או CC BY-SA.
          </li>
          <li>
            הטקסט נמשך מ-Sefaria פעם אחת ונשמר במטמון בפרויקט; כל גרסה
            ברישיון NC או לא ידוע נזרקת ולא נשמרת.
          </li>
          <li>השאלות נוצרו בסיוע AI ונבדקו. כל שאלה כוללת ציטוט מהמקור.</li>
          <li>זהו כלי חזרה בין סדרים ובבית, לא תחליף לגמרא או לחברותא, ואין בו פסקי הלכה.</li>
        </ul>
      </section>
    </div>
  );
}
