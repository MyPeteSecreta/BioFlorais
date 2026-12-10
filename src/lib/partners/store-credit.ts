/**
 * Crédito +25% da Academia no pedido da Bio: fila (partner_event_outbox) para "baixar" (pago) e "soltar" (cancelado ou
 * abandonado). O código fica em orders.commercial_adjustments_json.storeCreditCode e o valor usado em orders.credit_cents.
 * Nada aqui derruba pagamento ou cancelamento: falha fica na fila e o cron (a cada 15 min) tenta de novo.
 * Sem SQL novo: usa colunas e tabela que já existem.
 */

import { eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { orders, partnerEventOutbox } from "@/lib/db/schema";
import { isStoreCreditCode, normalizeStoreCreditCode } from "@/lib/checkout/store-credit-math";
import { dispatchPartnerOutbox } from "@/lib/partners/outbox";
import { STORE_CREDIT_BRAND, type StoreCreditOutboxPayload } from "@/lib/partners/store-credit-api";

export const STORE_CREDIT_EVENT_PREFIX = "store_credit_";

/** Pedido com código de saldo não pago depois disto: o código volta a valer (Pix vale 30 min; cartão pode ser refeito). */
export const STORE_CREDIT_ABANDON_DAYS = 3;

export type { StoreCreditOutboxPayload };

export function storeCreditCodeFromAdjustments(json: string | null | undefined): string | null {
  if (!json) return null;

  try {
    const code = normalizeStoreCreditCode((JSON.parse(json) as { storeCreditCode?: unknown }).storeCreditCode);

    return isStoreCreditCode(code) ? code : null;
  } catch {
    return null;
  }
}

/** Grava o evento na fila (uma vez por pedido e ação) e tenta mandar. Nunca lança. */
export async function enqueueStoreCreditEvent(
  orderId: string,
  action: StoreCreditOutboxPayload["action"],
  code: string,
  usedCents: number | null
) {
  try {
    const eventType = `${STORE_CREDIT_EVENT_PREFIX}${action}`;
    const eventId = `${STORE_CREDIT_BRAND}:${orderId}:${eventType}`;
    const payload: StoreCreditOutboxPayload = { kind: "store_credit", action, code, externalOrderId: orderId, usedCents };

    await db
      .insert(partnerEventOutbox)
      .values({
        eventId,
        eventType,
        brand: STORE_CREDIT_BRAND,
        externalOrderId: orderId,
        partnerCouponId: null,
        payload,
        status: "pending",
      })
      .onConflictDoNothing({ target: partnerEventOutbox.eventId });

    await dispatchPartnerOutbox(10);

    return { queued: true as const, eventId };
  } catch (error) {
    console.error("[store-credit] evento não registrado", action, error instanceof Error ? error.message : error);

    return { queued: false as const };
  }
}

/** Lê o código e o valor usado do pedido e enfileira a ação. Pedido sem código de saldo: nada. Nunca lança. */
export async function enqueueStoreCredit(orderId: string, action: StoreCreditOutboxPayload["action"]) {
  try {
    const [order] = await db
      .select({ creditCents: orders.creditCents, commercialAdjustmentsJson: orders.commercialAdjustmentsJson })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    const code = storeCreditCodeFromAdjustments(order?.commercialAdjustmentsJson);

    if (!order || !code) return { queued: false as const };

    return enqueueStoreCreditEvent(orderId, action, code, action === "baixar" ? order.creditCents : null);
  } catch (error) {
    console.error("[store-credit] pedido não lido", action, error instanceof Error ? error.message : error);

    return { queued: false as const };
  }
}

/**
 * Pedido com código de saldo que ficou sem pagar por STORE_CREDIT_ABANDON_DAYS dias: o código volta a valer (evento "soltar").
 * Se a cliente ainda pagar depois, a baixa segura o código de novo para o pedido (ver runStoreCreditOutboxEvent).
 * Chamado pelo cron de 15 em 15 min. Nunca lança.
 */
export async function releaseAbandonedStoreCredits(
  run: (text: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>,
  limit = 20
) {
  try {
    const rows = await run(
      `SELECT o.id, o.commercial_adjustments_json
         FROM orders o
        WHERE o.status IN ('pending', 'checkout_pending')
          AND o.credit_cents > 0
          AND o.created_at < now() - ($1::int * interval '1 day')
          AND o.commercial_adjustments_json LIKE '%"storeCreditCode":"CRED%'
          AND NOT EXISTS (
            SELECT 1 FROM partner_event_outbox e
             WHERE e.event_id = $2 || o.id::text || ':${STORE_CREDIT_EVENT_PREFIX}soltar'
          )
        ORDER BY o.created_at
        LIMIT $3`,
      [STORE_CREDIT_ABANDON_DAYS, `${STORE_CREDIT_BRAND}:`, limit]
    );

    let released = 0;

    for (const row of rows) {
      const code = storeCreditCodeFromAdjustments(String(row.commercial_adjustments_json ?? ""));

      if (!code) continue;

      const result = await enqueueStoreCreditEvent(String(row.id), "soltar", code, null);

      if (result.queued) released += 1;
    }

    return { released };
  } catch (error) {
    console.error("[store-credit] liberação de abandonados", error instanceof Error ? error.message : error);

    return { released: 0 };
  }
}
