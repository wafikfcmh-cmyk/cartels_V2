import fs from "node:fs";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import passport from "passport";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { config } from "./config.js";
import { corsOptions } from "./corsOptions.js";
import { connectDb, disconnectDb } from "./db.js";
import { configurePassport } from "./passport.js";
import { ensureBootstrapAdmin } from "./seed/bootstrapAdmin.js";
import { openApiDocument } from "./openapi.js";
import { mongoState, setMongoState } from "./mongoState.js";

import authRoutes from "./routes/auth.js";
import speciesRoutes from "./routes/species.js";
import cartelsRoutes from "./routes/cartels.js";
import kioskRoutes from "./routes/kiosk.js";
import mediaRoutes from "./routes/media.js";
import statsRoutes from "./routes/stats.js";
import backupRoutes from "./routes/backup.js";
import quizzesRoutes from "./routes/quizzes.js";
import quizKioskRoutes from "./routes/quizKiosk.js";
import { landingHtml } from "./landingHtml.js";

if (!fs.existsSync(config.uploadDir)) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

configurePassport();

const app = express();
app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: "50mb" }));
app.use(passport.initialize());

app.get("/", (_req, res) => {
  res.type("html").send(landingHtml(config.port, mongoState));
});

const limiter = rateLimit({ windowMs: 60_000, max: 300 });
app.use(limiter);

app.use("/uploads", express.static(config.uploadDir));

app.get("/health", (_req, res) => {
  const ready = mongoState.status === "ok";
  res.status(200).json({
    listening: true,
    ready,
    mongo: mongoState.status,
    ...(mongoState.status === "error" ? { mongoError: mongoState.message } : {}),
  });
});
app.get("/openapi.json", (_req, res) => res.json(openApiDocument));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use("/api/auth", authRoutes);
app.use("/api/species", speciesRoutes);
app.use("/api/cartels", cartelsRoutes);
app.use("/api/kiosk", kioskRoutes);
app.use("/api/kiosk", quizKioskRoutes);
app.use("/api/media", mediaRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/backup", backupRoutes);
app.use("/api/quizzes", quizzesRoutes);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: "internal_error" });
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

app.listen(config.port, () => {
  // Sans 2e argument : Node lie sur :: (IPv6) si dispo → « localhost » et IPv4 fonctionnent mieux ensemble.
  // eslint-disable-next-line no-console
  console.info(`API listening on port ${config.port} — essayez http://127.0.0.1:${config.port}/ (MongoDB: tentative de connexion…)`);
  void (async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        await connectDb();
        setMongoState({ status: "ok" });
        await ensureBootstrapAdmin();
        // eslint-disable-next-line no-console
        if (attempt > 1) console.info(`MongoDB connecté après ${attempt} tentative(s).`);
        else console.info("MongoDB connecté — prêt.");
        return;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setMongoState({ status: "error", message: msg });
        try {
          await disconnectDb();
        } catch {
          /* ignore */
        }
        // eslint-disable-next-line no-console
        console.error(
          `[MongoDB] tentative ${attempt} échouée → ${msg.slice(0, 120)} — nouvelle tentative dans 5s (URI: ${config.mongoUri})`
        );
        await delay(5000);
      }
    }
  })();
});
