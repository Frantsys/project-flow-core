"use client";

import dynamic from "next/dynamic";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Ellipsis, FilePlus, Trash2 } from "lucide-react";
import { deleteDocumentAction, updateDocumentAction } from "@/server/actions/document.actions";
import { undoToast } from "@/lib/undo-toast";
import { timeAgo } from "@/lib/history-format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";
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
import { NewDocumentButton } from "@/components/molecules/new-document-button";
import { DocumentAttachments } from "@/components/organisms/docs/document-attachments";
import { MarkdownEditor, type MarkdownEditorHandle } from "@/components/organisms/docs/markdown-editor";
import { textStats } from "@/lib/markdown-edit";
import { cn } from "@/lib/utils";
import type { DocumentDTO } from "@/server/db/types";

// react-markdown + remark-gfm só baixam quando há texto para mostrar
const Markdown = dynamic(() => import("@/components/atoms/markdown").then((m) => m.Markdown));

type Mode = "write" | "split" | "preview";

interface DocumentEditorProps {
  doc: DocumentDTO;
  workspace: { id: string; slug: string };
  ancestors: { id: string; title: string }[];
  childCount: number;
}

/**
 * Editor de documento em texto (Markdown). Escrever, dividido (texto e visualização lado a lado)
 * ou só visualizar. Salva com o botão ou Ctrl+S, e avisa antes de sair com alterações não salvas.
 */
