import { z } from "zod";
import { TASK_PRIORITIES, TASK_TYPES } from "@/server/db/types";
import { objectIdRegex, nullableObjectId } from "./common";

export const taskTypeSchema = z.enum(TASK_TYPES);

export const taskPrioritySchema = z.enum(TASK_PRIORITIES);

export const createTaskSchema = z.object({
  projectId: z.string().regex(objectIdRegex, "ID de projeto inválido."),
  title: z
    .string()
    .trim()
    .min(2, "O título deve ter pelo menos 2 caracteres.")
    .max(200, "O título deve ter no máximo 200 caracteres."),
  type: taskTypeSchema.default("TASK"),
  priority: taskPrioritySchema.default("MEDIUM"),
  // vazio = primeiro status "A fazer" do projeto
  statusId: z.string().regex(objectIdRegex, "Status inválido.").optional(),
  storyPoints: z
    .number("Informe um número.")
    .int("Use um número inteiro.")
    .min(0, "Os pontos não podem ser negativos.")
    .max(100, "Use no máximo 100 pontos.")
    .nullable()
    .optional(),
  // "AAAA-MM-DD" vindo de <input type="date">
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
    .nullable()
    .optional(),
});

export type CreateTaskInput = z.input<typeof createTaskSchema>;

export const updateTaskStatusSchema = z.object({
  taskId: z.string().regex(objectIdRegex, "ID de tarefa inválido."),
  statusId: z.string().regex(objectIdRegex, "Informe o status."),
});

export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;

export const updateTaskSchema = z.object({
  taskId: z.string().regex(objectIdRegex, "ID de tarefa inválido."),
  title: z
    .string()
    .trim()
    .min(2, "O título deve ter pelo menos 2 caracteres.")
    .max(200, "O título deve ter no máximo 200 caracteres.")
    .optional(),
  description: z.string().max(20000, "A descrição deve ter no máximo 20.000 caracteres.").optional(),
  type: taskTypeSchema.optional(),
  priority: taskPrioritySchema.optional(),
  statusId: z.string().regex(objectIdRegex, "Status inválido.").optional(),
  storyPoints: z
    .number("Informe um número.")
    .int("Use um número inteiro.")
    .min(0, "Os pontos não podem ser negativos.")
    .max(100, "Use no máximo 100 pontos.")
    .nullable()
    .optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
    .nullable()
    .optional(),
  assigneeId: nullableObjectId.optional(),
  sprintId: nullableObjectId.optional(),
  tags: z
    .array(z.string().trim().min(1).max(30, "Use etiquetas de até 30 caracteres."))
    .max(10, "Use no máximo 10 etiquetas.")
    // sem repetir a mesma etiqueta com outra caixa ("Bug" e "bug")
    .transform((tags) => [...new Map(tags.map((t) => [t.toLocaleLowerCase("pt-BR"), t])).values()])
    .optional(),
});

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const taskIdSchema = z.object({
  taskId: z.string().regex(objectIdRegex, "ID de tarefa inválido."),
});

export const addSubtaskSchema = taskIdSchema.extend({
  title: z
    .string()
    .trim()
    .min(1, "Escreva a subtarefa.")
    .max(200, "A subtarefa deve ter no máximo 200 caracteres."),
});

export const subtaskRefSchema = taskIdSchema.extend({
  subtaskId: z.string().regex(objectIdRegex, "ID de subtarefa inválido."),
});

export const addCommentSchema = taskIdSchema.extend({
  content: z
    .string()
    .trim()
    .min(1, "Escreva o comentário.")
    .max(5000, "O comentário deve ter no máximo 5.000 caracteres."),
});

export const commentRefSchema = taskIdSchema.extend({
  commentId: z.string().regex(objectIdRegex, "ID de comentário inválido."),
});

export const editCommentSchema = addCommentSchema.extend({
  commentId: z.string().regex(objectIdRegex, "ID de comentário inválido."),
});

export const moveTaskSchema = z.object({
  taskId: z.string().regex(objectIdRegex, "ID de tarefa inválido."),
  statusId: z.string().regex(objectIdRegex, "Status inválido."),
  // tarefa logo acima na coluna de destino; null = topo
  afterTaskId: z.string().regex(objectIdRegex, "ID inválido.").nullable().optional(),
  // vai para o fim da coluna (ignora afterTaskId)
  toEnd: z.boolean().optional(),
});

export const aiSubtasksSchema = taskIdSchema.extend({
  titles: z.array(z.string().trim().min(1).max(200)).min(1, "Escolha ao menos uma subtarefa.").max(10),
});
