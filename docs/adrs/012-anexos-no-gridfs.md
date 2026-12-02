# Anexos de documentos no GridFS do MongoDB

## Data

> 01/12/2026

## Status

> Aceita

## Contexto

A página de documentos dos workspaces só guardava texto em Markdown. O time precisa anexar outros
arquivos (PDF, imagens, planilhas) a um documento. O projeto não tinha serviço de armazenamento de
arquivos, e o banco principal é o MongoDB Atlas (ADR 002).

## Decisão

- Os arquivos ficam no **GridFS** do próprio MongoDB, no bucket `attachments`, com metadados
  `workspaceId`, `documentId`, `uploadedBy` e `contentType` (`server/lib/gridfs.ts`).
- O envio e a remoção são server actions (`uploadAttachmentAction`, `deleteAttachmentAction`), como
  toda mutação (ADR 006). O limite do corpo das actions sobe para 5 MB, e cada arquivo tem até 4 MB
  (a Vercel aceita até 4,5 MB por requisição). São no máximo 20 anexos por documento e 60 envios por
  hora por pessoa.
- O download passa por `GET /api/documents/[docId]/attachments/[attachmentId]`, só para membros do
  workspace. Imagens e PDF abrem no navegador; todo o resto baixa como `application/octet-stream`,
  com `nosniff`, para que HTML ou SVG enviado por alguém nunca rode na origem do app.
- Um arquivo também pode ser um **documento próprio** na árvore (`uploadFileDocumentAction`): o
  documento guarda `fileId` e `fileType`, e o arquivo é o anexo principal dele no mesmo bucket.
  Ele abre numa visualização (PDF num iframe, imagem na página, download para o resto) em vez do
  editor de texto, e só sai excluindo o documento. Para o iframe, só a rota de download aceita ser
  emoldurada, e só pela mesma origem (`frame-ancestors 'self'` no `next.config.ts`); `?download=1`
  força o download de PDF e imagem.
- Documento na lixeira mantém os anexos. A restauração reinsere o documento com o mesmo `_id`, e os
  anexos voltam junto. Excluir projeto ou workspace apaga os anexos depois da transação, porque o
  GridFS não entra nela.

## Consequências

- Positivas
  - Nenhum serviço, conta ou chave nova; os testes usam o mesmo Mongo em memória (ADR 007).
  - Permissão e cascata seguem as mesmas regras dos documentos.
- Negativas
  - Os arquivos ocupam o armazenamento do Atlas (o M0 tem 512 MB). Se isso pesar, trocar por um
    object storage (Vercel Blob, S3), mantendo a mesma interface do `attachment.service`.
  - Quando a lixeira expira (TTL de 30 dias), os anexos do documento ficam órfãos no GridFS até a
    limpeza diária (`/api/cron/cleanup`, Vercel Cron com `CRON_SECRET`) apagá-los.
