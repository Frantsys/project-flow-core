import mongoose, { Model, Schema, Types } from "mongoose";

/** Token da API pública (/api/v1): dá leitura aos projetos e tarefas de um workspace. Só o hash é guardado. */
export interface IApiToken {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  tokenHash: string;
  /** Começo do token ("pf_ab12…"), para reconhecer na lista sem expor o resto. */
  prefix: string;
  createdBy: Types.ObjectId;
  lastUsedAt: Date | null;
  createdAt: Date;
}

const ApiTokenSchema = new Schema<IApiToken>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    tokenHash: { type: String, required: true, unique: true },
    prefix: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const ApiToken: Model<IApiToken> =
  mongoose.models.ApiToken || mongoose.model<IApiToken>("ApiToken", ApiTokenSchema);
