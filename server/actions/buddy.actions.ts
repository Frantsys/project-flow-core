"use server";

import { askBuddy } from "../lib/ai";
import { createAction } from "../lib/action";
import { buddySchema } from "../schemas";
import { fail } from "../lib/errors";
import { enforceRateLimit } from "../lib/rate-limit";
import { buildBuddyContext } from "../services/buddy.service";

/** Por pessoa e por dia: uma conversa gasta muitas chamadas, então não divide o limite das tarefas. */
const BUDDY_DAILY_LIMIT = 100;

/** Assistente que acompanha a pessoa: responde sobre a tela em que ela está, sem alterar nada. */
export const askBuddyAction = createAction({
  name: "buddy.ask",
  schema: buddySchema,
  handler: async ({ pathname, messages }, { userId }) => {
    const context = await buildBuddyContext(pathname, userId);
    if (!context) fail("Abra um workspace para conversar com o assistente.");
    await enforceRateLimit(`ai-buddy:${userId}`, BUDDY_DAILY_LIMIT, 24 * 3_600_000);
    return { reply: await askBuddy(context, messages) };
  },
});
