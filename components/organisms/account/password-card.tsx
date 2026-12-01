"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { z } from "zod";
import { requestPasswordResetAction } from "@/server/actions/auth.actions";
import { changePasswordAction } from "@/server/actions/account.actions";
import { changePasswordSchema } from "@/server/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export type PasswordErrors = Partial<Record<"currentPassword" | "password" | "confirmPassword", string>>;

export function PasswordCard({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [pending, setPending] = useState(false);

  async function sendSetupLink() {
    setPending(true);
    const result = await requestPasswordResetAction({ email });
    setPending(false);
    if (result.success) toast.success(`Enviamos um link para ${email} criar a senha.`);
    else toast.error(result.error);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      const fe = z.flattenError(parsed.error).fieldErrors;
      return setErrors({
        currentPassword: fe.currentPassword?.[0],
        password: fe.password?.[0],
        confirmPassword: fe.confirmPassword?.[0],
      });
    }
    setPending(true);
    const result = await changePasswordAction(parsed.data);
    setPending(false);
    if (!result.success) {
      setErrors({ currentPassword: result.fieldErrors?.currentPassword?.[0] });
      if (!result.fieldErrors) toast.error(result.error);
      return;
    }
    setErrors({});
    form.reset();
    // a troca encerrou todas as sessões, esta também: entra de novo com a senha nova
    await signOut({ callbackUrl: "/auth/login?error=PasswordChanged" });
  }

  if (!hasPassword) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Senha</CardTitle>
          <CardDescription>
            Você entra pelo Google ou GitHub. Para também entrar com e-mail e senha, enviaremos um link para
            criar a senha.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={sendSetupLink} disabled={pending}>
            {pending && <Spinner />}
            Enviar link para criar senha
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const fields = [
    { name: "currentPassword", label: "Senha atual", autoComplete: "current-password" },
    { name: "password", label: "Nova senha", autoComplete: "new-password" },
    { name: "confirmPassword", label: "Confirmar nova senha", autoComplete: "new-password" },
  ] as const;

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="contents">
        <CardHeader>
          <CardTitle className="font-semibold">Senha</CardTitle>
          <CardDescription>Use pelo menos 8 caracteres.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {fields.map((f) => (
              <Field key={f.name} data-invalid={!!errors[f.name]}>
                <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
                <Input
                  id={f.name}
                  name={f.name}
                  type="password"
                  autoComplete={f.autoComplete}
                  aria-invalid={!!errors[f.name]}
                />
                <FieldError>{errors[f.name]}</FieldError>
              </Field>
            ))}
          </FieldGroup>
        </CardContent>
        <CardFooter className="flex-wrap gap-3">
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Alterar senha
          </Button>
          <Button variant="link" type="button" onClick={sendSetupLink} disabled={pending}>
            Esqueci a senha atual
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
