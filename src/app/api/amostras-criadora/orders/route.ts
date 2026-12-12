import { NextRequest, NextResponse } from "next/server";

import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { orderSamples } from "@/lib/samples/checkout";
import { appTxRunner } from "@/lib/samples/create-order";
import { SAMPLE_COOKIE } from "@/lib/samples/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const { status, body: reply } = await orderSamples(getAppSqlRunner(), appTxRunner, request.cookies.get(SAMPLE_COOKIE)?.value, body);
    return NextResponse.json(reply, { status });
  } catch (error) {
    console.error("[amostras-criadora/orders]", error);
    return NextResponse.json({ error: "Não foi possível criar o pedido de amostras agora." }, { status: 500 });
  }
}
