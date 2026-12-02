import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// CSP sem nonce: nonces obrigam toda página a ser dinâmica e anulariam o Cache Components.
// shortcut: script-src aceita 'unsafe-inline' (scripts de hidratação do Next); trocar por nonce
// se o app passar a renderizar conteúdo HTML de terceiros.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
  "font-src 'self'",
  // ws: só no dev, para o hot reload do Next
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://github.com",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // fotos de perfil do Google e do GitHub, servidas pelo otimizador de imagens (next/image)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
  experimental: {
    agentFeedback: true,
    // anexos de documentos vão por server action: arquivo de até 4 MB mais o envelope do formulário
    serverActions: { bodySizeLimit: "5mb" },
  },
  cacheComponents: true,
  // memoização automática: evita re-render do quadro e do chat sem useMemo à mão
  reactCompiler: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // a pré-visualização de PDF mostra o arquivo num iframe do próprio app: só esta rota aceita
    // ser emoldurada, e só pela mesma origem (as regras de baixo sobrescrevem as de cima)
    {
      source: "/api/documents/:docId/attachments/:attachmentId",
      headers: [
        {
          key: "Content-Security-Policy",
          value: csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'"),
        },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
      ],
    },
  ],
};

export default nextConfig;
