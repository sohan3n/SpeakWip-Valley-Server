import Stripe from "stripe";
import { env } from "../config/env.js";

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

export function isStripeConfigured() {
  return Boolean(stripe);
}

export async function createStripeCheckoutSession({
  title,
  amountUSD,
  transactionId,
  customerEmail,
}) {
  if (!stripe) {
    throw new Error("Stripe is not configured on the server yet.");
  }

  return stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: customerEmail,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: title },
          unit_amount: Math.round(amountUSD * 100), // cents
        },
        quantity: 1,
      },
    ],
    metadata: { transactionId },
    success_url: `${env.clientUrl}/payment/success?method=stripe&session_id={CHECKOUT_SESSION_ID}&tranId=${transactionId}`,
    cancel_url: `${env.clientUrl}/payment/cancel?tranId=${transactionId}`,
  });
}

export async function retrieveStripeSession(sessionId) {
  if (!stripe) {
    throw new Error("Stripe is not configured on the server yet.");
  }
  return stripe.checkout.sessions.retrieve(sessionId);
}