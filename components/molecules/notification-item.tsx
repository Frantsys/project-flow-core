import { describeNotification } from "@/lib/notification-format";
import { timeAgo } from "@/lib/history-format";
import { cn } from "@/lib/utils";
import type { NotificationDTO } from "@/server/services/notification.service";
import { UserAvatar } from "@/components/atoms/user-avatar";

/** Uma notificação clicável: quem, o quê e quando; não lida ganha fundo e ponto. */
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
        "flex w-full items-start text-left outline-none hover:bg-muted/60 focus-visible:bg-muted",
        compact ? "gap-2.5 px-3 py-2.5 text-[13px]" : "gap-3 px-4 py-3 text-sm",
        !n.read && "bg-info-bg/40"
      )}
    >
      <UserAvatar name={n.actor?.name ?? "?"} image={n.actor?.image} size={compact ? "sm" : undefined} />
      <span className="min-w-0 flex-1">
        <span className={cn("block", !n.read && "font-medium")}>
          {describeNotification(n.type, n.actor?.name ?? "Alguém", n.title)}
        </span>
        <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
      </span>
      {!n.read && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-info-fg">
          <span className="sr-only">Não lida</span>
        </span>
      )}
    </button>
  );
}
