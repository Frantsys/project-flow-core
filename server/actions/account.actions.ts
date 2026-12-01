"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import {
  updateProfile,
  updateNotificationPrefs,
  changePassword,
  deleteAccount,
  startTwoFactor,
  confirmTwoFactor,
  disableTwoFactor,
  signOutEverywhere,
} from "../services/account.service";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
  emptySchema,
  notificationPrefsSchema,
  twoFactorCodeSchema,
} from "../schemas";

export const updateProfileAction = createAction({
  name: "account.updateProfile",
  schema: updateProfileSchema,
  handler: async (input, { userId }) => {
    const result = await updateProfile(userId, input);
    revalidatePath("/", "layout");
    return result;
  },
});

export const updateNotificationPrefsAction = createAction({
  name: "account.notificationPrefs",
  schema: notificationPrefsSchema,
  handler: (input, { userId }) => updateNotificationPrefs(userId, input),
});

export const changePasswordAction = createAction({
  name: "account.changePassword",
  schema: changePasswordSchema,
  handler: (input, { userId }) => changePassword(userId, input),
});

export const deleteAccountAction = createAction({
  name: "account.delete",
  schema: deleteAccountSchema,
  handler: (input, { userId }) => deleteAccount(userId, input),
});

export const startTwoFactorAction = createAction({
  name: "account.twoFactor.start",
  schema: emptySchema,
  handler: (input, { userId }) => startTwoFactor(userId, input),
});

export const confirmTwoFactorAction = createAction({
  name: "account.twoFactor.confirm",
  schema: twoFactorCodeSchema,
  handler: (input, { userId }) => confirmTwoFactor(userId, input),
});

export const disableTwoFactorAction = createAction({
  name: "account.twoFactor.disable",
  schema: twoFactorCodeSchema,
  handler: (input, { userId }) => disableTwoFactor(userId, input),
});

export const signOutEverywhereAction = createAction({
  name: "account.signOutEverywhere",
  schema: emptySchema,
  handler: (input, { userId }) => signOutEverywhere(userId, input),
});
