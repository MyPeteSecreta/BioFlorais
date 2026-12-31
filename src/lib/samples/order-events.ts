/**
 * Avisos da amostra à Academia, pela fila de sempre (partner_event_outbox, sem cupom), e acesso ao pagamento.
 * Pedido que não é amostra: nada acontece. Sem o SQL 63b: nada acontece.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import { SHOWCASE_PENDING_HOLD_MINUTES } from "@/lib/b2b/showcase";
import { itemsByProductOn, ORDER_ITEM_ROWS_SQL, samplePaidLines } from "@/lib/partners/order-items";
import type { SampleOutboxPayload } from "@/lib/partners/samples-api";
import { STORE_CREDIT_BRAND } from "@/lib/partners/store-credit-api";
import { readSampleSession } from "@/lib/samples/session";
import { SAMPLE_ORIGIN } from "@/lib/samples/state";

async function sampleOf(run: SqlRunner, orderId: string) {
  const [order] = await run(`SELECT subtotal_cents, to_jsonb(orders) ->> 'origin' AS origin FROM orders WHERE id = $1::uuid`, [orderId]);
  if (order?.origin !== SAMPLE_ORIGIN) return null;
  const [sample] = await run(
    `SELECT pass_id, partner_id, created_at < now() - ($2::int * interval '1 minute') AS stale FROM creator_sample_orders WHERE order_id = $1::uuid`,
    [orderId, SHOWCASE_PENDING_HOLD_MINUTES]
  );
  return sample ? { ...sample, subtotalCents: Number(order.subtotal_cents) } as { pass_id: string; partner_id: string; stale: boolean; subtotalCents: number } : null;
}

const eventIdOf = (orderId: string, action: string) => `${STORE_CREDIT_BRAND}:${orderId}:creator_sample_${action}`;

async function enqueue(run: SqlRunner, orderId: string, payload: SampleOutboxPayload, eventId = eventIdOf(orderId, payload.action)) {
  await run(
    `INSERT INTO partner_event_outbox (event_id, event_type, brand, external_order_id, payload, status)
     VALUES ($1, $2, $3, $4, $5::jsonb, 'pending') ON CONFLICT (event_id) DO NOTHING`,
    [eventId, `creator_sample_${payload.action}`, STORE_CREDIT_BRAND, orderId, JSON.stringify(payload)]
  );
}

/** Linhas do "pago": com a chave, productKey + unitPaidCents (soma = paidCents); sem ela, nome e quantidade como em 11/12. */
async function paidItems(run: SqlRunner, orderId: string, paidCents: number) {
  if (!itemsByProductOn()) {
    const items = await run(`SELECT COALESCE(product_name_snapshot, 'Produto') AS name, qty FROM order_items WHERE order_id = $1::uuid ORDER BY 1`, [orderId]);
    return items.map((item) => ({ name: String(item.name), quantity: Number(item.qty) }));
  }
  return samplePaidLines(await run(ORDER_ITEM_ROWS_SQL, [orderId]), paidCents);
}

/** Pago: produtos sem o frete, uma vez por pedido. true = é amostra (o chamador despacha a fila). Nunca lança. */
export async function enqueueSamplePaid(run: SqlRunner, orderId: string, paidAt: string): Promise<boolean> {
  try {
    const sample = await sampleOf(run, orderId);
    if (!sample) return false;
    await enqueue(run, orderId, {
      action: "pago",
      passId: sample.pass_id,
      externalOrderId: orderId,
      paidCents: sample.subtotalCents,
      paidAt,
      items: await paidItems(run, orderId, sample.subtotalCents),
    });
    return true;
  } catch (error) {
    console.error("[amostras] aviso de pago não registrado", orderId, error instanceof Error ? error.message : error);
    return false;
  }
}

