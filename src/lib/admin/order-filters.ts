/**
 * Filtros e mudança em lote da tela /admin/pedidos (item 40, 13/11). Funções puras (testáveis sem banco).
 *  - Pagamento: Todos / Só pagos / Só não pagos. "Pago" = status pago OU boleto a prazo B2B liberado para separação (já está numa etapa
 *    de separação), igual à regra da expedição (canFulfillOrder). Cancelado só aparece em "Todos".
 *  - Etapa (só dentro dos pagos): as etapas que já existem.
 *  - Lote: só as etapas que a tela individual muda pela MESMA rota (PATCH /api/admin/orders/<id>/fulfillment). "Enviado" pede código de
 *    rastreio e fica na tela de cada pedido; "Cancelado" não vai em lote.
 */

export type PaymentFilter = "todos" | "pagos" | "nao-pagos";

export const PAYMENT_FILTERS: ReadonlyArray<{ key: PaymentFilter; label: string }> = [
  { key: "todos", label: "Todos" },
  { key: "pagos", label: "Só pagos" },
  { key: "nao-pagos", label: "Só não pagos" },
];

export const STAGE_FILTERS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "paid_to_prepare", label: "A preparar" },
  { key: "separating", label: "Em separação" },
  { key: "ready_to_ship", label: "Pronto para envio" },
  { key: "shipped", label: "Enviado" },
  { key: "completed", label: "Concluído" },
];

/** Etapas para "Mover para etapa X" em lote (as mesmas que a tela individual muda pela rota de etapa). */
export const BATCH_STAGES: ReadonlyArray<{ key: string; label: string }> = STAGE_FILTERS.filter((stage) =>
  ["paid_to_prepare", "separating", "ready_to_ship"].includes(stage.key)
);

const PAID_STATUSES = ["paid", "approved"];
const FULFILLMENT_STAGES = ["paid_to_prepare", "separating", "ready_to_ship", "shipped", "completed"];
const CANCELLED = ["cancelled", "canceled"];

export type FilterableOrder = { status: string; fulfillmentStatus: string | null };

export function isPaidOrReleased(order: FilterableOrder): boolean {
  if (CANCELLED.includes(order.status)) return false;

  return PAID_STATUSES.includes(order.status) || FULFILLMENT_STAGES.includes(String(order.fulfillmentStatus ?? ""));
}

export function parsePaymentFilter(raw: unknown): PaymentFilter {
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? "");

  return value === "pagos" || value === "nao-pagos" ? value : "todos";
}

export function parseStageFilter(raw: unknown): string | null {
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? "");

  return STAGE_FILTERS.some((stage) => stage.key === value) ? value : null;
}

export function filterOrders<T extends FilterableOrder>(rows: T[], payment: PaymentFilter, stage: string | null): T[] {
  if (payment === "todos") return rows;

  if (payment === "nao-pagos") {
    return rows.filter((order) => !isPaidOrReleased(order) && !CANCELLED.includes(order.status));
  }

  const paid = rows.filter(isPaidOrReleased);

  return stage ? paid.filter((order) => order.fulfillmentStatus === stage) : paid;
}

/** Link dos filtros (mantém o filtro de cliente). */
export function ordersFilterHref(input: { payment: PaymentFilter; stage?: string | null; cliente?: string }): string {
  const params = new URLSearchParams();

  if (input.cliente) params.set("cliente", input.cliente);
  if (input.payment !== "todos") params.set("pagamento", input.payment);
  if (input.payment === "pagos" && input.stage) params.set("etapa", input.stage);

  const query = params.toString();

  return query ? `/admin/pedidos?${query}` : "/admin/pedidos";
}

/** Máximo de pedidos por troca em lote. */
export const BATCH_LIMIT = 500;

/** Conferência do lote (src/lib/admin/order-batch.ts): o que muda, o que fica e quantos e-mails saem. */
export type BatchPlan = {
  move: string[];
  skipped: Array<{ id: string; reason: string }>;
  emails: number;
  /** Quais avisos saem ("pedido em separação", "pagamento confirmado", "pedido recebido"). */
  notices: string[];
  /** Dos que mudam, quantos são boleto a prazo ainda não pago. */
  boletos: number;
  mailConfigured: boolean;
};

const orders = (count: number) => (count === 1 ? "1 pedido" : `${count} pedidos`);

/** "2: não pago; 1: já nesta etapa" → motivos agrupados dos pedidos que ficam como estão. */
export function skippedSummary(skipped: BatchPlan["skipped"]): string {
  const counts = new Map<string, number>();
  for (const item of skipped) counts.set(item.reason, (counts.get(item.reason) ?? 0) + 1);

  return Array.from(counts, ([reason, count]) => `${count}: ${reason}`).join("; ");
}

/** Pergunta de confirmação: quantos pedidos mudam, e-mail ao cliente, Omie e o que fica de fora. */
export function batchConfirmText(stage: { key: string; label: string }, plan: BatchPlan): string {
  const notice = plan.notices.map((item) => `"${item}"`).join(" e ");
  const email = !plan.mailConfigured
    ? "nenhum (o envio de e-mail não está configurado)."
    : plan.emails === 0
      ? "nenhum."
      : `SIM, ${plan.emails === 1 ? "1 cliente vai receber" : `${plan.emails} e-mails vão sair, com`} o aviso ${notice}.`;
  const lines = [`Mover ${orders(plan.move.length)} para ${stage.label}?`, "", `E-mail ao cliente: ${email}`, "Omie: nada é enviado por esta troca."];

  if (plan.boletos) {
    const count = plan.boletos === 1 ? "1 boleto a prazo ainda não pago" : `${plan.boletos} boletos a prazo ainda não pagos`;
    lines.push(`Inclui ${count}: segue para a Omie normalmente, é faturado e pago no vencimento.`);
  }

  if (plan.skipped.length) lines.push("", `Ficam como estão (${plan.skipped.length}): ${skippedSummary(plan.skipped)}.`);

  return lines.join("\n");
}

/** Texto do relatório do lote. */
export function batchReport(label: string, total: number, failures: Array<{ number: string; error: string }>): string {
  const ok = total - failures.length;
  const head = `${ok} de ${total} ${total === 1 ? "pedido movido" : "pedidos movidos"} para ${label}.`;

  return failures.length ? `${head} Não foram: ${failures.map((failure) => `#${failure.number} (${failure.error})`).join("; ")}.` : head;
}
