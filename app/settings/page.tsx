"use client";

import { useEffect, useState } from "react";
import { Divider } from "@/components/Ornaments";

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
      <h1 className="foil font-display text-3xl font-bold">מקורות והגדרות</h1>
      <Divider />

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold">הגדרות</h2>
        <label className="card-plain flex items-center justify-between px-4 py-3">
          <span>מצב לילה</span>
          <input type="checkbox" checked={dark} onChange={toggleDark} className="h-5 w-5" />
        </label>
        <div className="card-plain px-4 py-3">
          <p className="mb-2">גודל גופן הגמרא</p>
          <div className="flex gap-2">
            {[1.1, 1.25, 1.45].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={fontSize === s}
                onClick={() => changeFontSize(s)}
                className={`option rounded-lg px-4 py-2 ${
                  fontSize === s ? "option-selected font-bold" : ""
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
        <h2 className="font-display text-lg font-bold">מקורות ורישיונות</h2>
        <ul className="muted list-disc space-y-2 ps-5">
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
          <li>
            השאלות נוצרו בסיוע AI ונבדקו. תרגילי סדר, מי־אמר, השלמת מילה
            ותרגום ארמית נוצרים בקוד מהטקסט עצמו, מתיוג ידני בדוק של
            המקטעים וממילון ביטויים ארמיים בדוק — בלי AI בזמן ריצה. כל
            שאלה כוללת ציטוט מדויק מהמקור, והציטוטים נבדקים אוטומטית מול
            הטקסט במטמון.
          </li>
          <li>זהו כלי חזרה בין סדרים ובבית, לא תחליף לגמרא או לחברותא, ואין בו פסקי הלכה.</li>
        </ul>
      </section>
    </div>
  );
}
