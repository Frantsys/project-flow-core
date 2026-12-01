import "server-only";
import mongoose from "mongoose";
import dbConnect from "@/lib/db";

/** Metadados gravados com cada anexo (coleção attachments.files). */
export interface AttachmentMeta {
  workspaceId: mongoose.Types.ObjectId;
  documentId: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  contentType: string;
}

/**
 * Bucket do GridFS para anexos de documentos. Os arquivos ficam no próprio MongoDB (ADR 002):
 * sem serviço de armazenamento extra nem chave de API.
 * shortcut: GridFS guarda tudo no Atlas (o M0 tem 512 MB); trocar por um object storage
 * (Vercel Blob, S3) se os anexos passarem a ocupar boa parte do banco.
 */
export async function attachmentsBucket() {
  await dbConnect();
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: "attachments" });
}
