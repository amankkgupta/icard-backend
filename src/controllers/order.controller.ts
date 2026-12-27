import type { RequestHandler } from "express";
import * as orderService from "../services/order.service.ts";

export const createOrder: RequestHandler = async (_req, res) => {
  const order = await orderService.createOrder(res.locals.userId);
  res.status(201).json({ ...order, amount: Number(order.amount) });
};
