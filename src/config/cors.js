import cors from "cors";
import { env } from "./env.js";

const allowedOrigins = [env.clientUrl];

if (!env.isProd) {
  allowedOrigins.push("http://localhost:3000");
}

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow Postman / server-to-server calls with no Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true, // Required for HttpOnly JWT cookies
});