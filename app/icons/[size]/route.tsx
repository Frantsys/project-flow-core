import { ImageResponse } from "next/og";

/** Ícones PNG do PWA (o manifesto pede 192 e 512). Gerados no build, a partir do mesmo desenho do logo. */
const SIZES = ["192", "512"] as const;

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

export async function GET(_request: Request, { params }: RouteContext<"/icons/[size]">) {
  const { size } = await params;
  const px = SIZES.includes(size as (typeof SIZES)[number]) ? Number(size) : 192;
  // ícone "maskable": o desenho fica no centro, longe das bordas que o sistema pode cortar
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        // a parede azul-caneta com a nota amarela do logo no meio
        background: "#1e2a78",
      }}
    >
      <svg width={px * 0.56} height={px * 0.56} viewBox="0 0 32 32">
        <g transform="rotate(-6 16 16)">
          <rect x="3" y="3" width="26" height="26" fill="#ffe45c" />
          <path d="M10 10v12M16 10v7M22 10v9" stroke="#15172b" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      </svg>
    </div>,
    { width: px, height: px }
  );
}
