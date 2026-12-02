import "server-only";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import { DocumentModel, Workspace, Project } from "../db/models";
import { DocumentDTO, DocumentSummaryDTO } from "../db/types";
import type { z } from "zod";
import { fail } from "../lib/errors";
import { requirePermission } from "./permission.service";
import { recordHistory } from "./history.service";
import { trashDocuments } from "./trash.service";
import { enforceUploadLimit, listAttachments, safeFileName, storeFile } from "./attachment.service";
import { attachmentsBucket } from "../lib/gridfs";
import type {
  createDocumentSchema,
  updateDocumentSchema,
  documentIdSchema,
  uploadFileDocumentSchema,
} from "../schemas";

interface DocLean {
  _id: Types.ObjectId;
  title: string;
  content?: string;
  parentDocId?: Types.ObjectId | null;
  projectId?: Types.ObjectId | null;
  authorId?: { _id: Types.ObjectId; username: string; image?: string | null } | null;
  fileId?: Types.ObjectId | null;
  fileType?: string | null;
  updatedAt: Date;
}

const summary = (d: DocLean): DocumentSummaryDTO => ({
  id: d._id.toString(),
  title: d.title,
  parentId: d.parentDocId?.toString() ?? null,
  projectId: d.projectId?.toString() ?? null,
  fileType: d.fileType ?? null,
  updatedAt: new Date(d.updatedAt).toISOString(),
});

async function workspaceIdFor(slug: string, userId: string) {
  if (!Types.ObjectId.isValid(userId)) return null;
  await dbConnect();
  const ws = await Workspace.findOne({ slug: slug.trim().toLowerCase(), "members.userId": userId })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();
  return ws?._id ?? null;
}

/** Todos os documentos do workspace (sem conteúdo), para montar a árvore. */
export async function getWorkspaceDocuments(
  slug: string,
  userId: string
): Promise<DocumentSummaryDTO[] | null> {
  const workspaceId = await workspaceIdFor(slug, userId);
  if (!workspaceId) return null;

  const docs = await DocumentModel.find({ workspaceId })
    .select("title parentDocId projectId fileType updatedAt")
    .sort({ title: 1 })
    .lean<DocLean[]>();
  return docs.map(summary);
}

export async function getDocument(
  slug: string,
  documentId: string,
  userId: string
): Promise<DocumentDTO | null> {
  if (!Types.ObjectId.isValid(documentId)) return null;
  const workspaceId = await workspaceIdFor(slug, userId);
  if (!workspaceId) return null;

  const doc = await DocumentModel.findOne({ _id: documentId, workspaceId })
    .populate("authorId", "username image")
    .lean<DocLean>();
  if (!doc) return null;

  const files = await listAttachments(doc._id);
  const fileId = doc.fileId?.toString();
  return {
    ...summary(doc),
    content: doc.content ?? "",
    file: files.find((f) => f.id === fileId) ?? null,
    attachments: files.filter((f) => f.id !== fileId),
    author: doc.authorId
      ? { id: doc.authorId._id.toString(), name: doc.authorId.username, image: doc.authorId.image ?? null }
      : null,
  };
}

interface DocLean {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  title: string;
}

/** Documento existente + papel do usuário. Qualquer membro pode criar, editar e excluir documentos. */
async function loadDocument(documentId: string, userId: string) {
  await dbConnect();
  const doc = await DocumentModel.findById(documentId).select("workspaceId projectId title").lean<DocLean>();
  if (!doc) fail("Documento não encontrado.");
  const role = await requirePermission(doc.workspaceId.toString(), userId, "document.edit");
  return { doc, role };
}

/** Onde o documento novo entra: subdocumento herda o projeto do pai; o projeto precisa ser do workspace. */
async function placement(workspaceId: string, parentId?: string | null, requestedProjectId?: string | null) {
  await dbConnect();
  let projectId = requestedProjectId ?? null;
  if (parentId) {
    const parent = await DocumentModel.findOne({ _id: parentId, workspaceId })
      .select("projectId")
      .lean<DocLean>();
    if (!parent) fail("Documento pai não encontrado.");
    projectId = parent.projectId?.toString() ?? null; // subdocumento fica no mesmo projeto do pai
  }
  if (projectId && !(await Project.exists({ _id: projectId, workspaceId }))) {
    fail("Projeto não encontrado neste workspace.");
  }
  return { projectId, parentDocId: parentId ?? null };
}

export async function createDocument(userId: string, input: z.output<typeof createDocumentSchema>) {
  const { workspaceId, parentId, title, projectId: requestedProjectId } = input;
  const role = await requirePermission(workspaceId, userId, "document.edit");
  const { projectId, parentDocId } = await placement(workspaceId, parentId, requestedProjectId);

  const doc = await DocumentModel.create({
    workspaceId,
    projectId,
    parentDocId,
    authorId: userId,
    title: title || "Sem título",
    content: "",
  });

  await recordCreate(doc, userId, role);
  return { id: doc._id.toString() };
}

