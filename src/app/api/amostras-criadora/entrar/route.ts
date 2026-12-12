import { NextRequest, NextResponse } from "next/server";

import { enterSamples } from "@/lib/samples/checkout";
import { SAMPLE_COOKIE, sampleCookieOptions } from "@/lib/samples/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Gasta o passe da Academia e grava o cookie da criadora. Não existe GET: abrir a página não gasta o passe. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const { status, body: reply, session } = await enterSamples(body?.code);
    const response = NextResponse.json(reply, { status });
    if (session) response.cookies.set(SAMPLE_COOKIE, session, sampleCookieOptions);
    return response;
  } catch (error) {
    console.error("[amostras-criadora/entrar]", error);
    return NextResponse.json({ error: "Não foi possível abrir a compra de amostras agora." }, { status: 500 });
  }
}
