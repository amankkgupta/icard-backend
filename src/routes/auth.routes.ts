import { Router } from "express";
import { signup, signin } from "../controllers/auth.controller.ts";
import {
  validateSignup,
  validateSignin,
} from "../middlewares/auth.middleware.ts";
import type { LoginInput, SignupInput } from "../services/auth.service.ts";

const router = Router();

router.post<"/signup", object, unknown, SignupInput>(
  "/signup",
  validateSignup,
  signup,
);
router.post<"/signin", object, unknown, LoginInput>(
  "/signin",
  validateSignin,
  signin,
);

export default router;
