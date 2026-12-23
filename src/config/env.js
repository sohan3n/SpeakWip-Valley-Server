import dotenv from "dotenv";

dotenv.config();

const requiredVars = ["MONGO_URI", "CLIENT_URL"];
for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL.replace(/\/$/, ""),
};