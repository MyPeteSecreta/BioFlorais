/**
 * ChatGPT Ads — venda avisada pelo SERVIDOR (API de Conversões da OpenAI), quando o pagamento é confirmado. Sem isso, o
 * Pix pago depois que o cliente fecha a página não chega à plataforma. Formato: learn.chatgpt.com/ads/conversions-api.
 *
 *  - Só pedido com o código do anúncio (orders.oppref), que só existe com aceite de marketing no checkout.
 *  - Mesmo conteúdo que a política de privacidade descreve: houve uma compra, o valor e um identificador aleatório, mais
 *    o código do próprio anúncio. SEM objeto "user": nada de nome, e-mail, telefone, endereço, IP, navegador ou número
 *    do pedido; sem lista de produtos.
 *  - Mesmo identificador da imagem do navegador (orders.ads_event_id): a plataforma conta uma vez.
 *  - Chave só em OPENAI_CONVERSIONS_API_KEY (Vercel). Sem a chave ou sem a coluna do SQL 61b, não envia nada.
 *  - Uma vez por pedido (reserva atômica); se a plataforma recusar, devolve a reserva para a próxima chamada.
 *  - Nunca lança nem atrasa o pagamento além do tempo limite curto.
 */

import { isUuid } from "@/lib/b2b/admin-input";
import { andNotArchived } from "@/lib/b2b/archive";
import type { SqlRunner } from "@/lib/b2b/ownership";
import { ADS_PIXEL_ID } from "@/lib/ads-tag";

export const ADS_CAPI_ENDPOINT = "https://bzr.openai.com/v1/events";
export const ADS_CAPI_TIMEOUT_MS = 3000;
/** A plataforma só aceita eventos dos últimos 7 dias. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function buildAdsCapiBody(input: { eventId: string; amountCents: number; oppref: string; timestampMs: number; siteUrl: string }) {
  return {
    validate_only: false,
    events: [
      {
        id: input.eventId,
        type: "order_created",
        timestamp_ms: input.timestampMs,
        oppref: input.oppref,
        action_source: "web",
        source_url: `${input.siteUrl.replace(/\/+$/, "")}/checkout`,
        data: { type: "contents", amount: input.amountCents, currency: "BRL" },
      },
    ],
  };
}

export type AdsKeyCheck = "accepted" | "no_key" | "refused" | "error";

/** Confere a chave com a OpenAI em modo de validação (validate_only): nada é registrado. Nunca devolve nem registra a chave. */
export async function checkAdsCapiKey(
  options: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; now?: Date; siteUrl?: string } = {}
): Promise<{ result: AdsKeyCheck; status: number | null }> {
  const key = (options.env ?? process.env).OPENAI_CONVERSIONS_API_KEY?.trim();

  if (!key) return { result: "no_key", status: null };

  const body = buildAdsCapiBody({
    eventId: "00000000-0000-4000-8000-000000000000",
    amountCents: 100,
    oppref: "teste-de-chave",
    timestampMs: (options.now ?? new Date()).getTime(),
    siteUrl: options.siteUrl ?? "https://www.bioflorais.com.br",
  });

  try {
    const response = await (options.fetchImpl ?? fetch)(`${ADS_CAPI_ENDPOINT}?pid=${encodeURIComponent(ADS_PIXEL_ID)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, validate_only: true }),
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) return { result: "accepted", status: response.status };

    return { result: response.status === 401 || response.status === 403 ? "refused" : "error", status: response.status };
  } catch {
    return { result: "error", status: null };
  }
}

export type AdsCapiResult = "sent" | "no_key" | "too_old" | "not_eligible" | "failed";

export async function sendAdsServerPurchase(
  run: SqlRunner,
  orderId: string,
  options: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; now?: Date; paidAt?: string | Date | null; siteUrl?: string } = {}
): Promise<AdsCapiResult> {
  const key = (options.env ?? process.env).OPENAI_CONVERSIONS_API_KEY?.trim();

  if (!key) return "no_key";
  if (!isUuid(orderId)) return "not_eligible";

  const now = options.now ?? new Date();
  const paid = options.paidAt ? new Date(options.paidAt).getTime() : NaN;
  const timestampMs = Number.isFinite(paid) && paid <= now.getTime() ? paid : now.getTime();

  if (now.getTime() - timestampMs > MAX_AGE_MS) return "too_old";

  let reserved = false;
  const release = () => run(`UPDATE orders SET ads_server_sent_at = NULL WHERE id = $1::uuid`, [orderId]).catch(() => []);

  try {
    const notArchived = await andNotArchived(run, "orders", "orders");
    // Reserva atômica: webhook, consulta de status, tarefa agendada e baixa manual chamam o finalizador mais de uma vez.
    const [row] = await run(
      `UPDATE orders
          SET ads_event_id = COALESCE(ads_event_id, gen_random_uuid()), ads_server_sent_at = now()
        WHERE id = $1::uuid
          AND ads_server_sent_at IS NULL
          AND oppref IS NOT NULL
          AND status IN ('paid', 'approved')
          AND payment_method IS DISTINCT FROM 'boleto'
          AND COALESCE(to_jsonb(orders) ->> 'origin', '') NOT IN ('vendedor', 'mostruario', 'amostra_criadora')
          AND total_cents > 0${notArchived}
      RETURNING ads_event_id::text AS event_id, total_cents, oppref`,
      [orderId]
    );

    if (!row) return "not_eligible";

    reserved = true;

    const response = await (options.fetchImpl ?? fetch)(`${ADS_CAPI_ENDPOINT}?pid=${encodeURIComponent(ADS_PIXEL_ID)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(
        buildAdsCapiBody({
          eventId: String(row.event_id),
          amountCents: Number(row.total_cents),
          oppref: String(row.oppref),
          timestampMs,
          siteUrl: options.siteUrl ?? "https://www.bioflorais.com.br",
        })
      ),
      signal: AbortSignal.timeout(ADS_CAPI_TIMEOUT_MS),
    });

    // Log sem dado pessoal: pedido (início) e código HTTP.
    if (!response.ok) {
      console.error("[ads-capi] venda não aceita", { order: orderId.slice(0, 8), status: response.status });
      await release();

      return "failed";
    }

    console.log("[ads-capi] venda enviada", { order: orderId.slice(0, 8) });

    return "sent";
  } catch {
    console.error("[ads-capi] venda não enviada", { order: orderId.slice(0, 8) });
    // Só devolve a reserva que esta chamada fez. Sem a coluna do SQL 61b, a reserva nem acontece.
    if (reserved) await release();

    return "failed";
  }
}
