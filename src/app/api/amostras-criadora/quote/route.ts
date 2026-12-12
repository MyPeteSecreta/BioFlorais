import { NextRequest, NextResponse } from "next/server";

import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { quoteSamples } from "@/lib/samples/checkout";
import { SAMPLE_COOKIE } from "@/lib/samples/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const { status, body: reply } = await quoteSamples(getAppSqlRunner(), request.cookies.get(SAMPLE_COOKIE)?.value, body);
    return NextResponse.json(reply, { status });
  } catch (error) {
    console.error("[amostras-criadora/quote]", error);
    return NextResponse.json({ error: "Não foi possível calcular o frete agora." }, { status: 500 });
  }
}
