import express from "express";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { corsMiddleware } from "./config/cors.js";
import { env } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./middleware/errorHandler.js";

const app = express();

// Trust reverse proxy headers (Render/Railway) for Secure cookies
app.set("trust proxy", 1);

app.use(corsMiddleware);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (!env.isProd) {
  app.use(morgan("dev"));
}

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "speakwip-valley-server",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;