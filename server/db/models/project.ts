import mongoose, { Document, Model, Schema, Types } from "mongoose";

/** Categoria define o comportamento: DONE conta como concluída (sprints, relatórios). */
export type StatusCategory = "TODO" | "IN_PROGRESS" | "DONE";

export interface IProjectStatus {
  _id: Types.ObjectId;
  name: string;
  category: StatusCategory;
  /** Nome de uma cor de lib/status-colors.ts; null = a cor do tipo. */
  color?: string | null;
  /** Limite de tarefas na coluna (WIP); null = sem limite. Só avisa, não impede mover. */
  wipLimit?: number | null;
}

export const DEFAULT_STATUSES: { name: string; category: StatusCategory }[] = [
  { name: "A Fazer", category: "TODO" },
  { name: "Em Andamento", category: "IN_PROGRESS" },
  { name: "Revisão", category: "IN_PROGRESS" },
  { name: "Concluído", category: "DONE" },
];

const ProjectStatusSchema = new Schema<IProjectStatus>({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  category: { type: String, enum: ["TODO", "IN_PROGRESS", "DONE"], required: true },
  color: { type: String, default: null },
  wipLimit: { type: Number, default: null, min: 1, max: 999 },
});

export interface IProject extends Document {
  workspaceId: Types.ObjectId;
  key: string;
  name: string;
  description?: string;
  /** Na ordem das colunas do quadro. */
  statuses: Types.DocumentArray<IProjectStatus>;
  taskSequence: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    key: { type: String, required: true, uppercase: true, trim: true, maxlength: 10 },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    statuses: { type: [ProjectStatusSchema], default: () => DEFAULT_STATUSES },
    // Contador incremental para gerar códigos únicos como WEB2-1, WEB2-2...
    taskSequence: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ProjectSchema.index({ workspaceId: 1, key: 1 }, { unique: true });

export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);