/** Cancelamento (freesQuota) ou devolução TOTAL. Só avisa a Academia se o pago já foi registrado. Nunca lança. */
export async function enqueueSampleCancelled(run: SqlRunner, orderId: string, freesQuota: boolean): Promise<boolean> {
  try {
    if (!(await sampleOf(run, orderId))) return false;
    if (freesQuota) await run(`UPDATE creator_sample_orders SET cancelled_at = now() WHERE order_id = $1::uuid AND cancelled_at IS NULL`, [orderId]);
    const [paid] = await run(`SELECT 1 AS ok FROM partner_event_outbox WHERE event_id = $1`, [eventIdOf(orderId, "pago")]);
    if (!paid) return false;
    await enqueue(run, orderId, { action: "cancelado", externalOrderId: orderId });
    return true;
  } catch (error) {
    console.error("[amostras] cancelamento não registrado", orderId, error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * Devolução PARCIAL de amostra, com os produtos que voltaram (só com a chave ACADEMIA_ITENS_POR_PRODUTO). As outras unidades
 * seguem valendo e a cota não volta. Cada devolução tem occurrenceId próprio: o reenvio nunca desconta duas vezes. Nunca lança.
 * Hoje a Bio não tem tela de devolução parcial: fica pronto para quando houver (contrato, parte 9.2).
 */
export async function enqueueSamplePartialReturn(
  run: SqlRunner,
  orderId: string,
  occurrenceId: string,
  items: ReadonlyArray<{ productKey: string; quantity: number }>
): Promise<boolean> {
  try {
    if (!itemsByProductOn() || items.length === 0 || !occurrenceId) return false;
    if (!(await sampleOf(run, orderId))) return false;
    const [paid] = await run(`SELECT 1 AS ok FROM partner_event_outbox WHERE event_id = $1`, [eventIdOf(orderId, "pago")]);
    if (!paid) return false;
    await enqueue(
      run,
      orderId,
      { action: "cancelado", externalOrderId: orderId, occurrenceId, items: items.map(({ productKey, quantity }) => ({ productKey, quantity })) },
      `${eventIdOf(orderId, "cancelado")}:${occurrenceId}`
    );
    return true;
  } catch (error) {
    console.error("[amostras] devolução parcial não registrada", orderId, error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * Amostras pagas depois do prazo (Pix gerado a tempo e pago mais tarde): o pagamento vale e o admin mostra um aviso.
 * Baixa manual só guarda o dia (12h fixo): aí conta o começo do dia, para não acusar atraso que ninguém sabe. Falha = sem aviso.
 */
export async function loadLateSampleIds(run: SqlRunner): Promise<Set<string>> {
  try {
    const rows = await run(
      `SELECT s.order_id FROM creator_sample_orders s
         JOIN partner_event_outbox e ON e.event_id = $1 || s.order_id::text || ':creator_sample_pago'
        WHERE (e.payload ->> 'paidAt')::timestamptz
              - CASE WHEN EXISTS (SELECT 1 FROM payments p WHERE p.order_id = s.order_id AND p.provider = 'manual' AND p.status = 'paid')
                     THEN interval '12 hours' ELSE interval '0' END
              > s.created_at + $2::int * interval '1 minute'`,
      [`${STORE_CREDIT_BRAND}:`, SHOWCASE_PENDING_HOLD_MINUTES]
    );
    return new Set(rows.map((row) => String(row.order_id)));
  } catch {
    return new Set();
  }
}

/** null = não é amostra. Paga só a criadora dona do pedido, enquanto a cota estiver reservada. */
export async function verifySampleOrderAccess(run: SqlRunner, orderId: string, cookie: string | undefined) {
  const sample = await sampleOf(run, orderId).catch(() => null);
  if (!sample) return null;
  const session = readSampleSession(cookie);
  if (!session) return { ok: false as const, status: 401, error: "Seu acesso venceu. Volte à Academia e clique de novo em comprar amostras." };
  if (session.partnerId !== sample.partner_id) return { ok: false as const, status: 403, error: "Este pedido de amostra não é seu." };
  if (sample.stale) return { ok: false as const, status: 409, error: "O prazo para pagar este pedido acabou. Faça um novo pedido de amostras." };
  return { ok: true as const };
}
