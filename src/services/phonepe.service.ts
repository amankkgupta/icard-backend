import { createHash, timingSafeEqual } from "node:crypto";
import { Env, StandardCheckoutClient, StandardCheckoutPayRequest } from "@phonepe-pg/pg-sdk-node";
import { getPhonePeConfig, toPhonePeAmount } from "../config/payments.ts";

const config = getPhonePeConfig();
export const phonePeEnabled = Boolean(config);
export const checkoutExpirySeconds = 1200;

const callbackHash = config
  ? createHash("sha256").update(`${config.webhookUsername}:${config.webhookPassword}`).digest()
  : undefined;

export function verifyPhonePeWebhook(header: string | undefined) {
  return Boolean(callbackHash && header && /^[a-f0-9]{64}$/i.test(header)
    && timingSafeEqual(callbackHash, Buffer.from(header, "hex")));
}

let checkoutClient: StandardCheckoutClient | undefined;

function client() {
  if (checkoutClient) return checkoutClient;
  if (!config) {
    throw new Error("PhonePe is not configured");
  }
  const checkout = StandardCheckoutClient.getInstance(
    config.clientId,
    config.clientSecret,
    config.clientVersion,
    config.environment === "production" ? Env.PRODUCTION : Env.SANDBOX,
    false,
  );
  checkout.httpClient.defaults.timeout = 5000;
  // The SDK logs OAuth failures. Keep request bodies and headers out of those errors.
  checkout.httpClient.interceptors.response.use(undefined, (error) => {
    const status: unknown = error?.response?.status;
    if (typeof status !== "number") throw new Error("PhonePe connection failed");
    const data = error.response.data;
    const code: unknown = data?.errorCode ?? data?.code;
    throw Object.assign(new Error("PhonePe rejected the request"), {
      isAxiosError: true,
      response: {
        status,
        statusText: "PhonePe rejected the request",
        data: typeof code === "string" && /^[A-Z0-9_]{1,80}$/.test(code) ? { code } : {},
      },
    });
  });
  checkoutClient = checkout;
  return checkout;
}

function withTimeout<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("PhonePe request timed out")), 8000);
    void request.then(resolve, reject).finally(() => clearTimeout(timeout));
  });
}

export function createPhonePeCheckout(paymentId: string, merchantOrderId: string, amount: string) {
  if (!config) throw new Error("PhonePe is not configured");
  const returnUrl = new URL(config.url);
  returnUrl.searchParams.set("paymentId", paymentId);
  const request = StandardCheckoutPayRequest.builder()
    .merchantOrderId(merchantOrderId)
    .amount(toPhonePeAmount(amount))
    .redirectUrl(returnUrl.toString())
    .expireAfter(checkoutExpirySeconds)
    .disablePaymentRetry(true)
    .build();
  return withTimeout(client().pay(request));
}

export async function getPhonePeStatus(merchantOrderId: string) {
  try {
    const result = await withTimeout(client().getOrderStatus(merchantOrderId));
    if (!result || ("code" in result && result.code === "INVALID_MERCHANT_ORDER_ID")) {
      return;
    }
    return result;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error
      && error.code === "INVALID_MERCHANT_ORDER_ID") {
      return;
    }
    throw error;
  }
}
