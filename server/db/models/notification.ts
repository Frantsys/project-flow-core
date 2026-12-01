import mongoose, { Model, Schema, Types } from "mongoose";

export type NotificationType = "ASSIGNED" | "MENTIONED" | "COMMENTED" | "INVITE_ACCEPTED";

/** Aviso para uma pessoa. Some sozinho depois de 90 dias (índice TTL). */
export interface INotification {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  actorId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  taskId: Types.ObjectId | null;
  /** Alvo como aparece na tela: "PF-12 Corrigir login" ou o nome do workspace. */
  title: string;
  href: string;
  readAt: Date | null;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["ASSIGNED", "MENTIONED", "COMMENTED", "INVITE_ACCEPTED"], required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: "Task", default: null, index: true },
    title: { type: String, required: true },
    href: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 });

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);
