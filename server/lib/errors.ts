/**
 * Erro esperado de regra de negócio ("Sprint não encontrada", "Sem permissão").
 * Lançado de qualquer camada (service, lib) e devolvido ao cliente pela action como { success: false }.
 * Fica separado de action.ts para que services e lib não dependam da sessão (evita o ciclo
 * action → lib/auth → rate-limit → action).
 */
export class ActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ActionError";
  }
}

/** Atalho para interromper o fluxo com uma mensagem para a pessoa. */
export function fail(message: string, fieldErrors?: Record<string, string[]>): never {
  throw new ActionError(message, fieldErrors);
}

/** Violação de índice único do Mongo (E11000). */
export const isDuplicateKey = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
