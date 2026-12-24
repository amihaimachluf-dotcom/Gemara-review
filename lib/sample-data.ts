import { buildWhoSaidOptions } from "./session";
import type { Exercise, Segment } from "./types";

/**
 * Stage 1 sample data only (Berakhot 2a).
 * Real text fetching from Sefaria (Wikisource version, license-checked)
 * arrives in stage 2. Quotes below are from the Mishnah/Gemara text itself.
 */

export const sampleSegments: Segment[] = [
  {
    ref: "Berakhot.2a",
    index: 0,
    text: "מתני׳ מאימתי קורין את שמע בערבין. משעה שהכהנים נכנסים לאכול בתרומתן עד סוף האשמורה הראשונה דברי רבי אליעזר.",
    type: "mishnah",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 1,
    text: "וחכמים אומרים עד חצות.",
    type: "mishnah",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 2,
    text: "רבן גמליאל אומר עד שיעלה עמוד השחר.",
    type: "mishnah",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 5,
    text: "גמ׳ תנא היכא קאי דקתני מאימתי",
    type: "kushia",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 6,
    text: "ותו מאי שנא דתני בערבית ברישא לתני דשחרית ברישא",
    type: "kushia",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 7,
    text: "תנא אקרא קאי דכתיב בשכבך ובקומך והכי קתני זמן קריאת שמע דשכיבה אימת משעה שהכהנים נכנסין לאכול בתרומתן",
    type: "terutz",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
  {
    ref: "Berakhot.2a",
    index: 8,
    text: "ואי בעית אימא יליף מברייתו של עולם דכתיב ויהי ערב ויהי בקר יום אחד",
    type: "terutz",
    source: "Wikisource Talmud Bavli via Sefaria",
    license: "CC BY-SA",
  },
];

const whoSaidOptions = buildWhoSaidOptions({
  correctSpeaker: "רבי אליעזר",
  quote: "עד סוף האשמורה הראשונה",
  sagesOnPage: ["חכמים", "רבן גמליאל"],
  // Page alone has fewer than 4 sages, so fill from adjacent pages.
  sagesOnAdjacentPages: ["רבי מאיר", "רבי יהודה"],
});

export const sampleExercises: Exercise[] = [
  {
    id: "berakhot2a-who-1",
    kind: "who-said",
    kindLabel: "מי אמר",
    ref: "ברכות ב.",
    prompt: "מי אמר שזמן קריאת שמע בערבית הוא עד סוף האשמורה הראשונה?",
    quote: "עד סוף האשמורה הראשונה",
    options: [whoSaidOptions[1], whoSaidOptions[2], whoSaidOptions[0], whoSaidOptions[3]],
    correctIndex: 2,
    explanation: "זו שיטת רבי אליעזר במשנה; חכמים עד חצות ורבן גמליאל עד עלות השחר.",
    sourceQuote:
      "עד סוף האשמורה הראשונה דברי רבי אליעזר וחכמים אומרים עד חצות רבן גמליאל אומר עד שיעלה עמוד השחר",
    hint: "השיטה המחמירה ביותר מבין השלוש במשנה.",
    segmentIndexes: [0, 1, 2],
    dueRank: 1,
  },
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
    segmentIndexes: [6],
    dueRank: 2,
  },
  {
    id: "berakhot2a-order-1",
    kind: "order",
    kindLabel: "סדר השקלא וטריא",
    ref: "ברכות ב.",
    prompt: "סדר את שלבי המהלך בסדר הנכון, בהקשה על השלבים לפי הסדר.",
    options: [
      "יליף מברייתו של עולם",
      "תנא היכא קאי דקתני מאימתי",
      "תנא אקרא קאי דכתיב בשכבך ובקומך",
    ],
    correctIndex: 1,
    correctOrder: [1, 2, 0],
    explanation: "קודם הקושיא על מה עומד התנא, אחר כך התירוץ מהפסוק, ולבסוף התירוץ הנוסף מברייתו של עולם.",
    sourceQuote:
      "תנא היכא קאי דקתני מאימתי... תנא אקרא קאי דכתיב בשכבך ובקומך... ואי בעית אימא יליף מברייתו של עולם",
    segmentIndexes: [5, 7, 8],
    dueRank: 3,
  },
  {
    id: "berakhot2a-cloze-1",
    kind: "cloze",
    kindLabel: "השלמת מילה",
    ref: "ברכות ב.",
    prompt: "השלם את המילה החסרה מהמשנה.",
    quote: "משעה שהכהנים נכנסים לאכול ב____",
    options: ["מעשרן", "תרומתן", "פסחיהן", "קדשיהן"],
    correctIndex: 1,
    explanation: "זמן שכיבה מתחיל משעה שהכהנים נכנסים לאכול בתרומתן.",
    sourceQuote: "משעה שהכהנים נכנסים לאכול בתרומתן",
    segmentIndexes: [0],
    dueRank: 4,
  },
  {
    id: "berakhot2a-aramaic-1",
    kind: "aramaic",
    kindLabel: "תרגום ארמית",
    ref: "ברכות ב.",
    prompt: "מה פירוש הביטוי?",
    quote: "מאי שנא",
    options: ["מי שונה", "מה נשתנה הלילה הזה", "מהו השינוי בהלכה", "מה שונה / במה שונה"],
    correctIndex: 3,
    explanation: "מאי שנא = מה שונה, במה שונה הדבר הזה מההוא.",
    sourceQuote: "מאי שנא דתני בערבית ברישא",
    hint: "שנא בארמית = שונה.",
    segmentIndexes: [6],
    dueRank: 5,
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
    segmentIndexes: [7],
    dueRank: 6,
    isNew: true,
  },
];

/** Sample home/progress numbers for stage 1. */
export const sampleStats = {
  masechet: "ברכות",
  range: "ב. – ה.",
  mode: "בקיאות",
  dueReviews: 24,
  streakDays: 5,
  minutesEstimate: 7,
};

export type DafStatus = "learned" | "reviewing" | "acquired" | "new";

export const sampleProgress: { daf: string; status: DafStatus }[] = [
  { daf: "ב.", status: "acquired" },
  { daf: "ב:", status: "reviewing" },
  { daf: "ג.", status: "reviewing" },
  { daf: "ג:", status: "learned" },
  { daf: "ד.", status: "learned" },
  { daf: "ד:", status: "new" },
  { daf: "ה.", status: "new" },
  { daf: "ה:", status: "new" },
];

export const masechtot = ["ברכות", "בבא מציעא", "כתובות", "קידושין", "סוכה", "מגילה"];
