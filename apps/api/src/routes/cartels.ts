import net from "node:net";
import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { Cartel } from "../models/Cartel.js";
import type { Request } from "express";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const cartelCreateSchema = z.object({
  label: z.string().min(1),
  number: z.string().min(1),
  macAddress: z.string().optional().default(""),
  ipAddress: z.string().optional().default(""),
  active: z.boolean().optional().default(true),
  mode: z.enum(["kiosk", "test"]).optional().default("kiosk"),
  defaultLang: z.enum(["fr", "en", "ar"]).optional().default("fr"),
  speciesIds: z.array(z.string()).optional().default([]),
});

const cartelUpdateSchema = cartelCreateSchema.partial();

function isDuplicateKeyError(error: unknown): error is { code: number; keyPattern?: Record<string, unknown> } {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;
}

function diffObject(before: Record<string, unknown>, after: Record<string, unknown>) {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of keys) {
    const a = JSON.stringify(before[k]);
    const b = JSON.stringify(after[k]);
    if (a !== b) changes[k] = { from: before[k], to: after[k] };
  }
  return changes;
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? "20")));
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filter: Record<string, unknown> = {};
    if (q) {
      filter.$or = [
        { label: new RegExp(q, "i") },
        { number: new RegExp(q, "i") },
        { macAddress: new RegExp(q, "i") },
      ];
    }
    const [items, total] = await Promise.all([
      Cartel.find(filter)
        .sort({ number: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("speciesIds")
        .lean(),
      Cartel.countDocuments(filter),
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
    const doc = await Cartel.findById(id).populate("speciesIds").lean();
    if (!doc) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

router.post("/", requireAuth, async (req: Request, res, next) => {
  try {
    const parsed = cartelCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const speciesIds = (parsed.data.speciesIds ?? [])
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const doc = await Cartel.create({
      ...parsed.data,
      speciesIds,
      history: [
        {
          userId: req.user!._id,
          action: "create",
          changes: parsed.data,
        },
      ],
    });
    res.status(201).json(await Cartel.findById(doc._id).populate("speciesIds").lean());
  } catch (e) {
    if (isDuplicateKeyError(e)) {
      res.status(409).json({ error: "duplicate_number" });
      return;
    }
    next(e);
  }
});

router.patch("/:id", requireAuth, async (req: Request, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = cartelUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const prev = await Cartel.findById(id).lean();
    if (!prev) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.speciesIds) {
      update.speciesIds = parsed.data.speciesIds
        .filter((sid) => mongoose.isValidObjectId(sid))
        .map((sid) => new mongoose.Types.ObjectId(sid));
    }
    const nextDoc = { ...prev, ...update };
    const changes = diffObject(prev as unknown as Record<string, unknown>, nextDoc as Record<string, unknown>);

    const doc = await Cartel.findByIdAndUpdate(
      id,
      {
        ...update,
        $push: {
          history: {
            $each: [
              {
                userId: req.user!._id,
                action: "update",
                changes,
              },
            ],
            $slice: -200,
          },
        },
      },
      { new: true, runValidators: true }
    )
      .populate("speciesIds")
      .lean();

    res.json(doc);
  } catch (e) {
    if (isDuplicateKeyError(e)) {
      res.status(409).json({ error: "duplicate_number" });
      return;
    }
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
    const r = await Cartel.findByIdAndDelete(id);
    if (!r) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const speciesOrderSchema = z.object({
  speciesIds: z.array(z.string()),
});

router.patch("/:id/species", requireAuth, async (req: Request, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const parsed = speciesOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const prev = await Cartel.findById(id).lean();
    if (!prev) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const speciesIds = parsed.data.speciesIds
      .filter((sid) => mongoose.isValidObjectId(sid))
      .map((sid) => new mongoose.Types.ObjectId(sid));

    const doc = await Cartel.findByIdAndUpdate(
      id,
      {
        speciesIds,
        $push: {
          history: {
            $each: [
              {
                userId: req.user!._id,
                action: "species_order",
                changes: { speciesIds: { from: prev.speciesIds, to: speciesIds } },
              },
            ],
            $slice: -200,
          },
        },
      },
      { new: true }
    )
      .populate("speciesIds")
      .lean();

    res.json(doc);
  } catch (e) {
    next(e);
  }
});

function pingHost(host: string, port: number, timeoutMs: number): Promise<{ ok: boolean; ms?: number }> {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = net.connect({ host, port }, () => {
      const ms = Date.now() - start;
      socket.destroy();
      resolve({ ok: true, ms });
    });
    socket.setTimeout(timeoutMs);
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ ok: false });
    });
    socket.on("error", () => {
      socket.destroy();
      resolve({ ok: false });
    });
  });
}

router.get("/:id/ping", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const c = await Cartel.findById(id).lean();
    if (!c) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const ip = (c.ipAddress ?? "").trim();
    if (!ip) {
      res.status(400).json({ error: "no_ip" });
      return;
    }
    const result = await pingHost(ip, 80, 3000);
    res.json({ target: ip, ...result });
  } catch (e) {
    next(e);
  }
});

export default router;
