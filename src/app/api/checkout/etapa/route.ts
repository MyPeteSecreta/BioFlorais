/**
 * Medida das etapas da compra (src/lib/checkout/etapas.ts). Responde SEMPRE 204, sem dizer se gravou nem se o pedido existe.
 * Desligada ou sem a tabela, não faz nada. Só aceita chamada do próprio site e corpo pequeno.
 */
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { checkoutEtapasOn, recordScreenStep } from "@/lib/checkout/etapas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 400;

export async function POST(request: Request) {
  try {
    const site = request.headers.get("sec-fetch-site");

    if (checkoutEtapasOn() && (!site || site === "same-origin")) {
      const text = await request.text();
      const body: unknown = text.length <= MAX_BODY ? JSON.parse(text) : null;

      if (body && typeof body === "object") await recordScreenStep(getAppSqlRunner(), body);
    }
  } catch {
    // a medida nunca vira erro na tela
  }

  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
