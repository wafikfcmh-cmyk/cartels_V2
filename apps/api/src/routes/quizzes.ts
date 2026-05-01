import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { Quiz } from "../models/Quiz.js";
import { QuizQuestion } from "../models/QuizQuestion.js";
import { Cartel } from "../models/Cartel.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const i18n = z.object({
  fr: z.string().optional().default(""),
  en: z.string().optional().default(""),
  ar: z.string().optional().default(""),
});

const messagesSchema = z.object({
  perfect: i18n.optional(),
  good: i18n.optional(),
  retry: i18n.optional(),
});

const quizCreateSchema = z.object({
  cartelId: z.string(),
  title: i18n,
  active: z.boolean().optional().default(true),
  sortOrder: z.number().optional().default(0),
  settings: z
    .object({
      soundsEnabled: z.boolean().optional(),
      animationsEnabled: z.boolean().optional(),
      pointsPerQuestion: z.number().min(1).max(100).optional(),
      messages: messagesSchema.optional(),
    })
    .optional(),
});

const quizPatchSchema = quizCreateSchema.partial();

const questionSchema = z.object({
  type: z.enum(["mcq", "boolean"]),
  stem: i18n,
  options: z.array(z.object({ text: i18n })).min(2).max(8),
  correctIndex: z.number().min(0),
  explanation: i18n.optional(),
  order: z.number().optional(),
});

function validateQuestionPayload(body: z.infer<typeof questionSchema>) {
  if (body.type === "boolean" && body.options.length !== 2) {
    return "Une question Vrai/Faux doit avoir exactement 2 réponses.";
  }
  if (body.correctIndex >= body.options.length) return "correctIndex hors limites.";
  return null;
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const cartelId = typeof req.query.cartelId === "string" ? req.query.cartelId.trim() : "";
    const filter = cartelId && mongoose.isValidObjectId(cartelId) ? { cartelId } : {};
    const items = await Quiz.find(filter).sort({ sortOrder: 1, createdAt: -1 }).populate("cartelId").lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const quiz = await Quiz.findById(id).lean();
    if (!quiz) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const questions = await QuizQuestion.find({ quizId: quiz._id }).sort({ order: 1 }).lean();
    res.json({ ...quiz, questions });
  } catch (e) {
    next(e);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const parsed = quizCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    if (!mongoose.isValidObjectId(parsed.data.cartelId)) {
      res.status(400).json({ error: "invalid_cartel" });
      return;
    }
    const c = await Cartel.findById(parsed.data.cartelId);
    if (!c) {
      res.status(404).json({ error: "cartel_not_found" });
      return;
    }
    const { cartelId, ...rest } = parsed.data;
    const doc = await Quiz.create({
      ...rest,
      cartelId: new mongoose.Types.ObjectId(cartelId),
    });
    res.status(201).json(doc.toObject());
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = quizPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const patch = { ...parsed.data } as Record<string, unknown>;
    if (typeof patch.cartelId === "string" && mongoose.isValidObjectId(patch.cartelId)) {
      patch.cartelId = new mongoose.Types.ObjectId(patch.cartelId);
    }
    const doc = await Quiz.findByIdAndUpdate(id, patch, { new: true, runValidators: true }).lean();
    if (!doc) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    await QuizQuestion.deleteMany({ quizId: id });
    const r = await Quiz.findByIdAndDelete(id);
    if (!r) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post("/:id/questions", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = questionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const err = validateQuestionPayload(parsed.data);
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const maxOrder = await QuizQuestion.findOne({ quizId: id }).sort({ order: -1 }).select("order").lean();
    const order = parsed.data.order ?? (typeof maxOrder?.order === "number" ? maxOrder.order + 1 : 0);
    const q = await QuizQuestion.create({
      quizId: id,
      order,
      type: parsed.data.type,
      stem: parsed.data.stem,
      options: parsed.data.options,
      correctIndex: parsed.data.correctIndex,
      explanation: parsed.data.explanation ?? { fr: "", en: "", ar: "" },
    });
    res.status(201).json(q.toObject());
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/questions/:qid", requireAuth, async (req, res, next) => {
  try {
    const quizId = String(req.params.id);
    const qid = String(req.params.qid);
    if (!mongoose.isValidObjectId(quizId) || !mongoose.isValidObjectId(qid)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = questionSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const payload = { ...parsed.data };
    if (payload.options && payload.correctIndex !== undefined) {
      const err = validateQuestionPayload({
        type: (payload.type ?? "mcq") as "mcq" | "boolean",
        stem: payload.stem ?? { fr: "", en: "", ar: "" },
        options: payload.options,
        correctIndex: payload.correctIndex,
      });
      if (err) {
        res.status(400).json({ error: err });
        return;
      }
    }
    const doc = await QuizQuestion.findOneAndUpdate({ _id: qid, quizId }, payload, { new: true, runValidators: true }).lean();
    if (!doc) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

router.delete("/:id/questions/:qid", requireAuth, async (req, res, next) => {
  try {
    const quizId = String(req.params.id);
    const qid = String(req.params.qid);
    const r = await QuizQuestion.findOneAndDelete({ _id: qid, quizId });
    if (!r) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const reorderSchema = z.object({
  orderedQuestionIds: z.array(z.string()),
});

router.patch("/:id/questions/reorder", requireAuth, async (req, res, next) => {
  try {
    const quizId = String(req.params.id);
    if (!mongoose.isValidObjectId(quizId)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const bulk = parsed.data.orderedQuestionIds.map((qid, idx) => ({
      updateOne: {
        filter: { _id: qid, quizId },
        update: { $set: { order: idx } },
      },
    }));
    if (bulk.length) await QuizQuestion.bulkWrite(bulk);
    const questions = await QuizQuestion.find({ quizId }).sort({ order: 1 }).lean();
    res.json({ questions });
  } catch (e) {
    next(e);
  }
});

export default router;
