import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../config/database.ts";
import { toPhonePeAmount } from "../config/payments.ts";
import { orders, payments } from "../db/schema.ts";
import { findOrder } from "./order.service.ts";
import {
  checkoutExpirySeconds,
  createPhonePeCheckout,
  getPhonePeStatus,
  phonePeEnabled,
} from "./phonepe.service.ts";

const expiryGrace = 60_000;
type Payment = typeof payments.$inferSelect;

export async function checkout(orderId: string, userId: string) {
  if (!phonePeEnabled) return;

  let order = await findOrder(orderId, userId);
  if (!order) {
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  }

  if (order.paymentStatus === "PENDING" && order.paymentId) {
    const pending = await findPayment(order.paymentId, userId);
    if (pending && pending.expiresAt.getTime() <= Date.now()) {
      await refreshPendingPayment(pending);
      order = await findOrder(orderId, userId);
    }
  }

  if (order?.paymentStatus === "UNPAID" || order?.paymentStatus === "FAILED") {
    await startCheckout(orderId, userId);
    order = await findOrder(orderId, userId);
  }

  const payment = order?.paymentId ? await findPayment(order.paymentId, userId) : undefined;
  if (order?.paymentStatus === "COMPLETED" || payment?.status === "COMPLETED") {
    throw Object.assign(new Error("Order is already paid"), { statusCode: 409 });
  }
  if (!payment) {
    throw Object.assign(new Error("Payment not found"), { statusCode: 404 });
  }

  const checkoutUrl = payment.status === "PENDING" && payment.expiresAt.getTime() > Date.now()
    ? payment.checkoutUrl ?? undefined
    : undefined;
  return { paymentId: payment.id, status: payment.status, checkoutUrl };
}

async function findPayment(paymentId: string, userId: string) {
  const [row] = await db.select({ payment: payments }).from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(and(eq(payments.id, paymentId), eq(orders.userId, userId)));
  return row?.payment;
}

export async function getPaymentStatus(paymentId: string, userId: string) {
  const payment = await findPayment(paymentId, userId);
  if (!phonePeEnabled || payment?.status !== "PENDING") return payment;

  await refreshPendingPayment(payment);
  return findPayment(paymentId, userId);
}

async function startCheckout(orderId: string, userId: string) {
  const id = randomUUID();
  const merchantOrderId = randomUUID();
  // The order update locks the row and allows only one request to reserve an attempt.
  const reservation = await db.execute<{ id: string; amount: string }>(sql`
    WITH reserved AS (
      UPDATE orders SET payment_status = 'PENDING', payment_id = ${id}
      WHERE id = ${orderId} AND user_id = ${userId}
        AND payment_status IN ('UNPAID', 'FAILED')
      RETURNING id, amount
    )
    INSERT INTO payments (id, order_id, merchant_order_id, amount, expires_at)
    SELECT ${id}, id, ${merchantOrderId}, amount,
      now() + ${checkoutExpirySeconds} * interval '1 second'
    FROM reserved
    RETURNING id, amount
  `);
  const attempt = reservation.rows[0];
  if (!attempt) return;

  try {
    const session = await createPhonePeCheckout(id, merchantOrderId, attempt.amount);
    const checkoutUrl = URL.canParse(session.redirectUrl) ? new URL(session.redirectUrl) : undefined;
    if (!session.orderId || checkoutUrl?.protocol !== "https:"
      || !Number.isSafeInteger(session.expireAt) || session.expireAt <= 0) {
      throw new Error("Invalid PhonePe checkout response");
    }
    await db.update(payments).set({
      providerOrderId: session.orderId,
      checkoutUrl: checkoutUrl.href,
      expiresAt: new Date(session.expireAt),
    }).where(and(eq(payments.id, id), eq(payments.status, "PENDING")));
  } catch {
    // PhonePe may have created the order even if we lost the response.
    console.warn("PhonePe checkout could not be confirmed", { paymentId: id });
  }
}

type PhonePeResult = {
  orderId: string;
  amount: number | string;
  state: string;
};

export async function applyPhonePeWebhook(merchantOrderId: string, result: PhonePeResult) {
  const [payment] = await db.select().from(payments).where(and(
    eq(payments.merchantOrderId, merchantOrderId),
    eq(payments.status, "PENDING"),
  ));
  if (payment) await applyPhonePeResult(payment, result);
}

async function applyPhonePeResult(payment: Payment, result: PhonePeResult) {
  if (!result.orderId || (payment.providerOrderId && result.orderId !== payment.providerOrderId)
    || String(result.amount) !== String(toPhonePeAmount(payment.amount))) {
    console.warn("PhonePe payment details do not match", { paymentId: payment.id });
    return;
  }

  if (result.state === "COMPLETED" || result.state === "FAILED") {
    await finishPayment(payment, result.state, result.orderId);
  } else if (result.state === "PENDING" && !payment.providerOrderId) {
    await db.update(payments).set({ providerOrderId: result.orderId }).where(and(
      eq(payments.id, payment.id),
      eq(payments.status, "PENDING"),
      sql`${payments.providerOrderId} IS NULL`,
    ));
  }
}

async function finishPayment(payment: Payment, status: "COMPLETED" | "FAILED", providerOrderId: string | null) {
  const result = await db.execute<{ id: string }>(sql`
    WITH changed AS (
      UPDATE payments SET status = ${status}, provider_order_id = ${providerOrderId}
      WHERE id = ${payment.id} AND status = 'PENDING'
        AND (provider_order_id IS NULL OR provider_order_id = ${providerOrderId})
      RETURNING id, order_id, status
    )
    UPDATE orders SET payment_status = changed.status::text::order_payment_status
    FROM changed
    WHERE orders.id = changed.order_id AND orders.payment_id = changed.id
    RETURNING orders.id
  `);
  if (status === "COMPLETED" && result.rows.length) {
    console.info("Payment successful", { orderId: payment.orderId, paymentId: payment.id });
  }
}

async function refreshPendingPayment(payment: Payment) {
  if (payment.status !== "PENDING") return;

  let result;
  try {
    result = await getPhonePeStatus(payment.merchantOrderId);
  } catch {
    console.warn("PhonePe status check failed", { paymentId: payment.id });
    return;
  }

  if (result) {
    if (result.merchantOrderId && result.merchantOrderId !== payment.merchantOrderId) {
      console.warn("PhonePe order ID does not match", { paymentId: payment.id });
      return;
    }
    await applyPhonePeResult(payment, result);
  } else if (!payment.providerOrderId && Date.now() > payment.expiresAt.getTime() + expiryGrace) {
    // PhonePe confirmed that the expired checkout was never created.
    await finishPayment(payment, "FAILED", null);
  }
}
