import dotenv from "dotenv";

dotenv.config();

const requiredVars = ["MONGO_URI", "CLIENT_URL", "JWT_SECRET"];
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
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  resendApiKey: process.env.RESEND_API_KEY || "",
  fromEmail: process.env.FROM_EMAIL || "onboarding@resend.dev",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  serverUrl: (process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, ""),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  sslczStoreId: process.env.SSLCZ_STORE_ID || "",
  sslczStorePass: process.env.SSLCZ_STORE_PASS || "",
  sslczIsLive: process.env.SSLCZ_IS_LIVE === "true",
  toolsPassPriceBDT: Number(process.env.TOOLS_PASS_PRICE_BDT) || 499,
  toolsPassPriceUSD: Number(process.env.TOOLS_PASS_PRICE_USD) || 5,
};