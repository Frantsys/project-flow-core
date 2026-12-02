import { describe, expect, it } from "vitest";
import { isVerifiedOAuthEmail } from "@/lib/oauth-email";
import { suggestKey } from "@/lib/project-key";
import { fileSize, initials, shortDate } from "@/lib/labels";
import { checkEnv } from "@/lib/env";
import { PERSON_COLORS, personColor } from "@/lib/person-color";
import { describeHistory, timeAgo } from "@/lib/history-format";
import type { HistoryEntryDTO } from "@/server/db/types";

describe("isVerifiedOAuthEmail", () => {
  it("aceita Google só com email_verified === true", () => {
    expect(isVerifiedOAuthEmail({ provider: "google", email: "a@b.com", googleEmailVerified: true })).toBe(
      true
    );
    expect(isVerifiedOAuthEmail({ provider: "google", email: "a@b.com", googleEmailVerified: false })).toBe(
      false
    );
    expect(isVerifiedOAuthEmail({ provider: "google", email: "a@b.com", googleEmailVerified: "true" })).toBe(
      false
    );
  });

  it("aceita GitHub só se o mesmo e-mail estiver verificado na lista", () => {
    const emails = [
      { email: "Pessoa@Exemplo.com", primary: true, verified: false },
      { email: "outra@exemplo.com", primary: false, verified: true },
    ];
    expect(
      isVerifiedOAuthEmail({ provider: "github", email: "pessoa@exemplo.com", githubEmails: emails })
    ).toBe(false);
    expect(
      isVerifiedOAuthEmail({ provider: "github", email: "OUTRA@exemplo.com", githubEmails: emails })
    ).toBe(true);
  });

  it("recusa e-mail vazio e provedores sem regra", () => {
    expect(isVerifiedOAuthEmail({ provider: "google", email: "", googleEmailVerified: true })).toBe(false);
    expect(isVerifiedOAuthEmail({ provider: "discord", email: "a@b.com" })).toBe(false);
  });
});

describe("suggestKey", () => {
  it.each([
    ["Site institucional", "SI"],
    ["Gestão de Ônibus Urbanos", "GDOU"],
    ["Marketing", "MAR"],
    ["123 projeto", ""], // não pode começar com número
    ["", ""],
  ])("%s → %s", (name, key) => expect(suggestKey(name)).toBe(key));
});

describe("initials", () => {
  it.each([
    ["Marina Souza", "MS"],
    ["Francis", "F"],
    ["  ana   maria  costa ", "AC"],
    ["", "?"],
  ])("%s → %s", (name, value) => expect(initials(name)).toBe(value));
});

describe("checkEnv", () => {
  const ok = {
    MONGODB_URI: "mongodb+srv://u:p@c.mongodb.net/",
    NEXTAUTH_SECRET: "x",
    NODE_ENV: "development",
  };
  it("aceita o mínimo em desenvolvimento", () => {
    expect(checkEnv(ok)).toEqual([]);
  });
  it("aponta o que falta ou está pela metade", () => {
    expect(checkEnv({ ...ok, MONGODB_URI: "localhost", NEXTAUTH_SECRET: " " })).toHaveLength(2);
    expect(checkEnv({ ...ok, GITHUB_ID: "id" })).toEqual([
      "GITHUB_ID e GITHUB_SECRET vão juntas: falta uma das duas",
    ]);
    expect(checkEnv({ ...ok, CRON_SECRET: "curta", DEMO_USER_EMAIL: "eu@gmail.com" })).toHaveLength(2);
  });
  it("em produção exige a chave de e-mail, salvo no e2e", () => {
    expect(checkEnv({ ...ok, NODE_ENV: "production" })[0]).toMatch(/RESEND_API_KEY/);
    expect(checkEnv({ ...ok, NODE_ENV: "production", EMAIL_LOG: "1" })).toEqual([]);
    expect(checkEnv({ ...ok, NODE_ENV: "production", VERCEL_ENV: "preview" })).toEqual([]);
  });
});

describe("shortDate", () => {
  const now = new Date("2026-11-25T15:00:00Z");
  it("mostra hoje para o mesmo dia e dia + mês nos outros", () => {
    expect(shortDate("2026-11-25T00:00:00Z", now)).toBe("hoje");
    expect(shortDate("2026-12-03T00:00:00Z", now)).toBe("3 dez");
  });
  it("usa o dia do Brasil: 22h de 1º/12 em Brasília já é 2/12 em UTC", () => {
    const night = new Date("2026-12-02T01:00:00Z");
    expect(shortDate("2026-12-01T00:00:00Z", night)).toBe("hoje");
    expect(shortDate("2026-12-02T00:00:00Z", night)).toBe("2 dez");
  });
});

describe("describeHistory", () => {
  const entry = (over: Partial<HistoryEntryDTO>): HistoryEntryDTO => ({
    id: "1",
    action: "MODIFY",
    targetType: "TASK",
    actorRole: "MEMBER",
    user: null,
    details: {},
    createdAt: "2026-11-25T00:00:00Z",
    ...over,
  });

  it("traduz os valores do banco para os rótulos da interface", () => {
    expect(
      describeHistory(entry({ details: { field: "priority", oldValue: "MEDIUM", newValue: "URGENT" } }))
    ).toBe("alterou a prioridade de Média para Urgente em");
  });

  it("descreve sprints, documentos e projetos", () => {
    expect(
      describeHistory(entry({ targetType: "SPRINT", details: { field: "status", newValue: "ACTIVE" } }))
    ).toBe("iniciou a sprint");
    expect(describeHistory(entry({ targetType: "DOCUMENT", action: "CREATE" }))).toBe("criou o documento");
    expect(describeHistory(entry({ targetType: "PROJECT", action: "DELETE" }))).toBe("excluiu o projeto");
  });

  it("mostra vazio quando o campo foi limpo", () => {
    expect(describeHistory(entry({ details: { field: "assignee", oldValue: "Ana", newValue: null } }))).toBe(
      "alterou o responsável de Ana para vazio em"
    );
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-11-25T15:00:00Z");
  it("usa a unidade certa", () => {
    expect(timeAgo("2026-11-25T14:59:40Z", now)).toBe("agora");
    expect(timeAgo("2026-11-25T14:48:00Z", now)).toBe("há 12 minutos");
    expect(timeAgo("2026-11-24T15:00:00Z", now)).toBe("ontem");
  });
});

describe("fileSize", () => {
  it("usa B, KB e MB com vírgula decimal", () => {
    expect(fileSize(820)).toBe("820 B");
    expect(fileSize(12 * 1024)).toBe("12 KB");
    expect(fileSize(3.4 * 1024 * 1024)).toBe("3,4 MB");
  });
});

describe("personColor", () => {
  it("a mesma pessoa tem sempre a mesma cor, sem depender de maiúsculas", () => {
    expect(personColor("Marina Souza")).toBe(personColor(" marina souza "));
    expect(PERSON_COLORS).toContain(personColor("João Pereira"));
    expect(personColor("?")).toBeNull();
  });

  it("todas as cores levam texto branco com contraste AA", () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * l[0]! + 0.7152 * l[1]! + 0.0722 * l[2]!;
    };
    for (const c of PERSON_COLORS) expect(1.05 / (lum(c) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
