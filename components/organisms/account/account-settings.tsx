"use client";

import { useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { TwoFactorCard } from "@/components/organisms/account/two-factor-card";
import type { AccountDTO } from "@/server/services/account.service";
import { ProfileCard } from "@/components/organisms/account/profile-card";
import { EmailCard } from "@/components/organisms/account/email-card";
import { PasswordCard } from "@/components/organisms/account/password-card";
import { DeleteAccountCard } from "@/components/organisms/account/delete-account-card";
import { NotificationsCard } from "@/components/organisms/account/notifications-card";
import { SessionsCard } from "@/components/organisms/account/sessions-card";
import { ProvidersCard } from "@/components/organisms/account/providers-card";

export function AccountSettings({ account }: { account: AccountDTO }) {
  const sections = [
    { id: "perfil", label: "Perfil", card: <ProfileCard name={account.name} /> },
    {
      id: "email",
      label: "E-mail",
      card: <EmailCard email={account.email} verified={account.emailVerified} />,
    },
    {
      id: "notificacoes",
      label: "Notificações",
      card: <NotificationsCard notifyByEmail={account.notifyByEmail} />,
    },
    {
      id: "senha",
      label: "Senha",
      card: <PasswordCard email={account.email} hasPassword={account.hasPassword} />,
    },
    // a verificação em duas etapas protege o login com senha; sem senha não há o que proteger
    ...(account.hasPassword
      ? [
          {
            id: "duas-etapas",
            label: "Duas etapas",
            card: (
              <TwoFactorCard
                enabled={account.twoFactorEnabled}
                recoveryCodesLeft={account.recoveryCodesLeft}
              />
            ),
          },
        ]
      : []),
    { id: "contas", label: "Contas", card: <ProvidersCard providers={account.providers} /> },
    { id: "sessoes", label: "Sessões", card: <SessionsCard /> },
    {
      id: "excluir",
      label: "Excluir",
      card: <DeleteAccountCard email={account.email} ownedWorkspaces={account.ownedWorkspaces} />,
    },
  ];

  // as seções chegam por streaming, depois de o navegador procurar a âncora: rola aqui (/account#senha)
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    // só esta tela precisa do provider: é ele que atualiza o nome guardado na sessão
    <SessionProvider>
      {/* página longa: o índice fica preso no topo e leva direto a cada seção (o link também serve
          para mandar alguém para /account#senha) */}
      <nav
        aria-label="Seções da conta"
        className="sticky top-0 z-10 -mx-2 -mt-2 bg-background/95 px-2 py-2 backdrop-blur supports-backdrop-filter:bg-background/80"
      >
        {/* mesmo desenho das abas de Configurações (TabsList), para não parecer uma fileira de botões */}
        <ul className="flex w-fit max-w-full [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-lg bg-muted p-[3px]">
          {sections.map((s) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                className="inline-flex h-7 items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-background hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-6">
        {sections.map((s) => (
          // scroll-mt: a seção para abaixo do índice preso, não atrás dele
          <div key={s.id} id={s.id} className="scroll-mt-16">
            {s.card}
          </div>
        ))}
      </div>
    </SessionProvider>
  );
}
