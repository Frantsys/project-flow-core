import "server-only";
import mongoose from "mongoose";

/** Roda `fn` numa transação do Mongo: ou tudo grava, ou nada (o banco não tem cascata, ADR 003). */
export async function inTransaction<T>(fn: (session: mongoose.ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
