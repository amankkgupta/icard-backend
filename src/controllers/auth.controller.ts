import type { RequestHandler } from "express";
import * as authService from "../services/auth.service.ts";
import type { LoginInput, SignupInput } from "../services/auth.service.ts";

// Controllers turn a request into a response.
export const signup: RequestHandler<object, unknown, SignupInput> = async (
  req,
  res,
) => {
  const result = await authService.signup(req.body);
  res.status(201).json({ message: "User registered successfully", ...result });
};

export const signin: RequestHandler<object, unknown, LoginInput> = async (
  req,
  res,
) => {
  const { created, user, token } = await authService.signin(req.body);
  res.status(created ? 201 : 200).json({ user, token });
};
