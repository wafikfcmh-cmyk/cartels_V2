import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { Species } from "../models/Species.js";
import { Cartel } from "../models/Cartel.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const i18n = z.object({
  fr: z.string().optional().default(""),
  en: z.string().optional().default(""),
  ar: z.string().optional().default(""),
});

const sectionSchema = z.object({
  key: z.enum([
    "localNames",
    "habitat",
    "size",
    "diet",
    "distribution",
    "particularity",
    "other",
  ]),
  title: i18n,
  body: i18n,
});

const imageSchema = z.object({
  url: z.string(),
  caption: i18n.optional(),
  order: z.number().optional().default(0),
});

const speciesCreateSchema = z.object({
  scientificName: z.string().min(1),
  commonName: i18n,
  shortDescription: i18n,
  sections: z.array(sectionSchema).optional().default([]),
  images: z.array(imageSchema).optional().default([]),
  videoUrl: z.string().optional().default(""),
  audioUrl: z.string().optional().default(""),
  active: z.boolean().optional().default(true),
  displayOrder: z.number().optional().default(0),
});

const speciesUpdateSchema = speciesCreateSchema.partial();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? "20")));
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const active =
      req.query.active === "true" ? true : req.query.active === "false" ? false : undefined;

    const filter: Record<string, unknown> = {};
    if (active !== undefined) filter.active = active;
    if (q) {
      filter.$or = [
        { scientificName: new RegExp(q, "i") },
        { "commonName.fr": new RegExp(q, "i") },
        { "commonName.en": new RegExp(q, "i") },
        { "commonName.ar": new RegExp(q, "i") },
      ];
    }

    const [items, total] = await Promise.all([
      Species.find(filter)
        .sort({ displayOrder: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Species.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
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
    const doc = await Species.findById(id).lean();
    if (!doc) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/cartels", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const sid = new mongoose.Types.ObjectId(id);
    const cartels = await Cartel.find({ speciesIds: sid }).sort({ number: 1 }).lean();
    res.json({ items: cartels });
  } catch (e) {
    next(e);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const parsed = speciesCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const doc = await Species.create(parsed.data);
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
    const parsed = speciesUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const doc = await Species.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    }).lean();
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
    const sid = new mongoose.Types.ObjectId(id);
    await Cartel.updateMany({ speciesIds: sid }, { $pull: { speciesIds: sid } });
    const r = await Species.findByIdAndDelete(id);
    if (!r) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const assignCartelsSchema = z.object({
  cartelIds: z.array(z.string()).default([]),
});

router.patch("/:id/cartels", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = assignCartelsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const speciesId = new mongoose.Types.ObjectId(id);
    const species = await Species.findById(speciesId);
    if (!species) {
      res.status(404).json({ error: "not_found" });
      return;
    }

    await Cartel.updateMany({ speciesIds: speciesId }, { $pull: { speciesIds: speciesId } });

    const cartelIds = parsed.data.cartelIds
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    for (const cid of cartelIds) {
      await Cartel.findByIdAndUpdate(cid, { $addToSet: { speciesIds: speciesId } });
    }

    const updated = await Cartel.find({ speciesIds: speciesId }).lean();
    res.json({ items: updated });
  } catch (e) {
    next(e);
  }
});

export default router;
