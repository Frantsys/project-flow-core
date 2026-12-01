import "server-only";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import type { SavedViewDTO } from "@/lib/saved-views";
import { SavedView, Project } from "../db/models";
import type { z } from "zod";
import { viewQuery } from "@/lib/saved-views";
import { fail } from "../lib/errors";
import { requirePermission } from "./permission.service";
import type { saveViewSchema, viewIdSchema } from "../schemas";

/** Visões salvas da pessoa neste projeto, na ordem em que foram criadas. */
export async function getSavedViews(projectId: string, userId: string): Promise<SavedViewDTO[]> {
  if (!Types.ObjectId.isValid(projectId) || !Types.ObjectId.isValid(userId)) return [];
  await dbConnect();
  const views = await SavedView.find({ projectId, userId }).sort({ createdAt: 1 }).lean();
  return views.map((v) => ({ id: v._id.toString(), name: v.name, query: v.query }));
}

const MAX_VIEWS = 20;

/** Guarda os filtros atuais com um nome. A visão é de quem salvou; só membros do projeto salvam. */
export async function saveView(userId: string, input: z.output<typeof saveViewSchema>) {
  const { projectId, name, query } = input;
  await dbConnect();
  const project = await Project.findById(projectId).select("workspaceId").lean();
  if (!project) fail("Projeto não encontrado.");
  await requirePermission(project.workspaceId.toString(), userId, "task.edit");

  // só os parâmetros conhecidos, sempre na mesma ordem
  const params = new URLSearchParams(query);
  const clean = viewQuery((k) => params.get(k));
  if (!clean) fail("Escolha algum filtro antes de salvar a visão.");
  if ((await SavedView.countDocuments({ userId, projectId })) >= MAX_VIEWS) {
    fail(`Use no máximo ${MAX_VIEWS} visões por projeto.`);
  }
  const view = await SavedView.create({ userId, projectId, name, query: clean });
  return { id: view._id.toString(), name: view.name, query: view.query };
}

/** Exclui uma visão da própria pessoa. */
export async function deleteView(userId: string, input: z.output<typeof viewIdSchema>) {
  const { viewId } = input;
  await dbConnect();
  const result = await SavedView.deleteOne({ _id: viewId, userId });
  if (result.deletedCount === 0) fail("Visão não encontrada.");
  return { id: viewId };
}
