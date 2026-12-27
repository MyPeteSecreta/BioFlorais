/** Passo da cliente na tela do cartão (abriu, carregou, digitou, enviou, erro). Regras e proteção em lib/payments/card-steps.ts. */
import { NextResponse } from "next/server";

import { isUuid } from "@/lib/b2b/admin-input";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { isCardScreenStep, recordCardStep } from "@/lib/payments/card-steps";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  if (!body || !isUuid(body.orderId) || !isCardScreenStep(body.step)) return new NextResponse(null, { status: 400 });

  try {
    await recordCardStep(getAppSqlRunner(), { orderId: body.orderId, step: body.step, code: body.code, device: body.device });
  } catch {
    // Sem banco: o pagamento segue sem o registro.
  }

  // A mesma resposta com ou sem gravação: não revela se o pedido existe.
  return new NextResponse(null, { status: 204 });
}
