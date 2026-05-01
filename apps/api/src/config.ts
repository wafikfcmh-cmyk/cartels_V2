import path from "node:path";
import { fileURLToPath } from "node:url";

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(sourceDir, "../../..");

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Missing env: ${name}`);
  return v;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? "4080"),
  mongoUri: req("MONGODB_URI", "mongodb://localhost:27019/cartel_museum"),
  jwtSecret: req("JWT_SECRET", "dev-only-change-in-production"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:5380,http://127.0.0.1:5380,http://localhost:5381,http://127.0.0.1:5381")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  uploadDir: path.resolve(repoRoot, process.env.UPLOAD_DIR ?? "uploads"),
  adminBootstrapEmail: process.env.ADMIN_BOOTSTRAP_EMAIL ?? "admin@museum.local",
  adminBootstrapPassword: process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "ChangeMe123!",
};
