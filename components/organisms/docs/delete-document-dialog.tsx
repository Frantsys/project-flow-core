"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteDocumentAction } from "@/server/actions/document.actions";
import { undoToast } from "@/lib/undo-toast";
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

/** Manda o documento (e os subdocumentos) para a lixeira, com Desfazer, e volta para o pai. */
export function DeleteDocumentDialog({
  documentId,
  title,
  workspaceSlug,
  parentId,
  childCount,
  open,
  onOpenChange,
}: {
  documentId: string;
  title: string;
  workspaceSlug: string;
  parentId: string | null;
  childCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {childCount > 0
              ? `Ele e os ${childCount} subdocumentos abaixo dele vão para a lixeira, onde podem ser restaurados por 30 dias.`
              : "Ele vai para a lixeira, onde pode ser restaurado por 30 dias."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteDocumentAction({ documentId });
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                undoToast("Documento enviado para a lixeira.", result.data.trashId, (id) => {
                  router.push(`/w/${workspaceSlug}/docs/${id}`);
                  router.refresh();
                });
                router.replace(
                  parentId ? `/w/${workspaceSlug}/docs/${parentId}` : `/w/${workspaceSlug}/docs`
                );
                router.refresh();
              })
            }
          >
            Excluir documento
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