/**
 * Arquivo (PDF, imagem, planilha…) como documento próprio: entra na árvore com o nome do arquivo e
 * abre numa visualização em vez do editor de texto. O arquivo fica no GridFS como o anexo principal.
 */
export async function createFileDocument(userId: string, input: z.output<typeof uploadFileDocumentSchema>) {
  const { workspaceId, parentId, projectId: requestedProjectId, file } = input;
  const role = await requirePermission(workspaceId, userId, "document.edit");
  await enforceUploadLimit(userId);
  const { projectId, parentDocId } = await placement(workspaceId, parentId, requestedProjectId);

  const doc = await DocumentModel.create({
    workspaceId,
    projectId,
    parentDocId,
    authorId: userId,
    title: safeFileName(file.name).slice(0, 150),
    content: "",
  });
  try {
    const stored = await storeFile(doc, userId, file);
    await DocumentModel.updateOne(
      { _id: doc._id },
      { $set: { fileId: new Types.ObjectId(stored.id), fileType: stored.contentType } },
      { timestamps: false }
    );
  } catch (error) {
    // sem o arquivo o documento não tem o que mostrar: desfaz em vez de deixar um documento vazio
    await DocumentModel.deleteOne({ _id: doc._id });
    const bucket = await attachmentsBucket();
    for (const f of await bucket.find({ "metadata.documentId": doc._id }).toArray())
      await bucket.delete(f._id);
    throw error;
  }

  await recordCreate(doc, userId, role);
  return { id: doc._id.toString(), title: doc.title };
}

async function recordCreate(
  doc: { _id: Types.ObjectId; workspaceId: Types.ObjectId; projectId?: Types.ObjectId | null; title: string },
  userId: string,
  role: Awaited<ReturnType<typeof requirePermission>>
) {
  await recordHistory({
    workspaceId: doc.workspaceId,
    projectId: doc.projectId ?? null,
    userId,
    actorRole: role,
    action: "CREATE",
    targetType: "DOCUMENT",
    targetId: doc._id,
    details: { targetTitle: doc.title },
  });
}

export async function updateDocument(userId: string, input: z.output<typeof updateDocumentSchema>) {
  const { documentId, title, content, baseUpdatedAt } = input;
  const { doc, role } = await loadDocument(documentId, userId);

  // só grava se ninguém salvou depois que a pessoa abriu: o último a salvar não apaga o outro
  const updated = await DocumentModel.findOneAndUpdate(
    { _id: documentId, updatedAt: new Date(baseUpdatedAt) },
    { $set: { title, content } },
    { returnDocument: "after", runValidators: true }
  )
    .select("updatedAt")
    .lean<{ updatedAt: Date }>();

  if (!updated) {
    const current = await DocumentModel.findById(documentId).select("title content updatedAt").lean();
    if (!current) fail("Documento não encontrado.");
    return {
      saved: false as const,
      current: {
        title: current.title,
        content: current.content,
        updatedAt: current.updatedAt.toISOString(),
      },
    };
  }

  await recordHistory({
    workspaceId: doc.workspaceId,
    projectId: doc.projectId ?? null,
    userId,
    actorRole: role,
    action: "MODIFY",
    targetType: "DOCUMENT",
    targetId: doc._id,
    details:
      doc.title === title
        ? { targetTitle: title }
        : { targetTitle: title, field: "title", oldValue: doc.title, newValue: title },
  });

  return { saved: true as const, updatedAt: updated.updatedAt.toISOString() };
}

/** Manda o documento e todos os subdocumentos abaixo dele para a lixeira (restauráveis por 30 dias). */
export async function deleteDocument(userId: string, input: z.output<typeof documentIdSchema>) {
  const { documentId } = input;
  const { doc, role } = await loadDocument(documentId, userId);

  // coleta a subárvore nível a nível (a árvore de documentos é rasa na prática)
  const ids: Types.ObjectId[] = [doc._id];
  let frontier: Types.ObjectId[] = [doc._id];
  while (frontier.length > 0) {
    const children = await DocumentModel.find({ parentDocId: { $in: frontier } })
      .select("_id")
      .lean<{ _id: Types.ObjectId }[]>();
    frontier = children.map((c) => c._id);
    ids.push(...frontier);
  }

  const { id: trashId, deleted } = await trashDocuments(ids, doc, userId);

  await recordHistory({
    workspaceId: doc.workspaceId,
    projectId: doc.projectId ?? null,
    userId,
    actorRole: role,
    action: "DELETE",
    targetType: "DOCUMENT",
    targetId: doc._id,
    details: { targetTitle: doc.title },
  });

  return { deleted, trashId };
}
