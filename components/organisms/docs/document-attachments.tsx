"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  File,
  FileArchive,
  FileImage,
  FileText,
  Paperclip,
  TextCursorInput,
  Trash2,
  Upload,
} from "lucide-react";
import { deleteAttachmentAction } from "@/server/actions/document.actions";
import { MAX_ATTACHMENTS_PER_DOCUMENT } from "@/server/schemas/document";
import { attachmentUrl, useAttachmentUpload } from "@/hooks/use-attachment-upload";
import { attachmentMarkdown } from "@/lib/markdown-edit";
import type { AttachmentDTO } from "@/server/db/types";
import { fileSize } from "@/lib/labels";
import { timeAgo } from "@/lib/history-format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function iconFor(type: string) {
  if (type.startsWith("image/")) return FileImage;
  if (type === "application/pdf" || type.startsWith("text/")) return FileText;
  if (/zip|compressed|tar|rar|7z/.test(type)) return FileArchive;
  return File;
}

/**
 * Arquivos anexados ao documento (PDF, imagens, planilhas…). Enviar pelo botão ou arrastando para
 * a seção; cada arquivo vai numa chamada, para um erro não derrubar os outros.
 */
export function DocumentAttachments({
  documentId,
  attachments,
  onInsert,
}: {
  documentId: string;
  attachments: AttachmentDTO[];
  /** Põe o Markdown do anexo no texto (imagem aparece; o resto vira link). */
  onInsert?: (markdown: string) => void;
}) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading } = useAttachmentUpload(documentId, attachments.length);
  const [dragging, setDragging] = useState(false);
  const [removing, setRemoving] = useState<AttachmentDTO | null>(null);
  const [pending, startTransition] = useTransition();
  const full = attachments.length >= MAX_ATTACHMENTS_PER_DOCUMENT;

  const send = (files: File[]) => upload(files);

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (!full && !uploading) void send([...e.dataTransfer.files]);
  }

  return (
    <section
      aria-labelledby={`${inputId}-title`}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-dashed p-4 transition-colors",
        dragging ? "border-primary bg-primary/5" : "border-border-strong"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Paperclip className="size-4 text-muted-foreground" aria-hidden="true" />
        <h2 id={`${inputId}-title`} className="text-sm font-semibold">
          Anexos{" "}
          <span className="font-medium text-muted-foreground">
            {attachments.length}/{MAX_ATTACHMENTS_PER_DOCUMENT}
          </span>
        </h2>
        <span className="flex-1" />
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          // fora da árvore de acessibilidade: quem abre o seletor é o botão "Enviar arquivo"
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = ""; // permite escolher o mesmo arquivo de novo
            void send(files);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={full || uploading > 0}
          onClick={() => inputRef.current?.click()}
        >
          {uploading > 0 ? <Spinner /> : <Upload aria-hidden="true" />}
          {uploading > 0 ? `Enviando ${uploading}…` : "Enviar arquivo"}
        </Button>
      </div>

      {attachments.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          Arraste arquivos para cá ou use o botão. PDF, imagens, planilhas, até 4 MB cada.
        </p>
      ) : (
        <ul className="flex flex-col divide-y" aria-live="polite">
          {attachments.map((a) => {
            const Icon = iconFor(a.contentType);
            return (
              <li key={a.id} className="group flex items-center gap-3 py-2">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <a
                    href={attachmentUrl(documentId, a.id)}
                    target="_blank"
                    rel="noopener"
                    className="block truncate text-sm font-medium underline-offset-4 hover:underline"
                  >
                    {a.name}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    {fileSize(a.size)}
                    {a.uploadedBy && ` · ${a.uploadedBy}`} · {timeAgo(a.createdAt)}
                  </p>
                </div>
                {onInsert && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() =>
                      onInsert(
                        attachmentMarkdown({
                          name: a.name,
                          url: attachmentUrl(documentId, a.id),
                          contentType: a.contentType,
                        })
                      )
                    }
                  >
                    <TextCursorInput aria-hidden="true" />
                    <span className="max-sm:sr-only">Inserir no texto</span>
                    <span className="sr-only">: {a.name}</span>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remover ${a.name}`}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100"
                  onClick={() => setRemoving(a)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {dragging && (
        <p className="text-center text-[13px] font-medium text-primary" aria-hidden="true">
          Solte para anexar
        </p>
      )}

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{removing?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O arquivo é apagado de vez: anexos não vão para a lixeira.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  if (!removing) return;
                  const result = await deleteAttachmentAction({ documentId, attachmentId: removing.id });
                  if (!result.success) return void toast.error(result.error);
                  toast.success("Anexo removido.");
                  router.refresh();
                })
              }
            >
              Remover arquivo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
