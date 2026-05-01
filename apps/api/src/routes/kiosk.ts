import mongoose from "mongoose";
import { Router } from "express";
import { Cartel } from "../models/Cartel.js";
import { Species } from "../models/Species.js";

const router = Router();

/** Public kiosk: resolve cartel by number or MAC (case-insensitive), optional ?lang= */
router.get("/cartel", async (req, res, next) => {
  try {
    const number = typeof req.query.number === "string" ? req.query.number.trim() : "";
    const mac = typeof req.query.mac === "string" ? req.query.mac.trim().toLowerCase() : "";
    if (!number && !mac) {
      res.status(400).json({ error: "number_or_mac_required" });
      return;
    }
    const filter = number
      ? { number, active: true }
      : { macAddress: new RegExp(`^${escapeRegex(mac)}$`, "i"), active: true };
    const cartel = await Cartel.findOne(filter).lean();
    if (!cartel) {
      res.status(404).json({ error: "cartel_not_found" });
      return;
    }
    const ids = (cartel.speciesIds ?? []).map((id) => new mongoose.Types.ObjectId(String(id)));
    const species =
      ids.length === 0
        ? []
        : await Species.find({ _id: { $in: ids }, active: true }).sort({ displayOrder: 1 }).lean();

    const order = new Map(ids.map((id, i) => [String(id), i]));
    species.sort((a, b) => (order.get(String(a._id)) ?? 0) - (order.get(String(b._id)) ?? 0));

    const { history: _h, ...safeCartel } = cartel;
    res.json({ cartel: safeCartel, species });
  } catch (e) {
    next(e);
  }
});

router.get("/species/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "invalid_id" });
      return;
    }
    const doc = await Species.findOne({ _id: id, active: true }).lean();
    if (!doc) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(doc);
  } catch (e) {
    next(e);
  }
});

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default router;
