import type { CorsOptions } from "cors";
import { config } from "./config.js";

const localhostDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export const corsOptions: CorsOptions = {
  credentials: true,
  origin(origin, callback) {
    if (config.nodeEnv === "development" && origin && localhostDev.test(origin)) {
      callback(null, origin);
      return;
    }
    if (!origin) {
      callback(null, true);
      return;
    }
    if (config.corsOrigins.includes(origin)) {
      callback(null, origin);
      return;
    }
    callback(null, false);
  },
};
