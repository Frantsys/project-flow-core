"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateNotificationPrefsAction } from "@/server/actions/account.actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function NotificationsCard({ notifyByEmail }: { notifyByEmail: boolean }) {
  const [checked, setChecked] = useState(notifyByEmail);
  const [pending, setPending] = useState(false);

  async function toggle(next: boolean) {
    setChecked(next);
    setPending(true);
    const result = await updateNotificationPrefsAction({ notifyByEmail: next });
    setPending(false);
    if (!result.success) {
      setChecked(!next);
      toast.error(result.error);
      return;
    }
    toast.success(next ? "Você vai receber e-mails de notificação." : "E-mails de notificação desligados.");
  }

  return (
    <Card id="notificacoes">
      <CardHeader>
        <CardTitle className="font-semibold">Notificações</CardTitle>
        <CardDescription>Tudo aparece no sino. Por e-mail, só o que pede ação sua.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-start gap-3">
          <Checkbox
            id="notify-email"
            checked={checked}
            disabled={pending}
            onCheckedChange={(v) => toggle(v === true)}
          />
          <div className="grid gap-1">
            <Label htmlFor="notify-email">Receber por e-mail</Label>
            <p className="text-sm text-muted-foreground">
              Quando atribuírem uma tarefa a você ou mencionarem você com @ num comentário.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
