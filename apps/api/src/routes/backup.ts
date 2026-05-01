import { Router } from "express";
import { z } from "zod";
import { Species } from "../models/Species.js";
import { Cartel } from "../models/Cartel.js";
import { User } from "../models/User.js";
import { Quiz } from "../models/Quiz.js";
import { QuizQuestion } from "../models/QuizQuestion.js";
import type { Request } from "express";
import { requireAuth, requireAdmin } from "../middleware/requireAuth.js";

const router = Router();

router.get("/export", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const [species, cartels, users, quizzes, quizQuestions] = await Promise.all([
      Species.find().lean(),
      Cartel.find().lean(),
      User.find().select("+passwordHash").lean(),
      Quiz.find().lean(),
      QuizQuestion.find().lean(),
    ]);
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      species,
      cartels,
      quizzes,
      quizQuestions,
      users: users.map((u: { email: string; passwordHash: string; role: string }) => ({
        email: u.email,
        passwordHash: u.passwordHash,
        role: u.role,
      })),
    };
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="cartel-backup-${Date.now()}.json"`);
    res.send(JSON.stringify(payload, null, 2));
  } catch (e) {
    next(e);
  }
});

const importSchema = z.object({
  version: z.number(),
  species: z.array(z.unknown()),
  cartels: z.array(z.unknown()),
  quizzes: z.array(z.unknown()).optional(),
  quizQuestions: z.array(z.unknown()).optional(),
});

router.post("/import", requireAuth, requireAdmin, async (req: Request, res, next) => {
  try {
    const body = typeof req.body === "object" && req.body !== null ? req.body : {};
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const { species, cartels, quizzes = [], quizQuestions = [] } = parsed.data as {
      species: Record<string, unknown>[];
      cartels: Record<string, unknown>[];
      quizzes?: Record<string, unknown>[];
      quizQuestions?: Record<string, unknown>[];
    };

    const session = await Species.startSession();
    session.startTransaction();
    try {
      await Species.deleteMany({}, { session });
      await Cartel.deleteMany({}, { session });
      await Quiz.deleteMany({}, { session });
      await QuizQuestion.deleteMany({}, { session });

      if (species.length) await Species.insertMany(species as never[], { session });
      if (cartels.length) await Cartel.insertMany(cartels as never[], { session });
      if (quizzes.length) await Quiz.insertMany(quizzes as never[], { session });
      if (quizQuestions.length) await QuizQuestion.insertMany(quizQuestions as never[], { session });

      await session.commitTransaction();
    } catch (e) {
      await session.abortTransaction();
      throw e;
    } finally {
      session.endSession();
    }

    res.json({
      ok: true,
      imported: {
        species: species.length,
        cartels: cartels.length,
        quizzes: quizzes.length,
        quizQuestions: quizQuestions.length,
      },
    });
  } catch (e) {
    next(e);
  }
});

export default router;
