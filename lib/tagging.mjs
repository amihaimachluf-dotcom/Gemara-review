/**
 * Segment tagging: manual, checked tags live in a data file
 * (data/Berakhot.2a.tags.json). Keyword rules below only SUGGEST a tag
 * for a new segment; a suggestion is always marked checked:false /
 * "לא בדוק" and must never be used to generate exercises until a human
 * approves it into the data file with checked:true. Keyword rules alone
 * mislead (e.g. "אמר מר" quotes the mishnah, "אלא" can open a memra),
 * which is exactly why the manual file is the source of truth.
 */

export const SEGMENT_TYPE_LABEL = {
  mishnah: "משנה",
  memra: "מימרא",
  baraita: "ברייתא",
  kushia: "קושיא",
  terutz: "תירוץ",
  raaya: "ראיה",
  machloket: "מחלוקת",
};

const KEYWORD_RULES = [
  {
    keyword: "מתני׳",
    test: (t) => /^\s*מתני[׳']/.test(t) || /^\s*מתניתין/.test(t),
    type: "mishnah",
    reason: "פתיחה ב\"מתני׳\"",
  },
  {
    keyword: "תנו רבנן",
    test: (t) => t.includes("תנו רבנן"),
    type: "baraita",
    reason: "\"תנו רבנן\" פותח ברייתא",
  },
  {
    keyword: "מתיבי",
    test: (t) => t.includes("מתיבי") || t.includes("מיתיבי"),
    type: "kushia",
    reason: "\"מתיבי\" מקשה מברייתא",
  },
  {
    keyword: "תא שמע",
    test: (t) => t.includes("תא שמע"),
    type: "raaya",
    reason: "\"תא שמע\" מביא ראיה ממקור",
  },
  {
    keyword: "מאי טעמא",
    test: (t) => t.includes("מאי טעמא"),
    type: "kushia",
    reason: "\"מאי טעמא\" שואל על הטעם",
  },
  {
    keyword: "כדתניא",
    test: (t) => t.includes("כדתניא") || /(^|\s)דתניא(\s|$)/.test(t) || /(^|\s)תניא(\s|$)/.test(t),
    type: "baraita",
    reason: "\"דתניא/תניא\" מצטט ברייתא (ייתכן שרק חלק מהמקטע)",
  },
  {
    keyword: "אי הכי",
    test: (t) => t.includes("אי הכי") || t.includes("מאי שנא") || t.includes("וממאי"),
    type: "kushia",
    reason: "ביטוי קושיא (אי הכי / מאי שנא / וממאי)",
  },
  {
    keyword: "אלא",
    test: (t) => /(^|\s)אלא(\s|$)/.test(t),
    type: "terutz",
    reason: "\"אלא\" לרוב פותח תירוץ או ניסוח מחדש",
  },
  {
    keyword: "אמר",
    test: (t) => /(^|\s)אמר(\s|$)/.test(t),
    type: "memra",
    reason: "\"אמר\" לרוב פותח מימרא (אבל \"אמר מר\" מצטט משנה)",
  },
];

/** Extract a likely speaker after "אמר" (רבי X / רב X / רבן X / חכמים). */
function suggestSpeaker(text) {
  const m = text.match(
    /אמר\s+(רבי\s+[א-ת]+(?:\s+בר\s+(?:רב\s+)?[א-ת]+)?|רבן\s+[א-ת]+|רב\s+[א-ת]+|חכמים)/
  );
  return m ? m[1] : undefined;
}

/**
 * Suggest a tag for one segment text from keywords.
 * The result is ALWAYS unchecked: { checked: false, status: "לא בדוק" }.
 * It is a drafting aid for manual tagging, never exercise input.
 */
export function suggestSegmentTag(text) {
  for (const rule of KEYWORD_RULES) {
    if (rule.test(text)) {
      return {
        type: rule.type,
        speaker: rule.keyword === "אמר" ? suggestSpeaker(text) : undefined,
        checked: false,
        status: "לא בדוק",
        matchedKeyword: rule.keyword,
        reason: rule.reason,
      };
    }
  }
  return {
    type: undefined,
    speaker: undefined,
    checked: false,
    status: "לא בדוק",
    matchedKeyword: null,
    reason: "לא נמצא ביטוי מפתח מוכר",
  };
}

/**
 * Attach manual tags to segments. Only checked:true tags are attached;
 * an unchecked (suggested) tag leaves the segment untagged, so the
 * exercise engine cannot use it for order / who-said exercises.
 */
export function applyCheckedTags(segments, tagsData) {
  const byIndex = new Map((tagsData?.segments ?? []).map((t) => [t.index, t]));
  return segments.map((segment) => {
    const tag = byIndex.get(segment.index);
    if (!tag || tag.checked !== true) return { ...segment, tag: undefined };
    return {
      ...segment,
      type: tag.type,
      speaker: tag.speaker ?? undefined,
      tag,
    };
  });
}
