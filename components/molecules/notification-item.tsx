import { describeNotification } from "@/lib/notification-format";
import { timeAgo } from "@/lib/history-format";
import { cn } from "@/lib/utils";
import type { NotificationDTO } from "@/server/services/notification.service";
import { UserAvatar } from "@/components/atoms/user-avatar";

/**
 * Uma notificação clicável: quem, o quê e quando. Não lida é uma nota amarela presa na lista (com a
 * tinta por cima, nos dois temas); lida volta ao papel branco.
 */
export function NotificationItem({
  notification: n,
  onOpen,
  compact = false,
}: {
  notification: NotificationDTO;
  onOpen: (n: NotificationDTO) => void;
  /** Versão do painel do sino: menor e mais justa. */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        "flex w-full items-start text-left outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring",
        compact ? "gap-2.5 px-3 py-2.5 text-[13px]" : "gap-3 px-4 py-3 text-sm",
        n.read ? "hover:bg-muted/60" : "bg-note-task text-note-ink hover:bg-note-task/85"
      )}
    >
      <UserAvatar name={n.actor?.name ?? "?"} image={n.actor?.image} size={compact ? "sm" : undefined} />
      <span className="min-w-0 flex-1">
        <span className={cn("block", !n.read && "font-medium")}>
          {describeNotification(n.type, n.actor?.name ?? "Alguém", n.title)}
        </span>
        <span className={cn("text-xs", n.read ? "text-muted-foreground" : "opacity-75")}>
          {timeAgo(n.createdAt)}
        </span>
      </span>
      {!n.read && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-note-ink">
          <span className="sr-only">Não lida</span>
        </span>
      )}
    </button>
  );
}
