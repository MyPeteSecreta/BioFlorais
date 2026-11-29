/**
 * Conferência da troca de etapa em lote (item 40): o que vai mudar, o que fica como está e quantos e-mails ao cliente
 * a troca dispara, usando as MESMAS funções do envio (order-emails.ts). Só leitura.
 */

import type { BatchPlan } from "@/lib/admin/order-filters";
import { batchSkipReason, isUnpaidReleasedBoleto } from "@/lib/admin/order-stage-rules";
import { loadBoletoInstallments } from "@/lib/b2b/boleto-installments";
import type { SqlRunner } from "@/lib/b2b/ownership";
import { EMAIL_EVENT_PREFIX, EMAIL_RE, currentEmailStage, shouldSendStage, type OrderEmailStage } from "@/lib/order-emails";

const NOTICES: Partial<Record<OrderEmailStage, string>> = { received: "pedido recebido", paid: "pagamento confirmado", separating: "pedido em separação" };

const toStageOrder = (row: Record<string, unknown>) => ({
  status: String(row.status ?? ""),
  fulfillmentStatus: row.fulfillment_status ? String(row.fulfillment_status) : null,
  paymentMethod: row.payment_method ? String(row.payment_method) : null,
  b2bOfferId: row.b2b_offer_id ? String(row.b2b_offer_id) : null,
});

export async function loadBatchStagePlan(run: SqlRunner, ids: string[], target: string, mailConfigured: boolean): Promise<BatchPlan> {
  const rows = await run(
    `SELECT o.id, o.status, o.fulfillment_status, o.b2b_offer_id, to_jsonb(o) ->> 'payment_method' AS payment_method, c.email
       FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
      WHERE o.id = ANY($1::uuid[])`,
    [ids]
  );
  const byId = new Map(rows.map((row) => [String(row.id), row]));
  const plan: BatchPlan = { move: [], skipped: [], emails: 0, notices: [], boletos: 0, mailConfigured };

  for (const id of ids) {
    const row = byId.get(id);
    const reason = row
      ? batchSkipReason(toStageOrder(row), target)
      : "não encontrado";

    if (reason) {
      plan.skipped.push({ id, reason });
      continue;
    }

    plan.move.push(id);
    if (row && isUnpaidReleasedBoleto(toStageOrder(row))) plan.boletos += 1;
  }

  if (!mailConfigured || plan.move.length === 0) return plan;

  const events = await run(`SELECT order_id, event FROM order_events WHERE order_id = ANY($1::uuid[]) AND event LIKE 'email\\_%'`, [plan.move]);
  // Boleto a prazo em "A preparar" avisa "pedido recebido" quando as parcelas existem (mesma leitura do envio).
  const installments = plan.boletos ? await loadBoletoInstallments(run, {}).catch(() => []) : [];

  for (const id of plan.move) {
    const row = byId.get(id)!;
    const stage = currentEmailStage({
      status: String(row.status),
      fulfillmentStatus: target,
      paymentMethod: row.payment_method ? String(row.payment_method) : null,
      isB2B: Boolean(row.b2b_offer_id),
      boleto: installments.filter((item) => item.orderId === id),
    });
    const sent = events
      .filter((event) => String(event.order_id) === id)
      .map((event) => String(event.event).slice(EMAIL_EVENT_PREFIX.length) as OrderEmailStage);

    if (stage && shouldSendStage(stage, sent) && EMAIL_RE.test(String(row.email ?? "").trim())) {
      const notice = NOTICES[stage] ?? stage;

      plan.emails += 1;
      if (!plan.notices.includes(notice)) plan.notices.push(notice);
    }
  }

  return plan;
}
