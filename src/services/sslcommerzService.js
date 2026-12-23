import SSLCommerzPayment from "sslcommerz-lts";
import { env } from "../config/env.js";

export function isSSLConfigured() {
  return Boolean(env.sslczStoreId && env.sslczStorePass);
}

function getSSLClient() {
  if (!isSSLConfigured()) {
    throw new Error("SSLCommerz sandbox keys are not configured yet.");
  }
  return new SSLCommerzPayment(
    env.sslczStoreId,
    env.sslczStorePass,
    env.sslczIsLive
  );
}

export async function initSSLCommerzPayment({
  title,
  amountBDT,
  transactionId,
  student,
}) {
  const sslcz = getSSLClient();

  const data = {
    total_amount: amountBDT,
    currency: "BDT",
    tran_id: transactionId,
    success_url: `${env.serverUrl}/api/payments/ssl/success`,
    fail_url: `${env.serverUrl}/api/payments/ssl/fail`,
    cancel_url: `${env.serverUrl}/api/payments/ssl/cancel`,
    ipn_url: `${env.serverUrl}/api/payments/ssl/ipn`,
    shipping_method: "NO",
    product_name: title,
    product_category: "Education",
    product_profile: "non-physical-goods",
    cus_name: student.name,
    cus_email: student.email,
    cus_add1: "Hathazari, Chattogram",
    cus_city: "Chattogram",
    cus_country: "Bangladesh",
    cus_phone: "01700000000",
  };

  return sslcz.init(data);
}

export async function validateSSLCommerzPayment(valId) {
  const sslcz = getSSLClient();
  return sslcz.validate({ val_id: valId });
}