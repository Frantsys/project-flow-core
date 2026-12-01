import { z } from "zod";
import { STATUS_COLOR_KEYS } from "@/lib/status-colors";
import { objectIdRegex } from "./common";

export const createProjectSchema = z.object({
  workspaceId: z.string().regex(objectIdRegex, "ID de workspace inválido."),
  name: z
    .string()
    .trim()
    .min(2, "O nome do projeto deve ter pelo menos 2 caracteres.")
    .max(60, "O nome deve ter no máximo 60 caracteres."),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z][A-Z0-9]{1,9}$/,
      "A chave deve começar com letra e ter entre 2 e 10 caracteres alfanuméricos."
    ),
  description: z.string().trim().max(500, "A descrição deve ter no máximo 500 caracteres.").optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "ID de projeto inválido."),
    name: z
      .string()
      .trim()
      .min(2, "O nome do projeto deve ter pelo menos 2 caracteres.")
      .max(60, "O nome deve ter no máximo 60 caracteres.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, "A descrição deve ter no máximo 500 caracteres.")
      .nullable()
      .optional(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: "Informe ao menos o nome ou a descrição para atualizar.",
  });

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const deleteProjectSchema = z.object({
  projectId: z.string().regex(objectIdRegex, "ID de projeto inválido."),
});

export type DeleteProjectInput = z.infer<typeof deleteProjectSchema>;

export const statusCategorySchema = z.enum(["TODO", "IN_PROGRESS", "DONE"]);

export const updateProjectStatusesSchema = z
  .object({
    projectId: z.string().regex(objectIdRegex, "ID de projeto inválido."),
    statuses: z
      .array(
        z.object({
          // sem id = status novo
          id: z.string().regex(objectIdRegex).optional(),
          name: z.string().trim().min(1, "Dê um nome ao status.").max(40, "Use no máximo 40 caracteres."),
          category: statusCategorySchema,
          // sem o campo = mantém o que estava (o diálogo de colunas não mexe em cor nem limite)
          color: z.enum(STATUS_COLOR_KEYS).nullable().optional(),
          wipLimit: z
            .number()
            .int("Use um número inteiro.")
            .min(1, "O limite precisa ser de pelo menos 1.")
            .max(999, "Use um limite de até 999.")
            .nullable()
            .optional(),
        })
      )
      .min(2, "O quadro precisa de pelo menos 2 status.")
      .max(20, "Use no máximo 20 colunas."),
    // tarefas das colunas removidas: id da coluna removida → id da coluna de destino
    moveTasksTo: z.record(z.string().regex(objectIdRegex), z.string().regex(objectIdRegex)).optional(),
  })
  .superRefine(({ statuses }, ctx) => {
    const names = statuses.map((s) => s.name.toLocaleLowerCase("pt-BR"));
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: "custom", path: ["statuses"], message: "Há dois status com o mesmo nome." });
    }
    if (!statuses.some((s) => s.category === "DONE")) {
      ctx.addIssue({ code: "custom", path: ["statuses"], message: "Inclua um status de concluído." });
    }
    if (statuses.every((s) => s.category === "DONE")) {
      ctx.addIssue({
        code: "custom",
        path: ["statuses"],
        message: "Inclua um status que não seja de concluído.",
      });
    }
  });

export type UpdateProjectStatusesInput = z.input<typeof updateProjectStatusesSchema>;
