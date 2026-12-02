import mongoose, { Document, Model, Schema, Types } from "mongoose";

/**
 *  Documento do workspace: texto em Markdown ou, com `fileId`, um arquivo enviado (PDF, imagem,
 *  planilha…) guardado no GridFS como o anexo principal do documento.
 */
export interface IDocument extends Document {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  authorId: Types.ObjectId;
  parentDocId?: Types.ObjectId | null;
  title: string;
  content: string;
  /** Documento que é um arquivo: o id dele no GridFS e o tipo (para o ícone na árvore). */
  fileId?: Types.ObjectId | null;
  fileType?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parentDocId: { type: Schema.Types.ObjectId, ref: "Document", default: null, index: true },
    title: { type: String, required: true, trim: true, default: "Sem título" },
    content: { type: String, default: "" },
    fileId: { type: Schema.Types.ObjectId, default: null },
    fileType: { type: String, default: null },
  },
  { timestamps: true }
);

export const DocumentModel: Model<IDocument> =
  mongoose.models.Document || mongoose.model<IDocument>("Document", DocumentSchema);
