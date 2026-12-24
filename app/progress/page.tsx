import { sampleProgress, sampleStats, type DafStatus } from "@/lib/sample-data";
import { Divider } from "@/components/Ornaments";

const statusLabel: Record<DafStatus, string> = {
  acquired: "נרכש",
  reviewing: "בחזרה",
  learned: "נלמד",
  new: "טרם נלמד",
};

const statusCls: Record<DafStatus, string> = {
  acquired: "feedback-correct",
  reviewing: "option option-selected",
  learned: "quote-box",
  new: "option",
};

export default function ProgressPage() {
  return (
    <div className="space-y-6">
      <h1 className="foil font-display text-3xl font-bold">התקדמות</h1>
      <Divider />
      <p className="muted">
        מסכת {sampleStats.masechet}, {sampleStats.range}. דף מסומן נרכש רק אחרי שתי
        שליפות מוצלחות במרווח זמן.
      </p>

      <div className="grid grid-cols-4 gap-3">
        {sampleProgress.map((d) => (
          <div
            key={d.daf}
            className={`rounded-xl p-3 text-center ${statusCls[d.status]}`}
          >
            <p className="gemara-text font-bold">{d.daf}</p>
            <p className="text-xs">{statusLabel[d.status]}</p>
          </div>
        ))}
      </div>

      <ul className="muted flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {(Object.keys(statusLabel) as DafStatus[]).map((s) => (
          <li key={s}>
            <span className={`me-1 inline-block h-3 w-3 rounded ${statusCls[s]}`} />
            {statusLabel[s]}
          </li>
        ))}
      </ul>
    </div>
  );
}
