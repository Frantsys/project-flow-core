import { ImageResponse } from "next/og";

export const alt = "Project Flow: projetos, sprints e documentos do time no mesmo fluxo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem que aparece ao compartilhar o link (WhatsApp, LinkedIn, Slack). */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#1e2a78",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600 }}>
        <svg width="56" height="56" viewBox="0 0 32 32">
          <g transform="rotate(-6 16 16)">
            <rect x="3" y="3" width="26" height="26" fill="#ffe45c" />
            <path d="M10 10v12M16 10v7M22 10v9" stroke="#15172b" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        </svg>
        Project Flow
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 960 }}>
          Projetos, sprints e documentos do time no mesmo fluxo.
        </div>
        <div style={{ fontSize: 30, color: "#dfe3ff" }}>
          Quadro kanban · Sprints · Relatórios · Documentos
        </div>
      </div>
    </div>,
    size
  );
}
