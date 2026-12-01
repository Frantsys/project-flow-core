import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { TASK_PRIORITIES, TASK_TYPES, type TaskPriority, type TaskType } from "../types";

/**
 *  Task Aggregate
 *  Agregado de tarefas, subtarefas(passos) e comentários
 *  A partir dessa região, pode haver influência de IA
 */

/**
 *  Interfaces SubTasks e Comment são entidades children do agregado Task
 *  Por essa razão não extendem de Document
 */

export interface ISubtask {
  _id: Types.ObjectId;
  title: string;
  isCompleted: boolean;
  generatedByAi: boolean;
  order: number;
}

export interface ITask extends Document {
  projectId: Types.ObjectId;
  sprintId?: Types.ObjectId | null;
  reporterId: Types.ObjectId;
  assigneeId?: Types.ObjectId | null;
  code: string;
  title: string;
  description?: string;
  type: TaskType;
  /** _id de um item de Project.statuses: renomear o status não mexe nas tarefas. */
  statusId: Types.ObjectId;
  /** Posição na coluna (índice fracionário, comparado como texto): ver server/lib/rank.ts. */
  rank: string;
  priority: TaskPriority;
  storyPoints?: number | null;
  tags: string[];
  aiSummary?: string | null;
  dueDate?: Date | null;
  subtasks: ISubtask[];
  createdAt: Date;
  updatedAt: Date;
}

const SubtaskSchema = new Schema<ISubtask>({
  title: { type: String, required: true, trim: true },
  isCompleted: { type: Boolean, default: false },
  generatedByAi: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
});

const TaskSchema = new Schema<ITask>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    sprintId: { type: Schema.Types.ObjectId, ref: "Sprint", default: null, index: true },
    reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    assigneeId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: TASK_TYPES,
      default: "TASK",
    },
    statusId: { type: Schema.Types.ObjectId, required: true },
    rank: { type: String, default: "" },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: "MEDIUM",
    },
    storyPoints: { type: Number, default: null },
    tags: { type: [String], default: [] },
    aiSummary: { type: String, default: null },
    dueDate: { type: Date, default: null },
    subtasks: { type: [SubtaskSchema], default: [] },
  },
  { timestamps: true }
);

TaskSchema.index({ projectId: 1, code: 1 }, { unique: true });
TaskSchema.index({ projectId: 1, statusId: 1, rank: 1 });

export const Task: Model<ITask> = mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);