export function DocumentEditor({ doc, workspace, ancestors, childCount }: DocumentEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(doc.title);
  const [content, setContent] = useState(doc.content);
  const [savedAt, setSavedAt] = useState(doc.updatedAt);
  const [saved, setSaved] = useState({ title: doc.title, content: doc.content });
  const [error, setError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  // documento com texto abre para leitura; vazio abre para escrever
  const [mode, setMode] = useState<Mode>(doc.content.trim() ? "preview" : "write");
  const editor = useRef<MarkdownEditorHandle>(null);
  const stats = textStats(content);
  // versão que outra pessoa salvou enquanto esta estava aberta
  const [conflict, setConflict] = useState<{ title: string; content: string; updatedAt: string } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  const dirty = title !== saved.title || content !== saved.content;

  function save(baseUpdatedAt = savedAt) {
    if (!dirty || pending) return;
    startTransition(async () => {
      const result = await updateDocumentAction({
        documentId: doc.id,
        title: title.trim() || "Sem título",
        content,
        baseUpdatedAt,
      });
      if (!result.success) {
        setError(result.fieldErrors?.title?.[0] ?? result.error);
        return;
      }
      if (!result.data.saved) {
        setConflict(result.data.current);
        return;
      }
      setError(undefined);
      setSaved({ title: title.trim() || "Sem título", content });
      setSavedAt(result.data.updatedAt);
      router.refresh(); // atualiza o título na árvore
    });
  }

  // Ctrl+S / Cmd+S salva; e o navegador avisa se a pessoa fechar com alterações pendentes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  });

  return (
    <div className="@container flex min-w-0 flex-1 flex-col">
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
              <BreadcrumbPage>{saved.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <span className="flex-1" />
        <span role="status" className="inline-flex items-center gap-1">
          {pending ? (
            <>
              <Spinner /> Salvando…
            </>
          ) : dirty ? (
            "Alterações não salvas"
          ) : (
            <>
              <Check aria-hidden="true" className="size-4 text-success-fg" />
              <span className="text-success-fg">Salvo</span> ·{" "}
              {doc.author ? `criado por ${doc.author.name} · ` : ""}editado {timeAgo(savedAt)}
            </>
          )}
        </span>
        <Button size="sm" onClick={() => save()} disabled={!dirty || pending}>
          Salvar
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
              <Ellipsis aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <NewDocumentButton
                workspaceId={workspace.id}
                workspaceSlug={workspace.slug}
                parentId={doc.id}
                variant="ghost"
                className="h-8 w-full justify-start px-1.5 font-normal"
              >
                <FilePlus aria-hidden="true" />
                Novo subdocumento
              </NewDocumentButton>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden="true" />
              Excluir documento
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <article
        className={cn(
          "mx-auto flex w-full flex-1 flex-col gap-4 px-6 py-10 transition-[max-width] duration-300 motion-reduce:transition-none",
          mode === "split" ? "max-w-[1280px]" : "max-w-[760px]"
        )}
      >
        <label htmlFor="doc-title" className="sr-only">
          Título
        </label>
        <Input
          id="doc-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          aria-invalid={!!error}
          className="h-auto border-transparent px-1 text-[34px] font-bold tracking-tight shadow-none hover:border-input md:text-[34px]"
        />
        {error && (
          <p role="alert" className="text-[13px] text-destructive-text">
            {error}
          </p>
        )}
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)} className="flex-1 gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <TabsList>
              <TabsTrigger value="write">Escrever</TabsTrigger>
              {/* lado a lado só quando a área do documento é larga (container query, não a tela) */}
              <TabsTrigger value="split" className="@max-4xl:hidden">
                Dividido
              </TabsTrigger>
              <TabsTrigger value="preview">Visualizar</TabsTrigger>
            </TabsList>
            <span className="text-xs text-muted-foreground tabular-nums">
              {stats.words} {stats.words === 1 ? "palavra" : "palavras"} · {stats.minutes} min de leitura
            </span>
          </div>
          <TabsContent value="write" className="flex flex-col">
            <MarkdownEditor
              ref={editor}
              value={content}
              onChange={setContent}
              documentId={doc.id}
              attachmentCount={doc.attachments.length}
              className="flex-1"
            />
          </TabsContent>
          <TabsContent value="split" className="grid gap-6 @4xl:grid-cols-2">
            <MarkdownEditor
              ref={editor}
              value={content}
              onChange={setContent}
              documentId={doc.id}
              attachmentCount={doc.attachments.length}
              className="min-w-0"
            />
            <div className="min-h-[60svh] min-w-0 border-l pl-6" aria-label="Visualização">
              {content.trim() ? (
                <Markdown>{content}</Markdown>
              ) : (
                <p className="text-sm text-muted-foreground">Nada escrito ainda.</p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="preview" className="min-h-[60svh] px-1">
            {content.trim() ? (
              <Markdown>{content}</Markdown>
            ) : (
              <p className="text-sm text-muted-foreground">Nada escrito ainda.</p>
            )}
          </TabsContent>
        </Tabs>
        <DocumentAttachments
          documentId={doc.id}
          attachments={doc.attachments}
          onInsert={(md) => {
            // no modo leitura não há texto para receber: abre a escrita e insere quando montar
            if (mode === "preview") {
              setMode("write");
              requestAnimationFrame(() => editor.current?.insert(md));
            } else editor.current?.insert(md);
          }}
        />
      </article>

      <AlertDialog open={!!conflict} onOpenChange={(open) => !open && setConflict(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alguém editou este documento</AlertDialogTitle>
            <AlertDialogDescription>
              Outra pessoa salvou uma versão {conflict ? timeAgo(conflict.updatedAt) : ""}, depois que você
              abriu o documento. Escolha qual versão fica.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={async () => {
                if (!conflict) return;
                // a sua versão não se perde: vai para a área de transferência
                await navigator.clipboard?.writeText(content).catch(() => {});
                setTitle(conflict.title);
                setContent(conflict.content);
                setSaved({ title: conflict.title, content: conflict.content });
                setSavedAt(conflict.updatedAt);
                setConflict(null);
                toast.info("Carregamos a versão mais recente. O seu texto foi copiado.");
              }}
            >
              Usar a versão mais recente
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const base = conflict?.updatedAt;
                setConflict(null);
                if (base) save(base);
              }}
            >
              Manter a minha
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{saved.title}”?</AlertDialogTitle>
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
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteDocumentAction({ documentId: doc.id });
                  if (!result.success) {
                    toast.error(result.error);
                    return;
                  }
                  undoToast("Documento enviado para a lixeira.", result.data.trashId, (id) => {
                    router.push(`/w/${workspace.slug}/docs/${id}`);
                    router.refresh();
                  });
                  const parent = ancestors.at(-1);
                  router.replace(
                    parent ? `/w/${workspace.slug}/docs/${parent.id}` : `/w/${workspace.slug}/docs`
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
    </div>
  );
}
