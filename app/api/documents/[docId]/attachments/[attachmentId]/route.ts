import { Readable } from "node:stream";
import { getSessionUser } from "@/server/lib/action";
import { openAttachment } from "@/server/services/attachment.service";

// abrem direto no navegador; o resto sempre baixa como octet-stream (HTML ou SVG enviado por alguém
// nunca é renderizado na origem do app)
const INLINE = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "application/pdf",
]);

const notFound = () =>
  new Response("Arquivo não encontrado.", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Download de um anexo de documento, só para membros do workspace. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/documents/[docId]/attachments/[attachmentId]">
) {
  const user = await getSessionUser();
  if (!user) return new Response("Faça login para baixar o arquivo.", { status: 401 });

  const { docId, attachmentId } = await ctx.params;
  const file = await openAttachment(user.id, docId, attachmentId);
  if (!file) return notFound();

  // ?download=1: o botão Baixar salva até PDF e imagem, que normalmente abrem no navegador
  const inline = INLINE.has(file.contentType) && !new URL(request.url).searchParams.has("download");
  const ascii = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(Readable.toWeb(file.stream) as ReadableStream, {
    headers: {
      "Content-Type": INLINE.has(file.contentType) ? file.contentType : "application/octet-stream",
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      // a CSP global do next.config vale aqui também; o que protege é o tipo forçado acima + nosniff
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
