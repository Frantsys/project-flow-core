import "server-only";
import { Readable } from "node:stream";
import { Types } from "mongoose";
import type { z } from "zod";
import dbConnect from "@/lib/db";
import { DocumentModel, TrashItem, User, Workspace } from "../db/models";
import type { AttachmentDTO } from "../db/types";
import { fail } from "../lib/errors";
import { attachmentsBucket, type AttachmentMeta } from "../lib/gridfs";
import { enforceRateLimit } from "../lib/rate-limit";
import {
  MAX_ATTACHMENTS_PER_DOCUMENT,
  type attachmentRefSchema,
  type uploadAttachmentSchema,
} from "../schemas";
import { requirePermission } from "./permission.service";

interface FileLean {
  _id: Types.ObjectId;
  filename: string;
  length: number;
  uploadDate: Date;
  metadata: AttachmentMeta;
}

/** Documento existente e permissão de editar (qualquer membro do workspace). */
async function loadDocument(documentId: string, userId: string) {
  await dbConnect();
  const doc = await DocumentModel.findById(documentId).select("workspaceId fileId").lean<{
    _id: Types.ObjectId;
    workspaceId: Types.ObjectId;
    fileId?: Types.ObjectId | null;
  }>();
  if (!doc) fail("Documento não encontrado.");
  await requirePermission(doc.workspaceId.toString(), userId, "document.edit");
  return doc;
}

/** Anexos do documento, mais antigos primeiro. Quem chama já conferiu o acesso ao documento. */
export async function listAttachments(documentId: Types.ObjectId | string): Promise<AttachmentDTO[]> {
  const bucket = await attachmentsBucket();
  const files = (await bucket
    .find({ "metadata.documentId": new Types.ObjectId(documentId) })
    .sort({ uploadDate: 1 })
    .toArray()) as unknown as FileLean[];
  if (files.length === 0) return [];

  const people = await User.find({ _id: { $in: files.map((f) => f.metadata.uploadedBy) } })
    .select("username")
    .lean<{ _id: Types.ObjectId; username: string }[]>();
  const nameOf = new Map(people.map((p) => [p._id.toString(), p.username]));

  return files.map((f) => ({
    id: f._id.toString(),
    name: f.filename,
    contentType: f.metadata.contentType,
    size: f.length,
    uploadedBy: nameOf.get(f.metadata.uploadedBy.toString()) ?? null,
    createdAt: f.uploadDate.toISOString(),
  }));
}

/** Guarda o arquivo no GridFS ligado ao documento. */
export async function uploadAttachment(
  userId: string,
  { documentId, file }: z.output<typeof uploadAttachmentSchema>
) {
  const doc = await loadDocument(documentId, userId);
  await enforceUploadLimit(userId);

  const bucket = await attachmentsBucket();
  const count = await bucket.find({ "metadata.documentId": doc._id }).count();
  if (count >= MAX_ATTACHMENTS_PER_DOCUMENT) {
    fail(`Este documento já tem ${MAX_ATTACHMENTS_PER_DOCUMENT} anexos. Remova um antes.`);
  }
  return storeFile(doc, userId, file);
}

/** Envio pesa no banco: limite por pessoa, para um script não encher o Atlas. */
export const enforceUploadLimit = (userId: string) => enforceRateLimit(`upload:${userId}`, 60, 3_600_000);

/** O nome vem do navegador: sem caminho nem caracteres de controle. */
export const safeFileName = (name: string) => name.replace(/[\\/\u0000-\u001f]/g, "_").trim();

