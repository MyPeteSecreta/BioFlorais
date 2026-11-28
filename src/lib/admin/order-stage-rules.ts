/**
 * Regras de troca de etapa do pedido no admin (item 40). Uma fonte só para a tela de cada pedido, a troca em lote
 * (a mesma rota, com `batch: true`) e a conferência mostrada antes de confirmar o lote.
 */

import { BATCH_STAGES } from "@/lib/admin/order-filters";
import { canFulfillOrder, isB2BBoleto } from "@/lib/b2b/boleto-release";

export type StageOrder = {
  status: string | null;
  fulfillmentStatus: string | null;
  paymentMethod?: string | null;
  b2bOfferId?: string | null;
};

const PAID = ["paid", "approved"];
const CANCELLED = ["cancelled", "canceled"];

/** Regra de QUALQUER troca de etapa (individual ou em lote). Devolve o motivo da recusa, ou null. */
export function stageChangeError(order: StageOrder, target: string): string | null {
  if (order.fulfillmentStatus === "shipped" || order.fulfillmentStatus === "completed") {
    return "Pedido enviado ou concluído não pode voltar de etapa.";
  }

  // Pago, ou boleto a prazo B2B liberado para separação (boleto-release.ts).
  if (!canFulfillOrder(order) && target !== "cancelled") return "Pedido ainda não está pago.";

  return null;
}

/** Boleto a prazo B2B liberado para separação e ainda a receber. */
export function isUnpaidReleasedBoleto(order: StageOrder): boolean {
  return !PAID.includes(String(order.status ?? "")) && isB2BBoleto(order) && canFulfillOrder(order);
}

/**
 * Travas A MAIS do lote: só pedido pago ou boleto liberado, nunca cancelado, nunca quem já saiu e nada de repetir a etapa
 * (repetir poderia disparar um e-mail que ninguém pediu). Texto curto, agrupado na confirmação e no relatório.
 */
export function batchSkipReason(order: StageOrder, target: string): string | null {
  const status = String(order.status ?? "");
  const stage = String(order.fulfillmentStatus ?? "");

  if (!BATCH_STAGES.some((item) => item.key === target)) return "etapa não permitida em lote";
  if (CANCELLED.includes(status) || stage === "cancelled") return "cancelado";

  // Boleto a prazo B2B já liberado entra mesmo sem pagamento (Luis, 28/11): é faturado e pago no vencimento.
  if (!PAID.includes(status) && !isUnpaidReleasedBoleto(order)) return "não pago";

  if (stage === "shipped" || stage === "completed" || stage === "delivered") return "já enviado ou concluído";
  if (stage === target) return "já nesta etapa";

  return stageChangeError(order, target);
}
