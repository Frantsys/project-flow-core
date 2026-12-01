"use client";

import { can, canChangeRole, canRemoveMember } from "@/lib/permissions";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  removeMemberAction,
  transferOwnershipAction,
  updateMemberRoleAction,
} from "@/server/actions/member.actions";
import { roleLabel } from "@/lib/labels";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import type { WorkspaceRole } from "@/server/db/models";

export type Role = "ADMIN" | "MEMBER";

export interface MemberActionsProps {
  workspaceId: string;
  member: { id: string; name: string; role: WorkspaceRole };
  currentUser: { id: string; role: WorkspaceRole };
}

/**
 * Papel e remoção de um membro. Segue as regras do servidor: o dono não muda; admin não
 * mexe em outro admin; qualquer um pode sair do workspace.
 */
export function MemberActions({ workspaceId, member, currentUser }: MemberActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isSelf = member.id === currentUser.id;
  const canEditRole = canChangeRole(currentUser.role, member.role, isSelf);
  const canRemove = canRemoveMember(currentUser.role, member.role, isSelf);
  const canTransfer = can(currentUser.role, "workspace.transfer") && !isSelf;

  function run(
    action: () => Promise<{ success: true } | { success: false; error: string }>,
    message: string,
    after?: () => void
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(message);
      after?.();
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {pending && <Spinner className="text-muted-foreground" />}
      {canEditRole && (
        <Select
          value={member.role}
          onValueChange={(role) =>
            run(
              () => updateMemberRoleAction({ workspaceId, userId: member.id, role: role as Role }),
              `${member.name} agora é ${roleLabel[role as Role]}.`
            )
          }
        >
          <SelectTrigger size="sm" aria-label={`Papel de ${member.name}`} className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MEMBER">{roleLabel.MEMBER}</SelectItem>
            <SelectItem value="ADMIN">{roleLabel.ADMIN}</SelectItem>
          </SelectContent>
        </Select>
      )}
      {canTransfer && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm">
              Tornar dono
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Passar a posse para {member.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                {member.name} vira dono do workspace e você passa a ser admin. Só o novo dono pode excluir o
                workspace ou devolver a posse.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  run(
                    () => transferOwnershipAction({ workspaceId, userId: member.id }),
                    `${member.name} agora é o dono do workspace.`
                  )
                }
              >
                Passar a posse
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {canRemove && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive-text">
              {isSelf ? "Sair" : "Remover"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{isSelf ? "Sair do workspace?" : `Remover ${member.name}?`}</AlertDialogTitle>
              <AlertDialogDescription>
                {isSelf
                  ? "Você perde o acesso aos projetos e documentos. Para voltar, alguém precisa convidar você de novo."
                  : `${member.name} perde o acesso aos projetos e documentos. As tarefas atribuídas continuam com o nome dessa pessoa.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() =>
                  run(
                    () => removeMemberAction({ workspaceId, userId: member.id }),
                    isSelf ? "Você saiu do workspace." : `${member.name} foi removido.`,
                    isSelf ? () => router.push("/workspaces") : undefined
                  )
                }
              >
                {isSelf ? "Sair do workspace" : "Remover"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
