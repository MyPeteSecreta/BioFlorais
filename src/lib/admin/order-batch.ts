/**
 * Conferência da troca de etapa em lote (item 40): o que vai mudar, o que fica como está e quantos e-mails ao cliente
 * a troca dispara, usando as MESMAS funções do envio (order-emails.ts). Só leitura.
 */

import type { BatchPlan } from "@/lib/admin/order-filters";
import { batchSkipReason } from "@/lib/admin/order-stage-rules";
import type { SqlRunner } from "@/lib/b2b/ownership";
import { EMAIL_EVENT_PREFIX, EMAIL_RE, currentEmailStage, shouldSendStage, type OrderEmailStage } from "@/lib/order-emails";

export async function loadBatchStagePlan(run: SqlRunner, ids: string[], target: string, mailConfigured: boolean): Promise<BatchPlan> {
  const rows = await run(
    `SELECT o.id, o.status, o.fulfillment_status, o.b2b_offer_id, to_jsonb(o) ->> 'payment_method' AS payment_method, c.email
       FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
      WHERE o.id = ANY($1::uuid[])`,
    [ids]
  );
  const byId = new Map(rows.map((row) => [String(row.id), row]));
  const plan: BatchPlan = { move: [], skipped: [], emails: 0, mailConfigured };

  for (const id of ids) {
    const row = byId.get(id);
    const reason = row
      ? batchSkipReason(
          {
            status: String(row.status ?? ""),
            fulfillmentStatus: row.fulfillment_status ? String(row.fulfillment_status) : null,
            paymentMethod: row.payment_method ? String(row.payment_method) : null,
            b2bOfferId: row.b2b_offer_id ? String(row.b2b_offer_id) : null,
          },
          target
        )
      : "não encontrado";

    if (reason) plan.skipped.push({ id, reason });
    else plan.move.push(id);
  }

  if (!mailConfigured || plan.move.length === 0) return plan;

  const events = await run(`SELECT order_id, event FROM order_events WHERE order_id = ANY($1::uuid[]) AND event LIKE 'email\\_%'`, [plan.move]);

  for (const id of plan.move) {
    const row = byId.get(id)!;
    const stage = currentEmailStage({
      status: String(row.status),
      fulfillmentStatus: target,
      paymentMethod: row.payment_method ? String(row.payment_method) : null,
      isB2B: Boolean(row.b2b_offer_id),
      boleto: [],
    });
    const sent = events
      .filter((event) => String(event.order_id) === id)
      .map((event) => String(event.event).slice(EMAIL_EVENT_PREFIX.length) as OrderEmailStage);

    if (stage && shouldSendStage(stage, sent) && EMAIL_RE.test(String(row.email ?? "").trim())) plan.emails += 1;
  }

  return plan;
}
