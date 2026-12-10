import { NextResponse } from "next/server";

import { isStoreCreditCode, normalizeStoreCreditCode } from "@/lib/checkout/store-credit-math";
import { storeCreditRefusalMessage, storeCreditRequest } from "@/lib/partners/store-credit-api";

/**
 * Checkout: confere um código de saldo da Academia (CRED…) e devolve só quanto ele vale na Bio. Não segura o código (isso
 * acontece ao criar o pedido, em /api/orders/create). Nenhum dado da criadora volta para o navegador.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const code = normalizeStoreCreditCode(body?.code);

  if (!isStoreCreditCode(code)) {
    return NextResponse.json({ valid: false, error: "Código de saldo inválido." }, { status: 400 });
  }

  try {
    const result = await storeCreditRequest("consultar", code);

    if (!result.valid || !result.valueCents || result.valueCents <= 0) {
      return NextResponse.json({ valid: false, error: storeCreditRefusalMessage(result.reason) }, { status: 404 });
    }

    return NextResponse.json({ valid: true, code, valueCents: result.valueCents, combinaComCupom: false });
  } catch (error) {
    console.error("[store-credit/validate]", error instanceof Error ? error.message : error);

    return NextResponse.json({ valid: false, error: "Não foi possível conferir o código de saldo agora. Tente de novo." }, { status: 503 });
  }
}
