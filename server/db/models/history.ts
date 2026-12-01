import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { type WorkspaceRole } from "./workspace";

/**
 *  Entidade referente ao sistema de auditoria e histórico de alterações no contexto de cada Workspace
 */
export type HistoryAction = "CREATE" | "MODIFY" | "DELETE";
export type HistoryTargetType = "PROJECT" | "SPRINT" | "TASK" | "SUBTASK" | "COMMENT" | "DOCUMENT";

export interface IChangeHistory extends Document {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  userId: Types.ObjectId;
  actorRole: WorkspaceRole;
  action: HistoryAction;
  targetType: HistoryTargetType;
  targetId: Types.ObjectId;
  parentId?: Types.ObjectId | null;
  details: Record<string, unknown>;
  createdAt: Date;
}

const ChangeHistorySchema = new Schema<IChangeHistory>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actorRole: {
      type: String,
      enum: ["OWNER", "ADMIN", "MEMBER"],
      required: true,
    },
    action: {
      type: String,
      enum: ["CREATE", "MODIFY", "DELETE"],
      required: true,
    },
    targetType: {
      type: String,
      enum: ["PROJECT", "SPRINT", "TASK", "SUBTASK", "COMMENT", "DOCUMENT"],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    parentId: { type: Schema.Types.ObjectId, default: null },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Índices para alimentar o feed do workspace, feed do projeto e timeline da tarefa
ChangeHistorySchema.index({ workspaceId: 1, createdAt: -1 });
ChangeHistorySchema.index({ projectId: 1, createdAt: -1 });
ChangeHistorySchema.index({ targetId: 1, createdAt: -1 });
ChangeHistorySchema.index({ parentId: 1, createdAt: -1 });

export const ChangeHistory: Model<IChangeHistory> =
  mongoose.models.ChangeHistory || mongoose.model<IChangeHistory>("ChangeHistory", ChangeHistorySchema);
