import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { Cartel } from "../models/Cartel.js";
import { Quiz } from "../models/Quiz.js";
import { QuizQuestion } from "../models/QuizQuestion.js";
import { pickLang } from "../lib/i18nPick.js";
import type { Locale } from "@cartel/shared";

const router = Router();

function resolveLang(q: unknown): Locale {
  const l = typeof q === "string" ? q.toLowerCase().slice(0, 2) : "";
  if (l === "fr" || l === "en" || l === "ar") return l;
  return "fr";
}

/** GET ?number=1&lang=fr&quizId=optional — quiz actif pour ce cartel, sans bonnes réponses */
router.get("/quiz", async (req, res, next) => {
  try {
    const number = typeof req.query.number === "string" ? req.query.number.trim() : "";
    const lang = resolveLang(req.query.lang);
    const quizIdParam = typeof req.query.quizId === "string" ? req.query.quizId.trim() : "";

    if (!number) {
      res.status(400).json({ error: "number_required" });
      return;
    }

    const cartel = await Cartel.findOne({ number, active: true }).lean();
    if (!cartel) {
      res.status(404).json({ error: "cartel_not_found" });
      return;
    }

    let quiz =
      quizIdParam && mongoose.isValidObjectId(quizIdParam)
        ? await Quiz.findOne({ _id: quizIdParam, cartelId: cartel._id, active: true }).lean()
        : null;
    if (!quiz) {
      quiz = await Quiz.findOne({ cartelId: cartel._id, active: true }).sort({ sortOrder: 1 }).lean();
    }

    if (!quiz) {
      res.status(404).json({ error: "no_quiz" });
      return;
    }

    const rawQuestions = await QuizQuestion.find({ quizId: quiz._id }).sort({ order: 1 }).lean();

    const questions = rawQuestions.map((q) => ({
      id: String(q._id),
      type: q.type,
      order: q.order,
      stem: pickLang(q.stem as Record<string, string>, lang),
      options: (q.options ?? []).map((opt) => pickLang(opt.text as Record<string, string>, lang)),
    }));

    const settings = quiz.settings as Record<string, unknown> | undefined;
    const messages = (settings?.messages ?? {}) as {
      perfect?: Record<string, string>;
      good?: Record<string, string>;
      retry?: Record<string, string>;
    };

    res.json({
      quizId: String(quiz._id),
      title: pickLang(quiz.title as Record<string, string>, lang),
      settings: {
        soundsEnabled: settings?.soundsEnabled !== false,
        animationsEnabled: settings?.animationsEnabled !== false,
        pointsPerQuestion: typeof settings?.pointsPerQuestion === "number" ? settings.pointsPerQuestion : 1,
        messages: {
          perfect: pickLang(messages.perfect, lang),
          good: pickLang(messages.good, lang),
          retry: pickLang(messages.retry, lang),
        },
      },
      questions,
      lang,
    });
  } catch (e) {
    next(e);
  }
});

const answerSchema = z.object({
  number: z.string().min(1),
  questionId: z.string(),
  selectedIndex: z.number().int().min(0),
  lang: z.enum(["fr", "en", "ar"]).optional(),
});

router.post("/quiz/answer", async (req, res, next) => {
  try {
    const parsed = answerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const { number, questionId, selectedIndex, lang: langBody } = parsed.data;
    if (!mongoose.isValidObjectId(questionId)) {
      res.status(400).json({ error: "invalid_question" });
      return;
    }

    const lang = resolveLang(langBody ?? req.query.lang);

    const cartel = await Cartel.findOne({ number, active: true }).lean();
    if (!cartel) {
      res.status(404).json({ error: "cartel_not_found" });
      return;
    }

    const q = await QuizQuestion.findById(questionId).lean();
    if (!q) {
      res.status(404).json({ error: "question_not_found" });
      return;
    }

    const quiz = await Quiz.findOne({ _id: q.quizId, cartelId: cartel._id, active: true }).lean();
    if (!quiz) {
      res.status(404).json({ error: "quiz_not_found" });
      return;
    }

    const correct = selectedIndex === q.correctIndex;
    const pointsPer =
      typeof (quiz.settings as { pointsPerQuestion?: number })?.pointsPerQuestion === "number"
        ? (quiz.settings as { pointsPerQuestion: number }).pointsPerQuestion
        : 1;
    const pointsEarned = correct ? pointsPer : 0;

    res.json({
      correct,
      correctIndex: q.correctIndex,
      explanation: pickLang(q.explanation as Record<string, string>, lang),
      pointsEarned,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
