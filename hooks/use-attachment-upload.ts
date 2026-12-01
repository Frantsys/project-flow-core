"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { uploadAttachmentAction } from "@/server/actions/document.actions";
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS_PER_DOCUMENT } from "@/server/schemas/document";

export interface UploadedAttachment {
  name: string;
  url: string;
  contentType: string;
}

export const attachmentUrl = (documentId: string, attachmentId: string) =>
  `/api/documents/${documentId}/attachments/${attachmentId}`;

/**
 * Envia arquivos como anexos do documento, um por chamada (um erro não derruba os outros).
 * Confere tamanho e limite antes de enviar, avisa por toast e devolve os que entraram.
 */
export function useAttachmentUpload(documentId: string, currentCount: number) {
  const router = useRouter();
  const [uploading, setUploading] = useState(0);

  async function upload(files: File[]): Promise<UploadedAttachment[]> {
    const room = MAX_ATTACHMENTS_PER_DOCUMENT - currentCount;
    if (files.length > room) toast.error(`Cabem só mais ${Math.max(0, room)} anexo(s) neste documento.`);
    const accepted = files.slice(0, Math.max(0, room)).filter((f) => {
      if (f.size <= MAX_ATTACHMENT_BYTES) return true;
      toast.error(`“${f.name}” passa de 4 MB.`);
      return false;
    });
    if (accepted.length === 0) return [];

    setUploading(accepted.length);
    const done: UploadedAttachment[] = [];
    for (const file of accepted) {
      const result = await uploadAttachmentAction({ documentId, file });
      if (result.success)
        done.push({
          name: result.data.name,
          url: attachmentUrl(documentId, result.data.id),
          contentType: file.type || "application/octet-stream",
        });
      else toast.error(`“${file.name}”: ${result.error}`);
      setUploading((n) => n - 1);
    }
    if (done.length > 0) {
      toast.success(done.length === 1 ? "Arquivo anexado." : `${done.length} arquivos anexados.`);
      router.refresh();
    }
    return done;
  }

  return { upload, uploading };
}
