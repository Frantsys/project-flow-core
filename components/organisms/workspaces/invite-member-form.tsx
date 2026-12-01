"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { inviteMemberAction } from "@/server/actions/member.actions";
import { roleLabel } from "@/lib/labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Role } from "@/components/organisms/workspaces/member-actions";

/** Convida alguém por e-mail; a pessoa entra no workspace ao aceitar o link, com ou sem conta. */
export function InviteMemberForm({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-2 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await inviteMemberAction({ workspaceId, email, role });
          if (!result.success) {
            setError(result.fieldErrors?.email?.[0] ?? result.error);
            return;
          }
          setError(undefined);
          setEmail("");
          toast.success(`Convite enviado para ${result.data.email}.`);
          router.refresh();
        });
      }}
    >
      <div className="flex w-full flex-wrap items-end gap-2">
        <Field data-invalid={!!error} className="min-w-0 flex-[1_1_260px]">
          <FieldLabel htmlFor="member-email">Convidar pessoa por e-mail</FieldLabel>
          <Input
            id="member-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@empresa.com"
            aria-invalid={!!error}
            aria-describedby={error ? "member-email-error" : "member-email-help"}
            required
          />
        </Field>
        <Field className="w-36">
          <FieldLabel htmlFor="member-role">Papel</FieldLabel>
          <Select value={role} onValueChange={(v) => setRole(v as Role)}>
            <SelectTrigger id="member-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEMBER">{roleLabel.MEMBER}</SelectItem>
              <SelectItem value="ADMIN">{roleLabel.ADMIN}</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Button type="submit" disabled={pending || !email}>
          {pending && <Spinner />}
          Convidar
        </Button>
      </div>
      {error ? (
        <FieldError id="member-email-error">{error}</FieldError>
      ) : (
        <p id="member-email-help" className="text-[13px] text-muted-foreground">
          Enviaremos um link válido por 7 dias. Quem ainda não tem conta cria uma ao aceitar.
        </p>
      )}
    </form>
  );
}
