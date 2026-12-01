"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { resetPasswordAction } from "@/server/actions/auth.actions";
import { resetPasswordSchema } from "@/server/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Heading, Done, BackToLogin } from "@/components/molecules/auth-feedback";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse({
      token,
      ...Object.fromEntries(new FormData(event.currentTarget)),
    });
    if (!parsed.success) {
      const fe = z.flattenError(parsed.error).fieldErrors;
      setErrors({ password: fe.password?.[0], confirmPassword: fe.confirmPassword?.[0] });
      if (fe.token) setFormError(fe.token[0] ?? null);
      return;
    }
    setErrors({});
    setFormError(null);
    setPending(true);
    const result = await resetPasswordAction(parsed.data);
    setPending(false);
    if (!result.success) return setFormError(result.error);
    setDone(true);
  }

  if (done) {
    return (
      <Done
        icon={CheckCircle2}
        title="Senha redefinida"
        text="Entre com o seu e-mail e a nova senha."
        href="/auth/login"
        cta="Ir para o login"
      />
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Heading title="Criar nova senha" text="Use pelo menos 8 caracteres" />
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Nova senha</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
          />
          <FieldError>{errors.password}</FieldError>
        </Field>
        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="confirmPassword">Confirmar nova senha</FieldLabel>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
          />
          <FieldError>{errors.confirmPassword}</FieldError>
        </Field>
        <Field>
          <FieldError>{formError}</FieldError>
          {formError && (
            <FieldDescription>
              <Link href="/auth/forgot">Pedir um novo link</Link>
            </FieldDescription>
          )}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {pending ? "Salvando…" : "Salvar nova senha"}
          </Button>
          <BackToLogin />
        </Field>
      </FieldGroup>
    </form>
  );
}
