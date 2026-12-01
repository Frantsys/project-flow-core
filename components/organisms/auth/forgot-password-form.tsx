"use client";

import { useState } from "react";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { requestPasswordResetAction } from "@/server/actions/auth.actions";
import { forgotPasswordSchema } from "@/server/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Heading, Done, BackToLogin } from "@/components/molecules/auth-feedback";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError(z.flattenError(parsed.error).fieldErrors.email?.[0] ?? "Informe um e-mail válido.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await requestPasswordResetAction(parsed.data);
    setPending(false);
    if (!result.success) return setError(result.error);
    setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <Done
        icon={MailCheck}
        title="Confira seu e-mail"
        text={`Se existir uma conta com ${sentTo}, enviamos um link para redefinir a senha. Ele vale por 30 minutos.`}
        href="/auth/login"
        cta="Voltar para o login"
      />
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Heading title="Esqueceu a senha?" text="Enviaremos um link para você criar uma nova" />
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nome@empresa.com"
            aria-invalid={!!error}
          />
          <FieldError>{error}</FieldError>
        </Field>
        <Field>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {pending ? "Enviando…" : "Enviar link"}
          </Button>
          <BackToLogin />
        </Field>
      </FieldGroup>
    </form>
  );
}
