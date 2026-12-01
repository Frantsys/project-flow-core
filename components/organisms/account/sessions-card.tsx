"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { signOutEverywhereAction } from "@/server/actions/account.actions";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function SessionsCard() {
  const [pending, setPending] = useState(false);

  async function signOutEverywhere() {
    setPending(true);
    const result = await signOutEverywhereAction({});
    if (!result.success) {
      setPending(false);
      toast.error(result.error);
      return;
    }
    await signOut({ callbackUrl: "/auth/login?error=SessionRevoked" });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Sessões</CardTitle>
        <CardDescription>
          Esqueceu a conta aberta num computador emprestado ou perdeu o celular? Encerre todas as sessões;
          você entra de novo aqui em seguida. Trocar a senha também encerra todas.
        </CardDescription>
      </CardHeader>
      <CardFooter>
        <Button variant="outline" onClick={signOutEverywhere} disabled={pending}>
          {pending && <Spinner />}
          Sair de todos os dispositivos
        </Button>
      </CardFooter>
    </Card>
  );
}
