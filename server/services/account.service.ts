import "server-only";
import mongoose, { Types } from "mongoose";
import dbConnect from "@/lib/db";
import { User, Workspace, AuthToken, SavedView, Task } from "../db/models";
import type { z } from "zod";
import bcrypt from "bcryptjs";
import { fail } from "../lib/errors";
import { enforceRateLimit } from "../lib/rate-limit";
import QRCode from "qrcode";
import {
  decryptSecret,
  encryptSecret,
  generateRecoveryCodes,
  generateSecret,
  hashRecoveryCode,
  otpauthUrl,
  verifyTotp,
} from "../lib/totp";
import { checkSecondFactor } from "../lib/two-factor";
import type {
  updateProfileSchema,
  notificationPrefsSchema,
  changePasswordSchema,
  deleteAccountSchema,
  emptySchema,
  twoFactorCodeSchema,
} from "../schemas";
import { inTransaction } from "../lib/transaction";

export interface AccountDTO {
  name: string;
  email: string;
  emailVerified: boolean;
  hasPassword: boolean;
  notifyByEmail: boolean;
  twoFactorEnabled: boolean;
  /** Códigos de recuperação que ainda podem ser usados. */
  recoveryCodesLeft: number;
  /** Provedores OAuth ligados à conta: "google", "github". */
  providers: string[];
  /** Workspaces de que a pessoa é dona: impedem a exclusão da conta. */
  ownedWorkspaces: { name: string; slug: string }[];
}

/** Coleção criada pelo adapter do NextAuth, no mesmo banco dos models. */
export const accountsCollection = () => mongoose.connection.collection("accounts");

export async function getAccount(userId: string): Promise<AccountDTO | null> {
  if (!Types.ObjectId.isValid(userId)) return null;
  await dbConnect();

  const [user, links, owned] = await Promise.all([
    User.findById(userId)
      .select("username email emailVerified notifyByEmail twoFactorEnabled +recoveryCodes +passwordHash")
      .lean(),
    accountsCollection()
      .find({ userId: new Types.ObjectId(userId) }, { projection: { provider: 1 } })
      .toArray(),
    Workspace.find({ ownerId: userId }).select("name slug").sort({ name: 1 }).lean(),
  ]);
  if (!user) return null;

  return {
    name: user.username,
    email: user.email,
    emailVerified: !!user.emailVerified,
    hasPassword: !!user.passwordHash,
    notifyByEmail: user.notifyByEmail !== false,
    twoFactorEnabled: !!user.twoFactorEnabled,
    recoveryCodesLeft: user.recoveryCodes?.length ?? 0,
    providers: [...new Set(links.map((l) => String(l.provider)))].sort(),
    ownedWorkspaces: owned.map((w) => ({ name: w.name, slug: w.slug })),
  };
}

export async function updateProfile(userId: string, input: z.output<typeof updateProfileSchema>) {
  const { username } = input;
  await dbConnect();
  await User.updateOne({ _id: userId }, { $set: { username } });
  return { username };
}

export async function updateNotificationPrefs(
  userId: string,
  input: z.output<typeof notificationPrefsSchema>
) {
  const { notifyByEmail } = input;
  await dbConnect();
  await User.updateOne({ _id: userId }, { $set: { notifyByEmail } });
  return { notifyByEmail };
}

export async function changePassword(userId: string, input: z.output<typeof changePasswordSchema>) {
  const { currentPassword, password } = input;
  // a senha atual é conferida aqui: sem limite, a action viraria um atalho para força bruta
  await enforceRateLimit(`change-password:${userId}`, 5, 15 * 60_000);
  await dbConnect();

  const user = await User.findById(userId).select("+passwordHash");
  if (!user) fail("Conta não encontrada.");
  if (!user.passwordHash) {
    fail("Sua conta entra pelo Google ou GitHub. Para criar uma senha, use “Esqueci a senha” no login.");
  }
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    fail("Senha atual incorreta.", { currentPassword: ["Senha atual incorreta."] });
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  // senha nova encerra todas as sessões, inclusive em aparelhos que alguém possa ter acessado
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();
  return { changed: true };
}

