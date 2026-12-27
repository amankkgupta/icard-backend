export function toPhonePeAmount(amount: string): number {
  const [rupees, fraction = ""] = amount.split(".");
  return Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
}

export const product = {
  name: process.env.ICARD_PRODUCT_NAME?.trim() || "iCard",
  amount: process.env.ICARD_AMOUNT?.trim() || "499",
};

if (!/^\d{1,10}(\.\d{1,2})?$/.test(product.amount) || toPhonePeAmount(product.amount) < 100) {
  throw new Error("ICARD_AMOUNT must be at least 1 rupee, with up to two decimal places");
}

export function getPhonePeConfig() {
  const {
    PHONEPE_CLIENT_ID: clientId,
    PHONEPE_CLIENT_SECRET: clientSecret,
    PHONEPE_CLIENT_VERSION: clientVersionValue,
    PHONEPE_WEBHOOK_USERNAME: webhookUsername,
    PHONEPE_WEBHOOK_PASSWORD: webhookPassword,
    CHECKOUT_RETURN_URL: returnUrl,
    PHONEPE_ENV: environment = "sandbox",
  } = process.env;
  if (![clientId, clientSecret, clientVersionValue, webhookUsername, webhookPassword, returnUrl].some(Boolean)
    && environment === "sandbox") {
    return;
  }
  const clientVersion = Number(clientVersionValue);
  const url = URL.canParse(returnUrl ?? "") ? new URL(returnUrl!) : undefined;
  if (!clientId || !clientSecret || !Number.isSafeInteger(clientVersion) || clientVersion < 1
    || !webhookUsername || !webhookPassword || !url || !["https:", "http:"].includes(url.protocol)
    || (environment !== "sandbox" && environment !== "production")
    || (environment === "production" && url.protocol !== "https:")) {
    throw new Error("Set the PhonePe credentials, webhook credentials, and a valid CHECKOUT_RETURN_URL");
  }
  if (environment === "production" && !process.env.ICARD_AMOUNT?.trim()) {
    throw new Error("Set ICARD_AMOUNT explicitly for production");
  }
  return { clientId, clientSecret, clientVersion, webhookUsername, webhookPassword, url, environment };
}
