"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import { emptySchema, markNotificationsReadSchema } from "../schemas";
import { countUnread, getNotifications, markNotificationsRead } from "../services/notification.service";

/** Contador do sino; o cliente consulta ao abrir a aba e de tempos em tempos. */
export const getUnreadCountAction = createAction({
  name: "notification.unreadCount",
  schema: emptySchema,
  handler: async (_input, { userId }) => countUnread(userId),
});

/** As notificações mais recentes, para o painel do sino. */
export const getRecentNotificationsAction = createAction({
  name: "notification.recent",
  schema: emptySchema,
  handler: async (_input, { userId }) => getNotifications(userId, 20),
});

/** Marca como lidas as notificações dadas, ou todas se `ids` vier vazio. Só as da própria pessoa. */
export const markNotificationsReadAction = createAction({
  name: "notification.markRead",
  schema: markNotificationsReadSchema,
  handler: async ({ ids }, { userId }) => {
    const result = await markNotificationsRead(userId, ids);
    revalidatePath("/inbox");
    return result;
  },
});
