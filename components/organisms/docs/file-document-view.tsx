"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { Download, Ellipsis, ExternalLink, Trash2 } from "lucide-react";
import { attachmentUrl } from "@/hooks/use-attachment-upload";
import { fileSize } from "@/lib/labels";
import { timeAgo } from "@/lib/history-format";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileTypeIcon } from "@/components/atoms/file-type-icon";
import { DeleteDocumentDialog } from "@/components/organisms/docs/delete-document-dialog";
import type { AttachmentDTO, DocumentDTO } from "@/server/db/types";

// os mesmos tipos que a rota de download serve na página (o resto sempre baixa)
const IMAGE = /^image\/(png|jpeg|gif|webp|avif)$/;
const PDF = "application/pdf";

/** Documento que é um arquivo enviado: pré-visualização de imagem e PDF, download para o resto. */
export function FileDocumentView({
  doc,
  file,
  workspace,
  ancestors,
  childCount,
}: {
  doc: DocumentDTO;
  file: AttachmentDTO;
  workspace: { id: string; slug: string };
  ancestors: { id: string; title: string }[];
  childCount: number;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const url = attachmentUrl(doc.id, file.id);
  const previewable = IMAGE.test(file.contentType) || file.contentType === PDF;

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-6 py-2.5 text-[13px] text-muted-foreground">
        <Breadcrumb>
          <BreadcrumbList>
            {ancestors.map((a) => (
              <Fragment key={a.id}>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={`/w/${workspace.slug}/docs/${a.id}`}>{a.title}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </Fragment>
            ))}
            <BreadcrumbItem>
              <BreadcrumbPage>{doc.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <span className="flex-1" />
        <span>
          {fileSize(file.size)}
          {file.uploadedBy && ` · enviado por ${file.uploadedBy}`} · {timeAgo(file.createdAt)}
        </span>
        {previewable && (
          <Button asChild size="sm" variant="ghost">
            <a href={url} target="_blank" rel="noopener">
              <ExternalLink aria-hidden="true" />
              Abrir
            </a>
          </Button>
        )}
        <Button asChild size="sm">
          <a href={`${url}?download=1`} download={file.name}>
            <Download aria-hidden="true" />
            Baixar
          </a>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
              <Ellipsis aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden="true" />
              Excluir documento
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <article className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-4 px-6 py-8">
        <h1 className="flex items-center gap-2 text-xl font-semibold break-all">
          <FileTypeIcon type={file.contentType} className="size-5 shrink-0 text-muted-foreground" />
          {doc.title}
        </h1>
        {file.contentType === PDF ? (
          <iframe
            src={url}
            title={`Pré-visualização de ${file.name}`}
            className="min-h-[75svh] w-full rounded-lg border"
          />
        ) : IMAGE.test(file.contentType) ? (
          // eslint-disable-next-line @next/next/no-img-element -- arquivo privado servido pela rota do app, sem otimizador
          <img src={url} alt={file.name} className="mx-auto h-auto max-w-full rounded-lg border" />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <FileTypeIcon type={file.contentType} className="size-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Este tipo de arquivo não tem pré-visualização. Baixe para abrir no seu computador.
            </p>
            <Button asChild variant="outline">
              <a href={`${url}?download=1`} download={file.name}>
                <Download aria-hidden="true" />
                Baixar {file.name}
              </a>
            </Button>
          </div>
        )}
      </article>

      <DeleteDocumentDialog
        documentId={doc.id}
        title={doc.title}
        workspaceSlug={workspace.slug}
        parentId={ancestors.at(-1)?.id ?? null}
        childCount={childCount}
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
      />
    </div>
  );
}
