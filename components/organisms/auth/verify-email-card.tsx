"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { verifyEmailAction } from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldDescription, FieldError, FieldGroup } from "@/components/ui/field";
import { Heading, Done } from "@/components/molecules/auth-feedback";

/** Confirmação por botão, e não ao abrir a página: antivírus de e-mail abrem links sozinhos. */
export function VerifyEmailCard() {
  const token = useSearchParams().get("token") ?? "";
  const [error, setError] = useState<string | null>(token ? null : "Link inválido.");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    const result = await verifyEmailAction({ token });
    setPending(false);
    if (!result.success) return setError(result.error);
    setDone(true);
  }

  if (done) {
    return (
      <Done
        icon={CheckCircle2}
        title="E-mail confirmado"
        text="Tudo certo. Você já pode continuar de onde parou."
        href="/workspaces"
        cta="Ir para os workspaces"
      />
    );
  }

  return (
    <FieldGroup>
      <Heading title="Confirmar e-mail" text="Clique abaixo para confirmar que este e-mail é seu" />
      <Field>
        <FieldError>{error}</FieldError>
        <Button onClick={confirm} disabled={pending || !token}>
          {pending && <Spinner />}
          {pending ? "Confirmando…" : "Confirmar e-mail"}
        </Button>
        <FieldDescription className="text-center">
          <Link href="/account">Ir para Minha conta</Link>
        </FieldDescription>
      </Field>
    </FieldGroup>
  );
}
