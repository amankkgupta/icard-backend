import { Router } from "express";
import {
  createCheckout,
  getPayment,
  handlePhonePeWebhook,
} from "../controllers/payment.controller.ts";
import { requireUser } from "../middlewares/auth.middleware.ts";
import { captureRequestParams } from "../middlewares/logger.middleware.ts";

const router = Router();

router.post("/phonepe/checkout", requireUser, createCheckout);
router.get("/phonepe/getpayment:paymentId", captureRequestParams, requireUser, getPayment);
router.post("/phonepe/webhook", handlePhonePeWebhook);

export default router;
