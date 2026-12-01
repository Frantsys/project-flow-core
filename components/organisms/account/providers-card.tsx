"use client";

import { signIn } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const PROVIDERS = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
] as const;

export function ProvidersCard({ providers }: { providers: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Contas conectadas</CardTitle>
        <CardDescription>Entre com um clique usando o Google ou o GitHub.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {PROVIDERS.map((p) => {
          const connected = providers.includes(p.id);
          return (
            <div key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <span className="text-sm font-medium">{p.label}</span>
              {connected ? (
                <Badge variant="success">Conectado</Badge>
              ) : (
                <Button variant="outline" size="sm" onClick={() => signIn(p.id, { callbackUrl: "/account" })}>
                  Conectar
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
