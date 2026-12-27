import type { RequestHandler } from "express";
import { isUuid } from "../middlewares/auth.middleware.ts";
import * as paymentService from "../services/payment.service.ts";
import { verifyPhonePeWebhook } from "../services/phonepe.service.ts";

type CheckoutBody = { orderId?: unknown };
type WebhookBody = {
  event?: unknown;
  payload?: { merchantOrderId?: unknown; orderId?: unknown; amount?: unknown; state?: unknown };
};

export const createCheckout: RequestHandler<object, unknown, CheckoutBody> = async (req, res) => {
  const orderId = req.body?.orderId;
  if (!isUuid(orderId)) {
    res.status(400).json({ error: { message: "A valid orderId is required" } });
    return;
  }

  const checkout = await paymentService.checkout(orderId, res.locals.userId);
  if (!checkout) {
    res.status(503).json({ error: { message: "PhonePe checkout is unavailable" } });
    return;
  }

  if (checkout.checkoutUrl) res.set("Cache-Control", "no-store");
  const isPreparing = checkout.status === "PENDING" && !checkout.checkoutUrl;
  res.status(isPreparing ? 202 : 200).json(checkout);
};

export const getPayment: RequestHandler<{ paymentId: string }> = async (req, res) => {
  const { paymentId } = req.params;
  const payment = isUuid(paymentId)
    ? await paymentService.getPaymentStatus(paymentId, res.locals.userId)
    : undefined;

  if (!payment) {
    res.status(404).json({ error: { message: "Payment not found" } });
    return;
  }

  res.set("Cache-Control", "no-store");
  res.json({
    paymentId: payment.id,
    orderId: payment.orderId,
    amount: Number(payment.amount),
    status: payment.status,
  });
};

export const handlePhonePeWebhook: RequestHandler<object, unknown, WebhookBody> = async (req, res) => {
  if (!verifyPhonePeWebhook(req.get("Authorization"))) {
    res.status(401).json({ error: { message: "Invalid webhook authorization" } });
    return;
  }

  const { event, payload } = req.body ?? {};
  if (event !== "checkout.order.completed" && event !== "checkout.order.failed") {
    res.sendStatus(204);
    return;
  }

  const expectedState = event === "checkout.order.completed" ? "COMPLETED" : "FAILED";
  const { merchantOrderId, orderId, amount, state } = payload ?? {};
  if (!isUuid(merchantOrderId) || typeof orderId !== "string" || !orderId
    || typeof amount !== "number" || !Number.isSafeInteger(amount) || state !== expectedState) {
    res.status(400).json({ error: { message: "Invalid PhonePe payment details" } });
    return;
  }

  await paymentService.applyPhonePeWebhook(merchantOrderId, { orderId, amount, state: expectedState });
  res.sendStatus(204);
};
