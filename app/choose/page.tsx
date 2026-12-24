"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { masechtot } from "@/lib/sample-data";
import { Divider } from "@/components/Ornaments";

export default function ChoosePage() {
  const [masechet, setMasechet] = useState("ברכות");
  const [fromDaf, setFromDaf] = useState("ב.");
  const [toDaf, setToDaf] = useState("ה.");
  const [mode, setMode] = useState<"bekiyut" | "iyun">("bekiyut");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("gemara-material");
    if (raw) {
      try {
        const m = JSON.parse(raw);
        if (m.masechet) setMasechet(m.masechet);
        if (m.fromDaf) setFromDaf(m.fromDaf);
        if (m.toDaf) setToDaf(m.toDaf);
        if (m.mode) setMode(m.mode);
      } catch {
        // ignore broken saved state
      }
    }
  }, []);

  function save() {
    localStorage.setItem(
      "gemara-material",
      JSON.stringify({ masechet, fromDaf, toDaf, mode })
    );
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
        <select className={inputCls} value={masechet} onChange={(e) => setMasechet(e.target.value)}>
          {masechtot.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="mb-1 block font-medium">מדף</span>
          <input className={inputCls} value={fromDaf} onChange={(e) => setFromDaf(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">עד דף</span>
          <input className={inputCls} value={toDaf} onChange={(e) => setToDaf(e.target.value)} />
        </label>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">סוג הלימוד</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["bekiyut", "בקיאות", "מי אמר, מה הדין, סדר המהלך"],
              ["iyun", "עיון", "קושיא ותירוץ, מהלך הסוגיה"],
            ] as const
          ).map(([value, label, desc]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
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

      <button
        type="button"
        onClick={save}
        className="btn-gold font-display w-full px-6 py-4 text-xl"
      >
        שמור והתחל
      </button>
      {saved && (
        <p className="text-center">
          נשמר.{" "}
          <Link href="/session" className="link-gold">
            לחזרה של היום
          </Link>
        </p>
      )}
    </div>
  );
}
