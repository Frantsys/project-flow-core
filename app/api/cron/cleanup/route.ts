import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { purgeOrphanAttachments } from "@/server/services/attachment.service";

/**
 * Limpeza diária chamada pelo Vercel Cron (vercel.json). A Vercel manda
 * `Authorization: Bearer $CRON_SECRET`; sem a variável a rota fica fechada.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (!secret || got.length !== want.length || !timingSafeEqual(got, want)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const attachments = await purgeOrphanAttachments();
  return NextResponse.json({ attachments }, { headers: { "Cache-Control": "no-store" } });
}
