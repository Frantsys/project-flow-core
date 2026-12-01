"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { updateProfileAction } from "@/server/actions/account.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function ProfileCard({ name }: { name: string }) {
  const router = useRouter();
  const { update } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = String(new FormData(event.currentTarget).get("username") ?? "");
    setPending(true);
    const result = await updateProfileAction({ username });
    if (result.success) await update({ name: result.data.username });
    setPending(false);

    if (!result.success) return setError(result.fieldErrors?.username?.[0] ?? result.error);
    setError(null);
    toast.success("Nome atualizado.");
    router.refresh();
  }

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="contents">
        <CardHeader>
          <CardTitle className="font-semibold">Perfil</CardTitle>
          <CardDescription>Como o seu nome aparece para o time.</CardDescription>
        </CardHeader>
        <CardContent>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="username">Nome</FieldLabel>
            <Input
              id="username"
              name="username"
              defaultValue={name}
              autoComplete="name"
              aria-invalid={!!error}
            />
            <FieldError>{error}</FieldError>
          </Field>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Salvar
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
