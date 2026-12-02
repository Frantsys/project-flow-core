"use client";

import { Stamp } from "@/components/atoms/stamp";
import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { deleteAccountAction } from "@/server/actions/account.actions";
import type { AccountDTO } from "@/server/services/account.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function DeleteAccountCard({
  email,
  ownedWorkspaces,
}: {
  email: string;
  ownedWorkspaces: AccountDTO["ownedWorkspaces"];
}) {
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const blocked = ownedWorkspaces.length > 0;

  async function onDelete(event: React.MouseEvent) {
    event.preventDefault(); // mantém o diálogo aberto enquanto a exclusão roda
    setPending(true);
    const result = await deleteAccountAction({ email: typed });
    if (!result.success) {
      setPending(false);
      toast.error(result.error);
      return;
    }
    await signOut({ callbackUrl: "/auth/login" });
  }

  return (
    // zona de perigo: o cartão é igual aos outros; quem avisa é o carimbo, não um cartão todo vermelho
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3 font-semibold">
          Excluir conta
          <Stamp tone="danger">Irreversível</Stamp>
        </CardTitle>
        <CardDescription>
          Você sai de todos os workspaces e as tarefas atribuídas a você ficam sem responsável. Comentários e
          histórico continuam, sem o seu nome. Não pode ser desfeito.
        </CardDescription>
      </CardHeader>
      {blocked && (
        <CardContent className="text-sm">
          <p className="mb-2">Antes, exclua os workspaces de que você é dono:</p>
          <ul className="list-disc pl-5">
            {ownedWorkspaces.map((w) => (
              <li key={w.slug}>
                <Link className="underline underline-offset-4" href={`/w/${w.slug}/settings`}>
                  {w.name}
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      )}
      <CardFooter>
        <AlertDialog onOpenChange={(open) => !open && setTyped("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={blocked}>
              Excluir conta
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir sua conta?</AlertDialogTitle>
              <AlertDialogDescription>
                Sua conta e o acesso a todos os workspaces serão removidos. Não é possível desfazer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Field>
              <FieldLabel htmlFor="confirm-email">
                Digite <span className="font-mono">{email}</span> para confirmar
              </FieldLabel>
              <Input
                id="confirm-email"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
            </Field>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={typed.trim().toLowerCase() !== email || pending}
                onClick={onDelete}
              >
                {pending && <Spinner />}
                Excluir conta
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
}
