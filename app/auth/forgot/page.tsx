import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/organisms/auth/forgot-password-form";

export const metadata: Metadata = { title: "Esqueci a senha" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
