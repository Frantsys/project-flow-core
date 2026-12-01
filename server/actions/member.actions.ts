"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import {
  inviteMember,
  revokeInvitation,
  acceptInvitation,
  transferOwnership,
  updateMemberRole,
  removeMember,
} from "../services/member.service";
import {
  acceptInvitationSchema,
  invitationRefSchema,
  inviteMemberSchema,
  memberRefSchema,
  updateMemberRoleSchema,
} from "../schemas";

function revalidateWorkspace() {
  revalidatePath("/w/[workspaceSlug]", "layout");
  revalidatePath("/workspaces");
}

export const inviteMemberAction = createAction({
  name: "member.invite",
  schema: inviteMemberSchema,
  handler: async (input, { userId }) => {
    const result = await inviteMember(userId, input);
    revalidateWorkspace();
    return result;
  },
});

export const revokeInvitationAction = createAction({
  name: "member.revokeInvitation",
  schema: invitationRefSchema,
  handler: async (input, { userId }) => {
    const result = await revokeInvitation(userId, input);
    revalidateWorkspace();
    return result;
  },
});

export const acceptInvitationAction = createAction({
  name: "member.acceptInvitation",
  schema: acceptInvitationSchema,
  handler: async (input, { userId }) => {
    const result = await acceptInvitation(userId, input);
    revalidateWorkspace();
    return result;
  },
});

export const transferOwnershipAction = createAction({
  name: "member.transferOwnership",
  schema: memberRefSchema,
  handler: async (input, { userId }) => {
    const result = await transferOwnership(userId, input);
    revalidateWorkspace();
    return result;
  },
});

export const updateMemberRoleAction = createAction({
  name: "member.updateRole",
  schema: updateMemberRoleSchema,
  handler: async (input, { userId }) => {
    const result = await updateMemberRole(userId, input);
    revalidateWorkspace();
    return result;
  },
});

export const removeMemberAction = createAction({
  name: "member.remove",
  schema: memberRefSchema,
  handler: async (input, { userId }) => {
    const result = await removeMember(userId, input);
    revalidateWorkspace();
    return result;
  },
});
