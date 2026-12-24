import { sampleProgress, sampleStats, type DafStatus } from "@/lib/sample-data";

const statusLabel: Record<DafStatus, string> = {
  acquired: "נרכש",
  reviewing: "בחזרה",
  learned: "נלמד",
  new: "טרם נלמד",
};

const statusCls: Record<DafStatus, string> = {
  acquired: "border-green-600 bg-green-50 dark:bg-green-950",
  reviewing: "border-amber-600 bg-amber-50 dark:bg-amber-950",
  learned: "border-sky-600 bg-sky-50 dark:bg-sky-950",
  new: "border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900",
};

export default function ProgressPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">התקדמות</h1>
      <p className="text-stone-600 dark:text-stone-400">
        מסכת {sampleStats.masechet}, {sampleStats.range}. דף מסומן נרכש רק אחרי שתי
        שליפות מוצלחות במרווח זמן.
      </p>

      <div className="grid grid-cols-4 gap-3">
        {sampleProgress.map((d) => (
          <div
            key={d.daf}
            className={`rounded-xl border p-3 text-center ${statusCls[d.status]}`}
          >
            <p className="gemara-text font-bold">{d.daf}</p>
            <p className="text-xs">{statusLabel[d.status]}</p>
          </div>
        ))}
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600 dark:text-stone-400">
        {(Object.keys(statusLabel) as DafStatus[]).map((s) => (
          <li key={s}>
            <span className={`me-1 inline-block h-3 w-3 rounded border ${statusCls[s]}`} />
            {statusLabel[s]}
          </li>
        ))}
      </ul>
    </div>
  );
}
