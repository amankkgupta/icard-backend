import { Router } from "express";
import { signup, login } from "../controllers/auth.controller.ts";
import {
  validateSignup,
  validateLogin,
} from "../middlewares/auth.middleware.ts";
import type { LoginInput, SignupInput } from "../services/auth.service.ts";

const router = Router();

router.post<"/signup", object, unknown, SignupInput>(
  "/signup",
  validateSignup,
  signup,
);
router.post<"/login", object, unknown, LoginInput>(
  "/login",
  validateLogin,
  login,
);

export default router;
