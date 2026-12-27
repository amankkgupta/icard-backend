import type { RequestHandler } from "express";
import { toPhonePeAmount } from "../config/payments.ts";
import * as orderService from "../services/order.service.ts";

type OrderBody = { product_name?: unknown; amount?: unknown };

export const createOrder: RequestHandler<object, unknown, OrderBody | undefined> = async (req, res) => {
  const { product_name, amount } = req.body ?? {};
  const productName = typeof product_name === "string" ? product_name.trim() : "";
  if (!productName || productName.includes("\0")) {
    res.status(400).json({ error: { message: "A valid product_name is required" } });
    return;
  }

  const price = typeof amount === "number" || typeof amount === "string"
    ? String(amount).trim()
    : "";
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(price) || toPhonePeAmount(price) < 100) {
    res.status(400).json({ error: { message: "amount must be at least 1 rupee, with up to 10 digits before the decimal and up to 2 after" } });
    return;
  }

  const order = await orderService.createOrder(res.locals.userId, productName, price);
  res.status(201).json({ ...order, amount: Number(order.amount) });
};
