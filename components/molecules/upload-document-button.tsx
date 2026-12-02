"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { uploadFileDocumentAction } from "@/server/actions/document.actions";
import { MAX_ATTACHMENT_BYTES } from "@/server/schemas/document";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * Envia arquivos (PDF, imagens, planilhas…) como documentos próprios na árvore. Um arquivo abre
 * direto; vários ficam na árvore. Cada um vai numa chamada, para um erro não derrubar os outros.
 */
export function UploadDocumentButton({
  workspaceId,
  workspaceSlug,
  projectId = null,
  parentId = null,
  children,
  ...buttonProps
}: {
  workspaceId: string;
  workspaceSlug: string;
  projectId?: string | null;
  parentId?: string | null;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);

  async function send(files: File[]) {
    const accepted = files.filter((f) => {
      if (f.size <= MAX_ATTACHMENT_BYTES) return true;
      toast.error(`“${f.name}” passa de 4 MB.`);
      return false;
    });
    if (accepted.length === 0) return;

    setUploading(accepted.length);
    const done: string[] = [];
    for (const file of accepted) {
      const result = await uploadFileDocumentAction({ workspaceId, projectId, parentId, file });
      if (result.success) done.push(result.data.id);
      else toast.error(`“${file.name}”: ${result.error}`);
      setUploading((n) => n - 1);
    }
    if (done.length === 0) return;
    if (done.length === 1) router.push(`/w/${workspaceSlug}/docs/${done[0]}`);
    else toast.success(`${done.length} arquivos enviados.`);
    router.refresh();
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ""; // permite escolher o mesmo arquivo de novo
          void send(files);
        }}
      />
      <Button
        {...buttonProps}
        disabled={uploading > 0 || buttonProps.disabled}
        onClick={() => input.current?.click()}
      >
        {uploading > 0 && <Spinner />}
        {children}
      </Button>
    </>
  );
}
