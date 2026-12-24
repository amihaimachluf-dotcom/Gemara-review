"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { masechtot } from "@/lib/sample-data";
import { modeDescription } from "@/lib/session";
import {
  loadMaterial,
  materialHasData,
  materialLabel,
  normalizeDaf,
  saveMaterial,
} from "@/lib/storage";
import { Divider } from "@/components/Ornaments";

export default function ChoosePage() {
  const [masechet, setMasechet] = useState("ברכות");
  const [fromDaf, setFromDaf] = useState("ב.");
  const [toDaf, setToDaf] = useState("ה.");
  const [mode, setMode] = useState<"bekiyut" | "iyun">("bekiyut");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const m = loadMaterial();
    setMasechet(m.masechet);
    setFromDaf(m.fromDaf);
    setToDaf(m.toDaf);
    setMode(m.mode);
  }, []);

  const selection = {
    masechet,
    fromDaf: normalizeDaf(fromDaf),
    toDaf: normalizeDaf(toDaf),
    mode,
  };
  const hasData = materialHasData(selection);

  function save() {
    saveMaterial(selection);
    setFromDaf(selection.fromDaf);
    setToDaf(selection.toDaf);
    setSaved(true);
  }

  const inputCls = "input-field w-full rounded-xl px-4 py-3 text-base";

  return (
    <div className="space-y-6">
      <h1 className="foil font-display text-3xl font-bold">בחירת חומר</h1>
      <Divider />
      <p className="muted">
        בחר את המסכת וטווח הדפים שאתה לומד בישיבה. בלי הרשמה.
      </p>

      <label className="block">
        <span className="mb-1 block font-medium">מסכת</span>
        <select className={inputCls} value={masechet} onChange={(e) => { setMasechet(e.target.value); setSaved(false); }}>
          {masechtot.map((m) => (
            <option key={m} value={m}>
              {m}
              {m !== "ברכות" ? " (אין נתונים עדיין)" : ""}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="mb-1 block font-medium">מדף</span>
          <input className={inputCls} value={fromDaf} onChange={(e) => { setFromDaf(e.target.value); setSaved(false); }} placeholder="ב." />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">עד דף</span>
          <input className={inputCls} value={toDaf} onChange={(e) => { setToDaf(e.target.value); setSaved(false); }} placeholder="ה." />
        </label>
      </div>
      <p className="muted -mt-3 text-sm">
        פורמט דף: ב. לעמוד א׳, ב: לעמוד ב׳ — אפשר גם לכתוב 2 או 2a (יישמר
        כב.) ו־2b (יישמר כב:). כרגע יש נתונים רק לברכות ב.
        {normalizeDaf(fromDaf) !== fromDaf.trim() && fromDaf.trim()
          ? ` ״${fromDaf.trim()}״ יישמר כ־${normalizeDaf(fromDaf)}.`
          : ""}
      </p>

      <fieldset>
        <legend className="mb-2 font-medium">סוג הלימוד</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["bekiyut", "בקיאות", modeDescription.bekiyut],
              ["iyun", "עיון", modeDescription.iyun],
            ] as const
          ).map(([value, label, desc]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => { setMode(value); setSaved(false); }}
              className={`option rounded-xl p-4 text-start ${
                mode === value ? "option-selected" : ""
              }`}
            >
              <span className="block font-bold">{label}</span>
              <span className="muted text-sm">{desc}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <p className="muted -mt-3 text-sm">
        המצב משנה את הסדר בתוך תרגילי החזרה בלבד: חייבי־חזרה באים קודם,
        תרגילים שנדחו מהסשן הקודם אחריהם, וחומר חדש תמיד אחרון — בשני
        המצבים. (תרגיל חדש שנדחה מהסשן הקודם מקבל מקום מובטח בסשן הבא,
        כדי שלא יידחה שוב ושוב.)
      </p>

      {hasData ? (
        <p className="notice rounded-xl px-4 py-3 text-sm">
          לחומר זה יש נתונים: טקסט ותרגילים על ברכות ב.
          {selection.toDaf !== "ב."
            ? " לשאר הטווח שבחרת אין עדיין נתונים במטמון."
            : ""}{" "}
          בסשן, חומר חדש בא תמיד אחרי תרגילי החזרה.
        </p>
      ) : (
        <p className="notice rounded-xl px-4 py-3 text-sm">
          אין עדיין נתונים לחומר זה ({materialLabel(selection)}). במטמון יש כרגע
          טקסט ותרגילים רק לברכות ב. — אם תשמור בחירה זו, לא יוצג סשן על חומר
          אחר במקומה.
        </p>
      )}

      <button
        type="button"
        onClick={save}
        className="btn-gold font-display w-full px-6 py-4 text-xl"
      >
        שמור{hasData ? " והתחל" : ""}
      </button>
      {saved &&
        (hasData ? (
          <p className="text-center">
            נשמר.{" "}
            <Link href="/session" className="link-gold">
              לחזרה של היום
            </Link>
          </p>
        ) : (
          <p className="text-center">
            נשמר. אין עדיין נתונים לחומר זה, לכן אין סשן להתחיל.{" "}
            <Link href="/" className="link-gold">
              לבית
            </Link>
          </p>
        ))}
    </div>
  );
}
