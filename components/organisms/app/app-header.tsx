import { Suspense } from "react";
import { NAV } from "@/lib/navigation";
import Link from "next/link";
import { Building2, ListChecks } from "lucide-react";
import { requireUser } from "@/lib/session";
import { CommandMenuButton } from "@/components/organisms/app/command-menu";
import { Logo } from "@/components/atoms/logo";
import { NotificationBell } from "@/components/organisms/app/notification-bell";
import { UserMenu } from "@/components/molecules/user-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const LINKS = [
  { href: "/workspaces", label: "Workspaces", icon: Building2 },
  { href: "/my-work", label: "Minhas tarefas", icon: ListChecks },
] as const;

/**
 * Cabeçalho das telas fora de um workspace (Workspaces, Minhas tarefas, Notificações, Minha conta):
 * os mesmos itens no mesmo lugar em todas, com a tela atual marcada. É o trilho azul-caneta deitado
 * (classe `rail`): busca, sino e menu de conta leem as cores dele sem variantes próprias.
 */
export function AppHeader({ current }: { current?: (typeof LINKS)[number]["href"] }) {
  return (
    <header
      style={{ viewTransitionName: "app-header" }}
      className="rail flex h-14 items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground sm:px-6"
    >
      <Logo />
      <div className="flex items-center gap-1 sm:gap-2">
        <CommandMenuButton className="hidden w-56 md:flex" />
        <nav aria-label="Principal" className="flex items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Button
              key={href}
              asChild
              variant="ghost"
              // a tela atual é a nota amarela, como o item ativo do trilho lateral
              className="aria-[current=page]:bg-sidebar-primary aria-[current=page]:text-sidebar-primary-foreground aria-[current=page]:hover:bg-sidebar-primary aria-[current=page]:hover:text-sidebar-primary-foreground"
            >
              <Link
                href={href}
                transitionTypes={NAV}
                aria-current={current === href ? "page" : undefined}
                aria-label={label}
                style={current === href ? { viewTransitionName: "header-active" } : undefined}
              >
                <Icon aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            </Button>
          ))}
        </nav>
        <NotificationBell />
        <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}

async function Account() {
  return <UserMenu user={await requireUser()} />;
}
