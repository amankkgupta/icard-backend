export function toPhonePeAmount(amount: string): number {
  const [rupees, fraction = ""] = amount.split(".");
  return Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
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
  return { clientId, clientSecret, clientVersion, webhookUsername, webhookPassword, url, environment };
}
