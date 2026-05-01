import mongoose from "mongoose";
import { Router } from "express";
import { Species } from "../models/Species.js";
import { Cartel } from "../models/Cartel.js";
import { Quiz } from "../models/Quiz.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.get("/dashboard", requireAuth, async (_req, res, next) => {
  try {
    const [speciesTotal, speciesActive, cartelsTotal, cartelsActive, cartelsInactive, cartelsLean, quizzesTotal] =
      await Promise.all([
        Species.countDocuments(),
        Species.countDocuments({ active: true }),
        Cartel.countDocuments(),
        Cartel.countDocuments({ active: true }),
        Cartel.countDocuments({ active: false }),
        Cartel.find({}, { speciesIds: 1 }).lean(),
        Quiz.countDocuments(),
      ]);

    const assigned = new Set<string>();
    for (const c of cartelsLean) {
      for (const id of c.speciesIds ?? []) assigned.add(String(id));
    }
    const assignedIds = [...assigned].map((id) => new mongoose.Types.ObjectId(id));
    const speciesUnassigned =
      assignedIds.length === 0
        ? speciesTotal
        : await Species.countDocuments({ _id: { $nin: assignedIds } });

    res.json({
      speciesTotal,
      cartelsTotal,
      speciesUnassigned,
      cartelsActive,
      cartelsInactive,
      speciesActive,
      speciesInactive: speciesTotal - speciesActive,
      quizzesTotal,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
