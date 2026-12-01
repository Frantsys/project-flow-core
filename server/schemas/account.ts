import { z } from "zod";
import { usernameField, emailField, passwordField, passwordsMatch } from "./auth";

export const updateProfileSchema = z.object({ username: usernameField });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirme a nova senha."),
  })
  .refine(passwordsMatch.check, passwordsMatch.error);

export const deleteAccountSchema = z.object({ email: emailField });

export const notificationPrefsSchema = z.object({ notifyByEmail: z.boolean() });

export const twoFactorCodeSchema = z.object({
  code: z.string().trim().min(6, "Digite o código de 6 dígitos.").max(20, "Código inválido."),
});
