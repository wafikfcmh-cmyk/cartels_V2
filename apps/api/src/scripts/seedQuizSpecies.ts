/**
 * Crée pour chaque cartel un quiz d'exemple (5 questions) à partir des espèces affichées.
 * Usage : depuis la racine du repo — npm run seed:quiz
 * Prérequis : MongoDB joignable (MONGODB_URI), espèces déjà liées aux cartels.
 */
import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../db.js";
import { Cartel } from "../models/Cartel.js";
import { Species } from "../models/Species.js";
import { Quiz } from "../models/Quiz.js";
import { QuizQuestion } from "../models/QuizQuestion.js";
import type { SpeciesSectionKey } from "@cartel/shared";

const QUIZ_TITLE = {
  fr: "Quiz — espèces (exemple auto)",
  en: "Quiz — species (sample)",
  ar: "اختبار — الأنواع (مثال)",
};

type I18n = { fr: string; en: string; ar: string };

type SpeciesLean = {
  _id: mongoose.Types.ObjectId;
  scientificName: string;
  commonName?: I18n;
  shortDescription?: I18n;
  sections?: { key: SpeciesSectionKey; title?: I18n; body?: I18n }[];
};

function T(fr: string, en: string, ar: string): I18n {
  return { fr, en, ar };
}

function pick(i: Partial<I18n> | undefined, lang: keyof I18n): string {
  if (!i) return "";
  const v = i[lang]?.trim();
  if (v) return v;
  return i.fr?.trim() || i.en?.trim() || i.ar?.trim() || "";
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function uniqScientific(list: SpeciesLean[]): string[] {
  const s = new Set(list.map((x) => x.scientificName.trim()));
  return [...s];
}

function sectionBody(sp: SpeciesLean, key: SpeciesSectionKey): string {
  const sec = sp.sections?.find((x) => x.key === key);
  return pick(sec?.body, "fr") || pick(sec?.body, "en") || "";
}

function truncate(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function buildMcqOptions(correct: I18n, wrong: I18n[]): { options: { text: I18n }[]; correctIndex: number } {
  const pool = shuffle([correct, ...wrong]).slice(0, 4);
  while (pool.length < 4) {
    pool.push(wrong[pool.length % wrong.length] ?? correct);
  }
  const options = pool.slice(0, 4).map((text) => ({ text }));
  const correctFr = correct.fr;
  const correctIndex = options.findIndex((o) => o.text.fr === correctFr);
  return { options, correctIndex: correctIndex >= 0 ? correctIndex : 0 };
}

function fourDistinctCounts(n: number): number[] {
  const set = new Set<number>([n]);
  let delta = 1;
  while (set.size < 4 && delta < 30) {
    if (n - delta >= 1) set.add(n - delta);
    set.add(n + delta);
    delta++;
  }
  return shuffle([...set]).slice(0, 4);
}

async function loadSpeciesForCartel(ids: mongoose.Types.ObjectId[]): Promise<SpeciesLean[]> {
  if (!ids.length) return [];
  const docs = await Species.find({
    _id: { $in: ids },
    active: true,
  })
    .sort({ displayOrder: 1 })
    .lean();
  return docs as SpeciesLean[];
}

async function findInvaderSpecies(excludeIds: mongoose.Types.ObjectId[]): Promise<SpeciesLean | null> {
  const q =
    excludeIds.length > 0
      ? { active: true, _id: { $nin: excludeIds } }
      : { active: true };
  const count = await Species.countDocuments(q);
  if (count === 0) return null;
  const skip = Math.floor(Math.random() * Math.min(count, 500));
  const doc = await Species.findOne(q).skip(skip).lean();
  return doc as SpeciesLean | null;
}

async function seedCartel(
  cartel: { _id: mongoose.Types.ObjectId; label: string },
  species: SpeciesLean[]
): Promise<void> {
  if (species.length === 0) {
    // eslint-disable-next-line no-console
    console.info(`  [skip] ${cartel.label} — aucune espèce active.`);
    return;
  }

  const ids = species.map((s) => s._id);
  const invader = await findInvaderSpecies(ids);

  const pickSp = (i: number) => species[i % species.length]!;
  const A = pickSp(0);
  const B = pickSp(species.length > 1 ? 1 : 0);
  const C = pickSp(species.length > 2 ? 2 : 0);

  /** Q1 — nom scientifique à partir du nom commun */
  const commonA = pick(A.commonName, "fr") || A.scientificName;
  const wrongSci = uniqScientific(species.filter((s) => s._id.toString() !== A._id.toString())).slice(0, 8);
  const distractorSci = shuffle(wrongSci.length >= 3 ? wrongSci : [...wrongSci, B.scientificName, C.scientificName])
    .filter((x) => x !== A.scientificName)
    .slice(0, 8);
  const uniqueSci = new Set<string>([A.scientificName]);
  for (const s of distractorSci) {
    if (uniqueSci.size >= 4) break;
    if (!uniqueSci.has(s)) uniqueSci.add(s);
  }
  let pad = 1;
  while (uniqueSci.size < 4) {
    uniqueSci.add(`${A.scientificName} (${pad})`);
    pad++;
  }
  const sciNames = shuffle([...uniqueSci]);
  const sciOpts = sciNames.map((s) => T(s, s, s));
  const correctSciFr = A.scientificName;
  let correctIndex1 = sciOpts.findIndex((o) => o.fr === correctSciFr);
  if (correctIndex1 < 0) correctIndex1 = 0;

  const q1Stem = T(
    `Quel est le nom scientifique de « ${commonA} » ?`,
    `What is the scientific name of “${pick(A.commonName, "en") || commonA}”?`,
    `ما الاسم العلمي لـ «${pick(A.commonName, "ar") || commonA}»؟`
  );

  /** Q2 — nom commun à partir du nom scientifique */
  const wrongCommon: I18n[] = shuffle(species.filter((s) => s._id.toString() !== B._id.toString()))
    .slice(0, 8)
    .map((s) => ({
      fr: pick(s.commonName, "fr") || s.scientificName,
      en: pick(s.commonName, "en") || s.scientificName,
      ar: pick(s.commonName, "ar") || s.scientificName,
    }));
  while (wrongCommon.length < 3) {
    wrongCommon.push({
      fr: pick(A.commonName, "fr") || A.scientificName,
      en: pick(A.commonName, "en") || A.scientificName,
      ar: pick(A.commonName, "ar") || A.scientificName,
    });
  }
  const correctCommon: I18n = {
    fr: pick(B.commonName, "fr") || B.scientificName,
    en: pick(B.commonName, "en") || B.scientificName,
    ar: pick(B.commonName, "ar") || B.scientificName,
  };
  const q2Built = buildMcqOptions(correctCommon, wrongCommon.slice(0, 3));
  const q2Stem = T(
    `Quel nom commun français correspond à *${B.scientificName}* ?`,
    `Which French common name matches *${B.scientificName}*?`,
    `ما الاسم الشائع بالفرنسية الذي يطابق *${B.scientificName}*؟`
  );

  /** Q3 — présence sur le cartel (Vrai) */
  const D = pickSp(3);
  const commonD = pick(D.commonName, "fr") || D.scientificName;
  const q3Stem = T(
    `L’espèce « ${commonD} » est bien présente sur ce cartel.`,
    `The species “${pick(D.commonName, "en") || commonD}” is displayed on this panel.`,
    `النوع «${pick(D.commonName, "ar") || commonD}» معروض على هذه اللوحة.`
  );

  /** Q4 — espèce qui n’est pas sur le cartel (si possible), sinon extrait d’habitat */
  let q4Stem: I18n;
  let q4Options: { text: I18n }[];
  let q4Correct: number;

  if (invader && invader._id.toString() !== A._id.toString()) {
    const invCommon: I18n = {
      fr: pick(invader.commonName, "fr") || invader.scientificName,
      en: pick(invader.commonName, "en") || invader.scientificName,
      ar: pick(invader.commonName, "ar") || invader.scientificName,
    };
    const onPanel = shuffle(species)
      .slice(0, 3)
      .map((s) => ({
        fr: pick(s.commonName, "fr") || s.scientificName,
        en: pick(s.commonName, "en") || s.scientificName,
        ar: pick(s.commonName, "ar") || s.scientificName,
      }));
    const optsPool = shuffle([invCommon, ...onPanel]).slice(0, 4);
    q4Options = optsPool.map((text) => ({ text }));
    q4Correct = q4Options.findIndex((o) => o.text.fr === invCommon.fr);
    if (q4Correct < 0) q4Correct = 0;
    q4Stem = T(
      `Laquelle de ces espèces **ne figure pas** sur ce cartel ?`,
      `Which of these species is **not** part of this panel?`,
      `أي هذه الأنواع **ليست** ضمن هذه اللوحة؟`
    );
  } else {
    const withHabitat = species.filter((s) => sectionBody(s, "habitat").length > 40);
    const base = withHabitat[0] ?? species[0]!;
    const habCorrect = truncate(sectionBody(base, "habitat"), 120);
    const wrongHabs = shuffle(species.filter((s) => s._id.toString() !== base._id.toString()))
      .map((s) => truncate(sectionBody(s, "habitat"), 120))
      .filter((h) => h.length > 20 && h !== habCorrect);
    const filler = [
      "Milieu exclusivement continental, loin de tout littoral.",
      "Exclusively deep ocean pelagic habitat beyond shelves.",
      "بيئة صحراوية جافة دون مجاري مائية.",
    ];
    while (wrongHabs.length < 3) wrongHabs.push(filler[wrongHabs.length % filler.length]!);
    const opts = shuffle([
      T(habCorrect, habCorrect, habCorrect),
      ...wrongHabs.slice(0, 3).map((h) => T(h, h, h)),
    ]).slice(0, 4);
    q4Options = opts.map((text) => ({ text }));
    q4Correct = q4Options.findIndex((o) => o.text.fr === habCorrect);
    if (q4Correct < 0) q4Correct = 0;
    const lab = pick(base.commonName, "fr") || base.scientificName;
    q4Stem = T(
      `Parmi ces descriptions, laquelle correspond le mieux au **milieu de vie** de « ${lab} » (selon la fiche) ?`,
      `Which snippet best matches the **habitat** of “${pick(base.commonName, "en") || lab}” as described on the sheet?`,
      `أي الوصف التالي يطابق **موئل** «${pick(base.commonName, "ar") || lab}» حسب البطاقة؟`
    );
  }

  /** Q5 — nombre d’espèces sur le cartel */
  const n = species.length;
  const nums = fourDistinctCounts(n);
  const q5Opts = nums.map((k) =>
    T(`${k} espèce${k > 1 ? "s" : ""}`, `${k} species`, `${k} نوع${k > 1 ? "ات" : ""}`)
  );
  const q5CorrectIndex = nums.findIndex((k) => k === n);
  const q5Stem = T(
    `Combien d’espèces cette borne présente-t-elle ?`,
    `How many species does this panel display?`,
    `كم عدد الأنواع المعروضة على هذه اللوحة؟`
  );

  const questionsPayload: {
    order: number;
    type: "mcq" | "boolean";
    stem: I18n;
    options: { text: I18n }[];
    correctIndex: number;
    explanation: I18n;
  }[] = [
    {
      order: 0,
      type: "mcq",
      stem: q1Stem,
      options: sciOpts.map((text) => ({ text })),
      correctIndex: correctIndex1,
      explanation: T(
        `Nom scientifique valide pour cette espèce sur la fiche : ${A.scientificName}.`,
        `Scientific name on the species sheet: ${A.scientificName}.`,
        `الاسم العلمي في البطاقة: ${A.scientificName}.`
      ),
    },
    {
      order: 1,
      type: "mcq",
      stem: q2Stem,
      options: q2Built.options,
      correctIndex: q2Built.correctIndex,
      explanation: T(
        `Il s’agit bien de l’espèce ${B.scientificName}.`,
        `This corresponds to ${B.scientificName}.`,
        `هذا يطابق النوع ${B.scientificName}.`
      ),
    },
    {
      order: 2,
      type: "boolean",
      stem: q3Stem,
      options: [{ text: T("Vrai", "True", "صحيح") }, { text: T("Faux", "False", "خطأ") }],
      correctIndex: 0,
      explanation: T(
        `Oui — cette espèce fait partie du programme du cartel.`,
        `Yes — this species is included on this panel.`,
        `نعم — هذا النوع ضمن محتوى اللوحة.`
      ),
    },
    {
      order: 3,
      type: "mcq",
      stem: q4Stem,
      options: q4Options,
      correctIndex: q4Correct,
      explanation: T(
        invader ? `L’espèce hors liste est : ${pick(invader.commonName, "fr") || invader.scientificName}.` : `Comparer avec la section habitat de la fiche.`,
        invader ? `The species not on this panel is: ${pick(invader.commonName, "en") || invader.scientificName}.` : `Compare with the habitat section on the sheet.`,
        invader ? `النوع خارج اللائحة: ${pick(invader.commonName, "ar") || invader.scientificName}.` : `قارِن مع قسم الموئل في البطاقة.`
      ),
    },
    {
      order: 4,
      type: "mcq",
      stem: q5Stem,
      options: q5Opts.map((text) => ({ text })),
      correctIndex: q5CorrectIndex >= 0 ? q5CorrectIndex : 0,
      explanation: T(
        `Ce cartel liste ${n} espèce${n > 1 ? "s" : ""}.`,
        `This panel lists ${n} species.`,
        `هذه اللوحة تعرض ${n} نوعًا.`
      ),
    },
  ];

  const existingQuizzes = await Quiz.find({ cartelId: cartel._id, "title.fr": QUIZ_TITLE.fr }).select("_id").lean();
  for (const q of existingQuizzes) {
    await QuizQuestion.deleteMany({ quizId: q._id });
  }
  await Quiz.deleteMany({ cartelId: cartel._id, "title.fr": QUIZ_TITLE.fr });

  const quiz = await Quiz.create({
    cartelId: cartel._id,
    title: QUIZ_TITLE,
    active: true,
    sortOrder: 0,
    settings: {
      soundsEnabled: true,
      animationsEnabled: true,
      pointsPerQuestion: 1,
      messages: {
        perfect: T("Excellent — vous connaissez bien ces espèces !", "Excellent — you know these species!", "ممتاز — تعرف هذه الأنواع جيدًا!"),
        good: T("Bon niveau — continuez comme ça.", "Good job — keep going!", "مستوى جيد — تابعوا!"),
        retry: T(
          "Repassez sur les fiches du cartel pour affiner vos réponses.",
          "Browse the species sheets again to improve your score.",
          "راجع بطاقات الأنواع على اللوحة لتحسين نتيجتك."
        ),
      },
    },
  });

  for (const q of questionsPayload) {
    await QuizQuestion.create({
      quizId: quiz._id,
      order: q.order,
      type: q.type,
      stem: q.stem,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    });
  }

  // eslint-disable-next-line no-console
  console.info(`  [ok] ${cartel.label} — quiz « ${QUIZ_TITLE.fr} » (${species.length} espèces → 5 questions).`);
}

async function main() {
  await connectDb();
  try {
    const cartels = await Cartel.find({ active: true }).sort({ number: 1 }).lean();
    if (cartels.length === 0) {
      // eslint-disable-next-line no-console
      console.warn("Aucun cartel actif trouvé.");
      return;
    }

    // eslint-disable-next-line no-console
    console.info(`Seed quiz espèces — ${cartels.length} cartel(s).\n`);

    for (const c of cartels) {
      const ids = (c.speciesIds ?? []).map((id) => new mongoose.Types.ObjectId(String(id)));
      const species = await loadSpeciesForCartel(ids);
      await seedCartel({ _id: c._id as mongoose.Types.ObjectId, label: c.label }, species);
    }

    // eslint-disable-next-line no-console
    console.info("\nTerminé.");
  } finally {
    await disconnectDb();
  }
}

void main();
