/**
 * ADMIN — libera uma conferência de endereço das amostras (contra abuso, ACA-3064). POST { id }.
 * Depois de liberada, a próxima tentativa da criadora para o mesmo endereço passa.
 */

import { NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/admin/session";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { releaseReview } from "@/lib/samples/address-review";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sua sessão expirou. Entre de novo." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { id?: unknown };

  try {
    const released = await releaseReview(getAppSqlRunner(), String(body.id ?? ""));

    return released ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Já liberada ou não encontrada. Atualize a página." }, { status: 409 });
  } catch (error) {
    console.error("[admin/amostras-conferencia]", error);

    return NextResponse.json({ error: "Não foi possível liberar." }, { status: 500 });
  }
}
