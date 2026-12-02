# Política de segurança

## Como relatar uma vulnerabilidade

Não abra uma issue pública. Use o relato privado do GitHub:
**Security › Report a vulnerability** neste repositório.

Inclua o que for possível: passos para reproduzir, impacto e a versão (commit) afetada.
A resposta inicial sai em até 7 dias.

## Versões suportadas

Só a `main` publicada em produção recebe correções.

## O que já existe

- Senhas com bcrypt, verificação em duas etapas (TOTP) com segredo criptografado e códigos de recuperação de uso único.
- Login social só vincula contas com e-mail verificado pelo provedor (`lib/oauth-email.ts`).
- Limite de tentativas em login, cadastro, recuperação de senha, convites, envios e na API pública (ADR 008).
- Permissões centralizadas em `lib/permissions.ts`, conferidas no servidor por `requirePermission`.
- Cabeçalhos de segurança e CSP em `next.config.ts`; anexos servidos como download, exceto imagens e PDF.
- Dependências verificadas no CI (`npm audit`) e pelo Dependabot; código analisado pelo CodeQL.
