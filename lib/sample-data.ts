import type { Exercise } from "./types";

/**
 * Hand-written kushia-terutz / comprehension exercises for Berakhot 2a
 * (stage 5 material, written early). Order / who-said / cloze / aramaic
 * exercises are no longer hand-written: lib/exercise-engine.mjs
 * generates them deterministically from the real cached segments, the
 * checked manual tags (data/Berakhot.2a.tags.json) and the checked
 * aramaic dictionary (data/aramaic-dictionary.json). See lib/catalog.ts
 * for how a session combines these with a varied generated selection.
 *
 * segmentIndexes point into data/Berakhot.2a.json, and
 * scripts/validate-quotes.mjs checks every sourceQuote (hand-written
 * and generated) against those real Wikisource segments. Options are
 * shuffled at runtime (lib/session.ts shuffleExercise), so the authored
 * correctIndex below is not the position shown to the user. Hints point
 * to a direction/context only — never to the answer itself.
 */

export const berakhot2aHandExercises: Exercise[] = [
  {
    id: "berakhot2a-kushia-1",
    kind: "kushia-terutz",
    kindLabel: "מה הקושיא",
    ref: "ברכות ב.",
    prompt: "הגמרא שואלת: מאי שנא דתני בערבית ברישא — מה הקושיא?",
    options: [
      "למה קוראים שמע פעמיים ביום",
      "למה הכהנים אוכלים תרומה בערב",
      "למה האשמורה הראשונה קצרה",
      "למה המשנה פותחת בערבית לפני שחרית",
    ],
    correctIndex: 3,
    explanation: "הקושיא היא על סדר המשנה: היה ראוי לפתוח בשחרית, של בוקר.",
    sourceQuote: "ותו מאי שנא דתני בערבית ברישא לתני דשחרית ברישא",
    hint: "חשוב מה היה הסדר הצפוי במשנה שפותחת את המסכת.",
    segmentIndexes: [6],
    dueRank: 2,
  },
  {
    id: "berakhot2a-comp-1",
    kind: "comprehension",
    kindLabel: "שאלת הבנה",
    ref: "ברכות ב.",
    prompt: "לפי התירוץ הראשון, זמן שכיבה נקבע לפי מה?",
    options: [
      "חצות הלילה",
      "עלות השחר",
      "שעה שהכהנים נכנסים לאכול בתרומתן",
      "שקיעת החמה",
    ],
    correctIndex: 2,
    explanation: "התנא עומד על הפסוק בשכבך ובקומך, וזמן שכיבה הוא משעה שהכהנים נכנסים לאכול בתרומתן.",
    sourceQuote: "והכי קתני זמן קריאת שמע דשכיבה אימת משעה שהכהנים נכנסין לאכול בתרומתן",
    hint: "חשוב על המילים בפסוק שמהן לומד התנא את זמן הקריאה.",
    segmentIndexes: [7],
    dueRank: 6,
  },
  {
    id: "berakhot2a-comp-2",
    kind: "comprehension",
    kindLabel: "שאלת הבנה",
    ref: "ברכות ב.",
    prompt: "בני רבן גמליאל באו מבית המשתה ואמרו שלא קראו את שמע. מה אמר להם אביהם?",
    options: [
      "עבר הזמן ואינכם חייבים עוד לקרות",
      "אם לא עלה עמוד השחר, חייבים אתם לקרות",
      "קראו בבוקר פעמיים כנגד הערב",
      "עד חצות הייתם חייבים, ומעכשיו פטורים",
    ],
    correctIndex: 1,
    explanation: "רבן גמליאל אמר לבניו: אם לא עלה עמוד השחר חייבין אתם לקרות, כשיטתו שזמן הקריאה עד עלות השחר.",
    sourceQuote: "מעשה ובאו בניו מבית המשתה אמרו לו לא קרינו את שמע אמר להם אם לא עלה עמוד השחר חייבין אתם לקרות",
    hint: "חשוב על הגבול המאוחר ביותר שהוזכר במשנה.",
    segmentIndexes: [3],
    dueRank: 8,
  },
  {
    id: "berakhot2a-comp-3",
    kind: "comprehension",
    kindLabel: "שאלת הבנה",
    ref: "ברכות ב.",
    prompt: "אם מצותן של כל הדברים שמנתה המשנה היא עד עלות השחר, למה אמרו חכמים עד חצות?",
    options: [
      "כדי להרחיק אדם מן העבירה",
      "מפני שעד חצות הוא זמן שכיבה מן התורה",
      "כדי שיספיקו הכהנים לאכול תרומה",
      "מפני שבחצות מתחלפות האשמורות",
    ],
    correctIndex: 0,
    explanation: "חכמים אמרו עד חצות כסייג, כדי להרחיק אדם מן העבירה, אף שמן הדין הזמן עד עלות השחר.",
    sourceQuote: "אם כן למה אמרו חכמים עד חצות כדי להרחיק אדם מן העבירה",
    hint: "חשוב למה חכמים לפעמים מקדימים גבול מעשי לגבול שמן הדין.",
    segmentIndexes: [4],
    dueRank: 9,
  },
  {
    id: "berakhot2a-kushia-2",
    kind: "kushia-terutz",
    kindLabel: "מה הקושיא",
    ref: "ברכות ב.",
    prompt: "הגמרא שואלת על לשון המשנה ״משעה שהכהנים נכנסים לאכול בתרומתן״ — מה הקושיא?",
    options: [
      "למה הכהנים אוכלים תרומה בלילה ולא ביום",
      "למה המשנה לא אמרה במפורש ״משעת צאת הכוכבים״",
      "למה זמן שכיבה מתחיל לפני שקיעת החמה",
      "למה הכהנים נכנסים לאכול לפני קריאת שמע",
    ],
    correctIndex: 1,
    explanation: "הקושיא: הרי כהנים אוכלים תרומה משעת צאת הכוכבים, אז למה לא נקטה המשנה זמן מפורש זה במקום הסימן של הכהנים.",
    sourceQuote: "מכדי כהנים אימת קא אכלי תרומה משעת צאת הכוכבים לתני משעת צאת הכוכבים",
    hint: "חשוב מה היה אפשר לכתוב במשנה במפורש במקום הסימן.",
    segmentIndexes: [11],
    dueRank: 12,
  },
  {
    id: "berakhot2a-comp-4",
    kind: "comprehension",
    kindLabel: "שאלת הבנה",
    ref: "ברכות ב.",
    prompt: "מה מלמדת המשנה בדרך אגב, לפי הגמרא, בעניין הכהן שטבל?",
    options: [
      "שביאת השמש אינה מעכבת אותו מלאכול בתרומה",
      "שהכפרה אינה מעכבת אותו מלאכול בתרומה",
      "שכהן שטבל חייב להמתין עד חצות",
      "שאכילת תרומה מותרת רק אחרי קריאת שמע",
    ],
    correctIndex: 1,
    explanation: "הגמרא: והא קמשמע לן דכפרה לא מעכבא — ביאת שמשו מעכבתו מלאכול בתרומה, ואין כפרתו מעכבתו.",
    sourceQuote: "והא קמשמע לן דכפרה לא מעכבא כדתניא ובא השמש וטהר ביאת שמשו מעכבתו מלאכול בתרומה ואין כפרתו מעכבתו מלאכול בתרומה",
    hint: "חשוב מה מעכב את הכהן ומה אינו מעכב, לפי הברייתא המצוטטת.",
    segmentIndexes: [12],
    dueRank: 13,
    isNew: true,
  },
];

/**
 * Masechtot offered in the material picker. Only ברכות (from ב.) has
 * cached data so far; the picker and home/session screens say so
 * honestly for every other selection (see lib/storage.ts).
 */
export const masechtot = ["ברכות", "בבא מציעא", "כתובות", "קידושין", "סוכה", "מגילה"];
