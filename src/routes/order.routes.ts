import { Router } from "express";
import { createOrder } from "../controllers/order.controller.ts";
import { requireUser } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/create-order", requireUser, createOrder);

export default router;
