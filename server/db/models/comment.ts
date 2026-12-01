import mongoose, { Model, Schema, Types } from "mongoose";

/**
 * Comentário de tarefa. Fica fora do documento da tarefa (que antes crescia sem limite) para
 * poder ser paginado, editado e citado em notificações.
 */
export interface IComment {
  _id: Types.ObjectId;
  taskId: Types.ObjectId;
  projectId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;
  /** Pessoas mencionadas com @Nome no texto. */
  mentions: Types.ObjectId[];
  editedAt: Date | null;
  createdAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    mentions: { type: [Schema.Types.ObjectId], default: [] },
    editedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

CommentSchema.index({ taskId: 1, createdAt: 1 });

export const Comment: Model<IComment> =
  mongoose.models.Comment || mongoose.model<IComment>("Comment", CommentSchema);
