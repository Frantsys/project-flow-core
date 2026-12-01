"use server";

import { createAction } from "../lib/action";
import {
  signUp,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  resendVerification,
} from "../services/auth.service";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signUpSchema,
  verifyEmailSchema,
  emptySchema,
} from "../schemas";

export const signUpAction = createAction({
  name: "auth.signUp",
  schema: signUpSchema,
  public: true,
  handler: (input) => signUp(input),
});

export const requestPasswordResetAction = createAction({
  name: "auth.requestPasswordReset",
  schema: forgotPasswordSchema,
  public: true,
  handler: (input) => requestPasswordReset(input),
});

export const resetPasswordAction = createAction({
  name: "auth.resetPassword",
  schema: resetPasswordSchema,
  public: true,
  handler: (input) => resetPassword(input),
});

export const verifyEmailAction = createAction({
  name: "auth.verifyEmail",
  schema: verifyEmailSchema,
  public: true,
  handler: (input) => verifyEmail(input),
});

export const resendVerificationAction = createAction({
  name: "auth.resendVerification",
  schema: emptySchema,
  handler: (input, { userId }) => resendVerification(userId, input),
});