/**
 * Exclui a conta e os vínculos dela. Quem é dono de algum workspace precisa excluí-lo antes,
 * para nenhum time ficar sem dono. Comentários e histórico continuam, sem o autor.
 */
export async function deleteAccount(userId: string, input: z.output<typeof deleteAccountSchema>) {
  const { email } = input;
  await dbConnect();
  const user = await User.findById(userId).select("email").lean();
  if (!user) fail("Conta não encontrada.");
  if (user.email !== email) fail("O e-mail não confere.", { email: ["Digite o e-mail da sua conta."] });

  const owned = await Workspace.countDocuments({ ownerId: userId });
  if (owned > 0) fail("Exclua os workspaces de que você é dono antes de excluir a conta.");

  const id = new Types.ObjectId(userId);
  await inTransaction(async (session) => {
    await Workspace.updateMany({ "members.userId": id }, { $pull: { members: { userId: id } } }, { session });
    await Task.updateMany({ assigneeId: id }, { $set: { assigneeId: null } }, { session });
    await AuthToken.deleteMany({ userId: id }, { session });
    await SavedView.deleteMany({ userId: id }, { session });
    await accountsCollection().deleteMany({ userId: id }, { session });
    await User.deleteOne({ _id: id }, { session });
  });
  return { deleted: true };
}

/** Passo 1: gera o segredo (ainda pendente) e o QR code para o aplicativo autenticador. */
export async function startTwoFactor(userId: string, _input: z.output<typeof emptySchema>) {
  await enforceRateLimit(`2fa-setup:${userId}`, 10, 3_600_000);
  await dbConnect();
  const user = await User.findById(userId).select("email twoFactorEnabled").lean();
  if (!user) fail("Conta não encontrada.");
  if (user.twoFactorEnabled) fail("A verificação em duas etapas já está ligada.");

  const secret = generateSecret();
  await User.updateOne({ _id: userId }, { $set: { twoFactorPendingSecret: encryptSecret(secret) } });
  const qr = await QRCode.toDataURL(otpauthUrl(secret, user.email), { margin: 1, width: 220 });
  return { qr, secret };
}

/** Passo 2: confere o primeiro código, liga a proteção e devolve os códigos de recuperação (uma vez). */
export async function confirmTwoFactor(userId: string, input: z.output<typeof twoFactorCodeSchema>) {
  const { code } = input;
  await enforceRateLimit(`2fa-confirm:${userId}`, 10, 15 * 60_000);
  await dbConnect();
  const user = await User.findById(userId).select("+twoFactorPendingSecret twoFactorEnabled").lean();
  if (!user?.twoFactorPendingSecret) fail("Comece a configuração de novo.");
  const step = verifyTotp(decryptSecret(user.twoFactorPendingSecret), code);
  if (step === null)
    fail("Código incorreto. Confira o horário do celular e tente de novo.", {
      code: ["Código incorreto."],
    });

  const recoveryCodes = generateRecoveryCodes();
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        twoFactorEnabled: true,
        twoFactorSecret: user.twoFactorPendingSecret,
        twoFactorPendingSecret: null,
        twoFactorLastStep: step,
        recoveryCodes: recoveryCodes.map(hashRecoveryCode),
      },
      // ligar a proteção só adianta se derrubar as sessões que já estavam abertas sem ela
      $inc: { sessionVersion: 1 },
    }
  );
  return { recoveryCodes };
}

/** Desliga a proteção; exige um código válido (do aplicativo ou de recuperação). */
export async function disableTwoFactor(userId: string, input: z.output<typeof twoFactorCodeSchema>) {
  const { code } = input;
  await enforceRateLimit(`2fa-disable:${userId}`, 10, 15 * 60_000);
  await dbConnect();
  if (!(await checkSecondFactor(userId, code))) fail("Código incorreto.", { code: ["Código incorreto."] });
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorPendingSecret: null,
        twoFactorLastStep: 0,
        recoveryCodes: [],
      },
    }
  );
  return { disabled: true };
}

/** Encerra todas as sessões da conta, em todos os aparelhos (inclusive esta). */
export async function signOutEverywhere(userId: string, _input: z.output<typeof emptySchema>) {
  await dbConnect();
  await User.updateOne({ _id: userId }, { $inc: { sessionVersion: 1 } });
  return { done: true };
}
