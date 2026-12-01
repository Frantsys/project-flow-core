import mongoose, { Model, Schema, Types } from "mongoose";

/** Visão salva: um conjunto de filtros do projeto com nome, de uma pessoa ("Bugs urgentes"). */
export interface ISavedView {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  /** Query string normalizada (lib/saved-views.ts), ex.: "priority=URGENT&type=BUG". */
  query: string;
  createdAt: Date;
}

const SavedViewSchema = new Schema<ISavedView>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    query: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

SavedViewSchema.index({ userId: 1, projectId: 1, createdAt: 1 });
// excluir projeto ou workspace apaga as visões por projectId, sem userId
SavedViewSchema.index({ projectId: 1 });

export const SavedView: Model<ISavedView> =
  mongoose.models.SavedView || mongoose.model<ISavedView>("SavedView", SavedViewSchema);
