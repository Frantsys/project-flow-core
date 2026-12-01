import mongoose, { Document, Model, Schema } from "mongoose";

export interface IUser extends Document {
  username: string;
  email: string;
  emailVerified?: Date | null;
  image?: string | null;
  passwordHash?: string | null;
  /** Recebe por e-mail as notificações de atribuição e menção. */
  notifyByEmail: boolean;
  /** Sobe para encerrar todas as sessões abertas (troca de senha, "sair de todos os dispositivos"). */
  sessionVersion: number;
  /** Verificação em duas etapas (só para login com e-mail e senha). */
  twoFactorEnabled: boolean;
  /** Segredo TOTP criptografado (server/lib/totp.ts); o pendente é o da configuração em andamento. */
  twoFactorSecret?: string | null;
  twoFactorPendingSecret?: string | null;
  /** Último passo de tempo aceito: impede reutilizar o mesmo código. */
  twoFactorLastStep: number;
  /** Hashes dos códigos de recuperação ainda não usados. */
  recoveryCodes: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Date, default: null },
    image: { type: String, default: null },

    passwordHash: { type: String, select: false },
    notifyByEmail: { type: Boolean, default: true },
    sessionVersion: { type: Number, default: 0 },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: null, select: false },
    twoFactorPendingSecret: { type: String, default: null, select: false },
    twoFactorLastStep: { type: Number, default: 0, select: false },
    recoveryCodes: { type: [String], default: [], select: false },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