/** Grava o arquivo no GridFS ligado ao documento. Quem chama já conferiu permissão e limites. */
export async function storeFile(
  doc: { _id: Types.ObjectId; workspaceId: Types.ObjectId },
  userId: string,
  file: File
) {
  const bucket = await attachmentsBucket();
  const name = safeFileName(file.name);
  const metadata: AttachmentMeta = {
    workspaceId: doc.workspaceId,
    documentId: doc._id,
    uploadedBy: new Types.ObjectId(userId),
    contentType: file.type || "application/octet-stream",
  };
  const upload = bucket.openUploadStream(name, { metadata });
  await new Promise<void>((resolve, reject) => {
    Readable.fromWeb(file.stream() as import("node:stream/web").ReadableStream)
      .pipe(upload)
      .on("finish", () => resolve())
      .on("error", reject);
  });

  return { id: upload.id.toString(), name, contentType: metadata.contentType };
}

export async function deleteAttachment(
  userId: string,
  { documentId, attachmentId }: z.output<typeof attachmentRefSchema>
) {
  const doc = await loadDocument(documentId, userId);
  if (doc.fileId?.toString() === attachmentId) fail("Este é o arquivo do documento: exclua o documento.");
  const bucket = await attachmentsBucket();
  const id = new Types.ObjectId(attachmentId);
  const [file] = await bucket.find({ _id: id, "metadata.documentId": doc._id }).toArray();
  if (!file) fail("Anexo não encontrado.");
  await bucket.delete(id);
  return { id: attachmentId };
}

/**
 * Abre o anexo para download, se a pessoa for membro do workspace do documento.
 * Devolve null quando não existe ou não há acesso (a rota responde 404 nos dois casos).
 */
export async function openAttachment(userId: string, documentId: string, attachmentId: string) {
  if (![userId, documentId, attachmentId].every((id) => Types.ObjectId.isValid(id))) return null;
  await dbConnect();
  const bucket = await attachmentsBucket();
  const [file] = (await bucket
    .find({ _id: new Types.ObjectId(attachmentId), "metadata.documentId": new Types.ObjectId(documentId) })
    .toArray()) as unknown as FileLean[];
  if (!file) return null;

  const member = await Workspace.exists({ _id: file.metadata.workspaceId, "members.userId": userId });
  if (!member) return null;

  return {
    name: file.filename,
    contentType: file.metadata.contentType,
    size: file.length,
    stream: bucket.openDownloadStream(file._id),
  };
}

/**
 * Apaga anexos cujo documento não existe mais nem está na lixeira (o TTL da lixeira apaga o item,
 * não os arquivos). Os enviados na última hora ficam, para não correr com um envio em andamento.
 */
export async function purgeOrphanAttachments(now = new Date()) {
  await dbConnect();
  const bucket = await attachmentsBucket();
  const files = await bucket
    .find({ uploadDate: { $lt: new Date(now.getTime() - 3_600_000) } })
    .project({ _id: 1, "metadata.documentId": 1 })
    .toArray();
  if (files.length === 0) return 0;

  const docIds = [...new Set(files.map((f) => String(f.metadata.documentId)))].map(
    (id) => new Types.ObjectId(id)
  );
  const [alive, trashed] = await Promise.all([
    DocumentModel.find({ _id: { $in: docIds } }).distinct("_id"),
    TrashItem.distinct("items._id", { kind: "DOCUMENT", "items._id": { $in: docIds } }),
  ]);
  const keep = new Set([...alive, ...trashed].map(String));

  const orphans = files.filter((f) => !keep.has(String(f.metadata.documentId)));
  for (const f of orphans) await bucket.delete(f._id);
  return orphans.length;
}

/** Apaga os anexos de documentos que deixaram de existir (exclusão de projeto ou workspace). */
export async function deleteAttachmentsWhere(
  filter: { workspaceId: Types.ObjectId | string } | { documentIds: Types.ObjectId[] }
) {
  const bucket = await attachmentsBucket();
  const query =
    "workspaceId" in filter
      ? { "metadata.workspaceId": new Types.ObjectId(filter.workspaceId) }
      : { "metadata.documentId": { $in: filter.documentIds } };
  const files = await bucket.find(query).project({ _id: 1 }).toArray();
  for (const f of files) await bucket.delete(f._id);
  return files.length;
}
