import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { config } from "../config.js";
import { User } from "../models/User.js";
import type { Request } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireAdmin } from "../middleware/requireAuth.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["admin", "operator"]).optional(),
});

router.post("/login", (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation", details: parsed.error.flatten() });
    return;
  }
  passport.authenticate("local", { session: false }, (err: Error | null, user: Express.User | false) => {
    if (err) {
      next(err);
      return;
    }
    if (!user || !("_id" in user)) {
      res.status(401).json({ error: "invalid_credentials" });
      return;
    }
    const u = user as { _id: { toString: () => string }; email: string; role: string };
    const token = jwt.sign({ sub: u._id.toString(), role: u.role }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    } as jwt.SignOptions);
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: config.nodeEnv === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ user: { id: u._id.toString(), email: u.email, role: u.role } });
  })(req, res, next);
});

router.post("/logout", (_req, res) => {
  res.clearCookie("token", { sameSite: "lax", secure: config.nodeEnv === "production" });
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req: Request, res) => {
  const u = req.user!;
  res.json({ user: { id: u._id.toString(), email: u.email, role: u.role } });
});

router.post("/register", requireAuth, requireAdmin, async (req: Request, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "validation", details: parsed.error.flatten() });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const dup = await User.findOne({ email });
    if (dup) {
      res.status(409).json({ error: "email_exists" });
      return;
    }
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({
      email,
      passwordHash,
      role: parsed.data.role ?? "operator",
    });
    res.status(201).json({ user: { id: user._id.toString(), email: user.email, role: user.role } });
  } catch (e) {
    next(e);
  }
});

export default router;
