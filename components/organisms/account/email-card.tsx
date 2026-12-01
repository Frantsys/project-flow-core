"use client";

import { useState } from "react";
import { toast } from "sonner";
import { resendVerificationAction } from "@/server/actions/auth.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function EmailCard({ email, verified }: { email: string; verified: boolean }) {
  const [pending, setPending] = useState(false);

  async function resend() {
    setPending(true);
    const result = await resendVerificationAction({});
    setPending(false);
    if (result.success) toast.success(`Enviamos um novo link para ${email}.`);
    else toast.error(result.error);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">E-mail</CardTitle>
        <CardDescription>Usado para entrar e para recuperar a senha.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium">{email}</span>
        {verified ? (
          <Badge variant="success">Confirmado</Badge>
        ) : (
          <Badge variant="warning">Não confirmado</Badge>
        )}
      </CardContent>
      {!verified && (
        <CardFooter>
          <Button variant="outline" onClick={resend} disabled={pending}>
            {pending && <Spinner />}
            Reenviar link de confirmação
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
