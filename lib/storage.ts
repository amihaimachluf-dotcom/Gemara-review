import {
  isKnownCorrect,
  needsReturn,
  type Material,
  type SessionRecord,
} from "./types";

/**
 * Real user state in localStorage (no account, no server):
 * chosen material, session history (attempts with confidence + result).
 * Everything the UI shows about streak/progress/"what returns tomorrow"
 * is derived from this history — there are no sample numbers.
 * FSRS scheduling itself arrives in stage 4; attempts are already stored
 * in the shape it will need.
 */

const MATERIAL_KEY = "gemara-material";
const HISTORY_KEY = "gemara-session-history";
const LAST_SESSION_KEY = "gemara-last-session";

export const DEFAULT_MATERIAL: Material = {
  masechet: "ברכות",
  fromDaf: "ב.",
  toDaf: "ה.",
  mode: "bekiyut",
};

export const modeLabel: Record<Material["mode"], string> = {
  bekiyut: "בקיאות",
  iyun: "עיון",
};

function readJSON<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function loadMaterial(): Material {
  const saved = readJSON<Partial<Material>>(MATERIAL_KEY);
  if (!saved) return DEFAULT_MATERIAL;
  return {
    masechet: saved.masechet || DEFAULT_MATERIAL.masechet,
    fromDaf: normalizeDaf(saved.fromDaf || DEFAULT_MATERIAL.fromDaf),
    toDaf: normalizeDaf(saved.toDaf || DEFAULT_MATERIAL.toDaf),
    mode: saved.mode === "iyun" ? "iyun" : "bekiyut",
  };
}

export function saveMaterial(material: Material): void {
  localStorage.setItem(MATERIAL_KEY, JSON.stringify(material));
}

/** Hebrew numeral for a daf number (2 -> ב, 15 -> טו, 16 -> טז, 21 -> כא). */
function hebrewNumeral(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 499) return String(n);
  const hundreds = ["", "ק", "ר", "ש", "ת"];
  const tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
  const ones = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
  let rest = n;
  let out = "";
  while (rest >= 400) {
    out += "ת";
    rest -= 400;
  }
  out += hundreds[Math.floor(rest / 100)];
  rest %= 100;
  if (rest === 15) return out + "טו";
  if (rest === 16) return out + "טז";
  out += tens[Math.floor(rest / 10)] + ones[rest % 10];
  return out;
}

/**
 * Normalize a daf input to canonical form: "ב." for amud alef,
 * "ב:" for amud bet. Accepted inputs include "ב", "ב.", "ב:", "ב׳",
 * "2", "2a", "2b" (and any daf number, converted to Hebrew letters).
 * Note "ב:" really is amud bet — it is accepted as a valid format,
 * but it is NOT silently treated as ב. (2a), for which alone we have
 * data; it is shown honestly as having no data yet.
 * Unrecognized input is returned trimmed, unchanged.
 */
