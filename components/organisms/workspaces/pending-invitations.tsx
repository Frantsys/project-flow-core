"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { inviteMemberAction, revokeInvitationAction } from "@/server/actions/member.actions";
import type { PendingInvitationDTO } from "@/server/services/invitation.service";
import { fullDate } from "@/lib/labels";
import { roleLabel } from "@/lib/labels";
import { Button } from "@/components/ui/button";

/** Convites enviados e ainda válidos, com reenvio e cancelamento. */
export function PendingInvitations({
  workspaceId,
  invitations,
}: {
  workspaceId: string;
  invitations: PendingInvitationDTO[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ success: true } | { success: false; error: string }>,
    message: string
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.success) return void toast.error(result.error);
      toast.success(message);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="pending-invites" className="flex flex-col gap-2 p-4">
      <h2 id="pending-invites" className="text-sm font-semibold">
        Convites pendentes ({invitations.length})
      </h2>
      <ul className="flex flex-col divide-y">
        {invitations.map((inv) => (
          <li key={inv.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium">{inv.email}</span>
            <span className="text-xs text-muted-foreground">
              {roleLabel[inv.role]} · vence em {fullDate(inv.expiresAt)}
              {inv.invitedBy && ` · por ${inv.invitedBy}`}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                run(
                  () => inviteMemberAction({ workspaceId, email: inv.email, role: inv.role }),
                  `Convite reenviado para ${inv.email}.`
                )
              }
            >
              Reenviar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive-text"
              disabled={pending}
              onClick={() =>
                run(
                  () => revokeInvitationAction({ workspaceId, invitationId: inv.id }),
                  `Convite para ${inv.email} cancelado.`
                )
              }
            >
              Cancelar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
