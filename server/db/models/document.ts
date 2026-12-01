import mongoose, { Document, Model, Schema, Types } from "mongoose";

/**
 *  Referente a qualquer tipo de documentação escrita
 *  Feito em Markdown .md
 */
export interface IDocument extends Document {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  authorId: Types.ObjectId;
  parentDocId?: Types.ObjectId | null;
  title: string;
  content: string;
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
  },
  { timestamps: true }
);

export const DocumentModel: Model<IDocument> =
  mongoose.models.Document || mongoose.model<IDocument>("Document", DocumentSchema);
