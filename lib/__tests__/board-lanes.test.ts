import { describe, expect, it } from "vitest";
import { laneChange, laneOf, lanesFor, NONE, parseGroupBy } from "@/lib/board-lanes";
import { viewQuery } from "@/lib/saved-views";
import { group, keyOf, laneOfKey, statusOf } from "@/lib/board-columns";
import { groupByDue } from "@/lib/my-work";
import type { TaskDTO } from "@/server/db/types";

const task = (over: Partial<TaskDTO>): TaskDTO => ({
  id: "t",
  code: "PF-1",
  title: "Tarefa",
  type: "TASK",
  statusId: "s",
  rank: "a0",
  priority: "MEDIUM",
  storyPoints: null,
  dueDate: null,
  tags: [],
  sprint: null,
  assignee: null,
  ...over,
});

const bia = { id: "b", name: "Bia", image: null };
const ana = { id: "a", name: "Ana", image: null };

describe("colunas do quadro", () => {
  const statuses = [
    { id: "s1", name: "A", category: "TODO" as const, color: null, wipLimit: null },
    { id: "s2", name: "B", category: "DONE" as const, color: null, wipLimit: null },
  ];
  it("sem faixas a chave é o status; com faixas, faixa::status", () => {
    const tasks = [task({ id: "1", statusId: "s1" }), task({ id: "2", statusId: "s2", assignee: ana })];
    expect(Object.keys(group(statuses, tasks, null))).toEqual(["s1", "s2"]);
    const byAssignee = group(statuses, tasks, "assignee");
    expect(byAssignee[keyOf("a", "s2")]!.map((t) => t.id)).toEqual(["2"]);
    expect(byAssignee[keyOf(NONE, "s1")]!.map((t) => t.id)).toEqual(["1"]);
    expect(statusOf(keyOf("a", "s2"))).toBe("s2");
    expect(laneOfKey("s2")).toBeNull();
    expect(laneOfKey(keyOf("a", "s2"))).toBe("a");
  });
});

describe("Minhas tarefas por prazo", () => {
  const mine = (id: string, dueDate: string | null) =>
    ({ id, dueDate }) as Parameters<typeof groupByDue>[0][number];
  it("separa atrasadas, hoje, 7 dias, depois e sem prazo, sem grupos vazios", () => {
    const groups = groupByDue(
      [mine("a", "2026-11-30"), mine("b", "2026-12-01"), mine("c", "2026-12-08"), mine("d", "2026-12-09")],
      "2026-12-01"
    );
    expect(groups.map((g) => [g.id, g.tasks.map((t) => t.id)])).toEqual([
      ["overdue", ["a"]],
      ["today", ["b"]],
      ["week", ["c"]],
      ["later", ["d"]],
    ]);
    expect(groupByDue([mine("e", null)], "2026-12-01").map((g) => g.id)).toEqual(["none"]);
  });
});

describe("faixas do quadro", () => {
  it("por responsável: em ordem alfabética e Sem responsável por último", () => {
    const tasks = [task({ assignee: bia }), task({}), task({ assignee: ana }), task({ assignee: bia })];
    expect(lanesFor(tasks, "assignee").map((l) => l.label)).toEqual(["Ana", "Bia", "Sem responsável"]);
    expect(laneOf(tasks[1]!, "assignee")).toBe(NONE);
  });

  it("por etiqueta vale a primeira, sem diferenciar maiúsculas", () => {
    const tasks = [task({ tags: ["Front", "api"] }), task({ tags: ["front"] })];
    expect(lanesFor(tasks, "tag").map((l) => l.key)).toEqual(["front", NONE]);
    expect(laneOf(tasks[1]!, "tag")).toBe("front");
  });

  it("soltar em outra faixa troca o campo certo; etiqueta não troca", () => {
    expect(laneChange("assignee", NONE)).toEqual({ assigneeId: null });
    expect(laneChange("priority", "HIGH")).toEqual({ priority: "HIGH" });
    expect(laneChange("tag", "front")).toBeNull();
    expect(parseGroupBy("qualquer")).toBeNull();
  });

  it("a query da visão ignora outros parâmetros e não depende da ordem", () => {
    const a = new URLSearchParams("type=BUG&foo=1&priority=URGENT");
    const b = new URLSearchParams("priority=URGENT&type=BUG");
    expect(viewQuery((k) => a.get(k))).toBe(viewQuery((k) => b.get(k)));
    expect(viewQuery((k) => a.get(k))).toBe("priority=URGENT&type=BUG");
  });
});
