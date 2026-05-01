import bcrypt from "bcryptjs";
import { config } from "../config.js";
import { User } from "../models/User.js";

export async function ensureBootstrapAdmin(): Promise<void> {
  const email = config.adminBootstrapEmail.toLowerCase();
  const exists = await User.findOne({ email });
  if (exists) return;
  const passwordHash = await bcrypt.hash(config.adminBootstrapPassword, 12);
  await User.create({
    email,
    passwordHash,
    role: "admin",
  });
  // eslint-disable-next-line no-console
  console.info(`[bootstrap] Created admin user ${email}`);
}