export function normalizeDaf(raw: string): string {
  const s = raw.trim().replace(/\s+/g, "");
  if (!s) return s;
  const numeric = s.match(/^(\d+)([abAB])?[:.]?$/);
  if (numeric) {
    const amudBet = numeric[2]?.toLowerCase() === "b" || s.endsWith(":");
    return `${hebrewNumeral(Number(numeric[1]))}${amudBet ? ":" : "."}`;
  }
  const hebrew = s.match(/^([א-ת][א-ת׳'״"]{0,4})([.:])?$/);
  if (hebrew) {
    const letters = hebrew[1].replace(/[׳'״"]/g, "");
    return `${letters}${hebrew[2] === ":" ? ":" : "."}`;
  }
  return s;
}

/**
 * The only daf with cached text + exercises right now is Berakhot 2a (ברכות ב.).
 * A selection "has data" only if it starts there; anything else must be
 * shown honestly as having no data yet, never silently served Berakhot 2a.
 */
export function materialHasData(material: Material): boolean {
  return (
    material.masechet.trim() === "ברכות" &&
    normalizeDaf(material.fromDaf) === "ב."
  );
}

export function materialLabel(material: Material): string {
  return `${material.masechet} ${material.fromDaf} – ${material.toDaf}`;
}

export function loadHistory(): SessionRecord[] {
  const history = readJSON<SessionRecord[]>(HISTORY_KEY);
  if (!Array.isArray(history)) return [];
  return history.filter(
    (s) => s && typeof s.finishedAt === "string" && Array.isArray(s.attempts)
  );
}

export function appendSession(record: SessionRecord): void {
  const history = [...loadHistory(), record];
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  // Kept for the summary screen / older saved state shape.
  localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(record));
}

export function lastSession(history: SessionRecord[]): SessionRecord | null {
  return history.length ? history[history.length - 1] : null;
}

/** Local calendar-day key (yyyy-mm-dd) for an ISO timestamp. */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Real streak: consecutive local days with a finished session, ending
 * today (or yesterday, if today's session hasn't happened yet).
 * No Shabbat/holiday freeze yet — that is stage 4.
 * Returns 0 when there is no history: an honest starting state.
 */
export function computeStreak(history: SessionRecord[], now = new Date()): number {
  if (history.length === 0) return 0;
  const days = new Set(history.map((s) => dayKey(s.finishedAt)));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const keyOf = (d: Date) => dayKey(d.toISOString());
  if (!days.has(keyOf(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(keyOf(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(keyOf(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * "What returns in the next session": exercises whose most recent
 * mistake has not yet been corrected in a spaced way.
 *
 * An exercise enters the list when an attempt needs a return (wrong,
 * skipped, marked "לא ידעתי" or "לא בטוח" even if the answer was
 * right, or correct only with a hint). Every such attempt UPDATES
 * the day the exercise is owed from to that attempt's day — so a
 * mistake on day A, another mistake on day B, and then a clean
 * session later on day B does not clear the list: the clean answer
 * must come on a later calendar day than the LAST mistake, not the
 * first one. It leaves the list only when it is answered
 * known-correct ("ידעתי", correct, no hint) on its first presentation
 * of a session on such a later day. In particular, a clean session
 * later the same day — or a clean session that simply did not
 * include the exercise — does not erase the list, and an in-session
 * correction repeat does not clear it either (that is not spaced
 * retrieval). Order: by most recent uncorrected mistake, oldest first.
 */
export function returningExerciseIds(history: SessionRecord[]): string[] {
  const owedSince = new Map<string, string>(); // exerciseId -> dayKey of last mistake
  for (const session of history) {
    for (const attempt of session.attempts) {
      const day = dayKey(attempt.at);
      if (needsReturn(attempt)) {
        // Refresh both the owed-from day and the position in the
        // order: the latest mistake is the one that must be
        // corrected on a later day.
        owedSince.delete(attempt.exerciseId);
        owedSince.set(attempt.exerciseId, day);
      } else if (
        attempt.repeat === 0 &&
        isKnownCorrect(attempt) &&
        owedSince.has(attempt.exerciseId) &&
        day > owedSince.get(attempt.exerciseId)!
      ) {
        owedSince.delete(attempt.exerciseId);
      }
    }
  }
  return [...owedSince.keys()];
}

/**
 * Exercises deferred by the most recent session (never presented
 * because slots were reserved for correction repeats). The next
 * session gives them priority and a guaranteed starting slot, so
 * "they will return next session" is true and they cannot starve.
 */
export function lastDeferredExerciseIds(history: SessionRecord[]): string[] {
  return lastSession(history)?.deferredIds ?? [];
}

/** Exercise ids that have been presented in any earlier session. */
export function seenExerciseIds(history: SessionRecord[]): Set<string> {
  const seen = new Set<string>();
  for (const session of history) {
    for (const attempt of session.attempts) seen.add(attempt.exerciseId);
  }
  return seen;
}

export interface ExerciseProgress {
  attempts: number;
  /** Attempts that were known-correct (ידעתי + correct, no hint/skip). */
  knownCorrectAttempts: number;
  /**
   * Distinct local days with a known-correct answer on the FIRST
   * presentation of a session (repeat === 0). In-session correction
   * repeats never count here — correcting a mistake minutes later,
   * after seeing the explanation, is not spaced retrieval — and
   * neither do guesses, unsure answers or hint-assisted answers.
   * This is the set "נרכש" is based on.
   */
  knownCorrectDays: Set<string>;
  /** Whether the most recent attempt was known-correct. */
  lastKnownCorrect: boolean | null;
}

export function progressByExercise(
  history: SessionRecord[]
): Map<string, ExerciseProgress> {
  const map = new Map<string, ExerciseProgress>();
  for (const session of history) {
    for (const attempt of session.attempts) {
      const entry =
        map.get(attempt.exerciseId) ??
        {
          attempts: 0,
          knownCorrectAttempts: 0,
          knownCorrectDays: new Set<string>(),
          lastKnownCorrect: null,
        };
      entry.attempts++;
      const known = isKnownCorrect(attempt);
      if (known) {
        entry.knownCorrectAttempts++;
        // Only a first presentation counts toward "נרכש": a
        // correction repeat (repeat > 0) in the same session is
        // not spaced retrieval, even on a different day than an
        // earlier repeat.
        if (attempt.repeat === 0) {
          entry.knownCorrectDays.add(dayKey(attempt.at));
        }
      }
      entry.lastKnownCorrect = known;
      map.set(attempt.exerciseId, entry);
    }
  }
  return map;
}
