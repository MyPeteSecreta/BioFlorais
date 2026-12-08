/**
 * Filtros e mudança em lote da tela /admin/pedidos (item 40, 13/11). Funções puras (testáveis sem banco).
 *  - Pagamento: Todos / Só pagos / Boleto a prazo (a receber) / Só não pagos. Cancelado só aparece em "Todos".
 *    "Pago" = SÓ status pago/aprovado (item 103, Luis 07/12). O boleto a prazo B2B liberado para separação (status 'pending' +
 *    etapa de separação, boleto-release.ts) NÃO é pago: fica em "Boleto a prazo (a receber)" (e em "Só não pagos"), com a etiqueta
 *    "A receber". A liberação para separação, a Central/Omie e o lote seguem a regra de canFulfillOrder (nada muda lá).
 *  - 08/12 (#C22E9091): "Cartão não concluído" = pedidos de cartão que não passaram (status checkout_pending). Ficam FORA dos outros
 *    filtros (não são operação), mas aparecem aqui para achar o pedido e dar baixa de pagamento recebido fora do site.
 *  - Etapa (nos pagos e nos boletos a receber): as etapas que já existem.
 *  - Item 102 (07/12): filtro e cliente ficam no endereço; "Ver pedido" leva a lista em ?de=... e o "Voltar" da página do pedido
 *    volta para ela (ordersBackHref só remonta parâmetros conhecidos, nunca um endereço solto).
 *  - Lote: só as etapas que a tela individual muda pela MESMA rota (PATCH /api/admin/orders/<id>/fulfillment). "Enviado" pede código de
 *    rastreio e fica na tela de cada pedido; "Cancelado" não vai em lote.
 */

export type PaymentFilter = "todos" | "pagos" | "a-receber" | "nao-pagos" | "cartao-pendente";

export const PAYMENT_FILTERS: ReadonlyArray<{ key: PaymentFilter; label: string }> = [
  { key: "todos", label: "Todos" },
  { key: "pagos", label: "Só pagos" },
  { key: "a-receber", label: "Boleto a prazo (a receber)" },
  { key: "nao-pagos", label: "Só não pagos" },
  { key: "cartao-pendente", label: "Cartão não concluído" },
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
const CANCELLED = ["cancelled", "canceled"];
const CARD_NOT_DONE = "checkout_pending";

export type FilterableOrder = {
  status: string;
  fulfillmentStatus: string | null;
  paymentMethod?: string | null;
  b2bOfferId?: string | null;
};

/** Pago de verdade: status pago/aprovado (Pix, cartão, boleto quitado). */
export function isPaidOrder(order: FilterableOrder): boolean {
  return PAID_STATUSES.includes(order.status);
}

/** Boleto a prazo B2B ainda não quitado (status 'pending'), liberado ou não para separação: o contas a receber. */
export function isBoletoReceivable(order: FilterableOrder): boolean {
  if (CANCELLED.includes(order.status) || CANCELLED.includes(String(order.fulfillmentStatus ?? ""))) return false;

  return order.status === "pending" && Boolean(order.b2bOfferId) && order.paymentMethod === "boleto";
}

/** O filtro aceita etapa (pagos e boletos a receber). */
export function filterHasStage(payment: PaymentFilter): boolean {
  return payment === "pagos" || payment === "a-receber";
}

export function parsePaymentFilter(raw: unknown): PaymentFilter {
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? "");

  return value === "pagos" || value === "a-receber" || value === "nao-pagos" || value === "cartao-pendente" ? value : "todos";
}

/** ?cliente=<e-mail> (aba "Clientes do site (B2C)" do B2B): minúsculo, sem espaços nas pontas, até 254 letras. */
export function parseClienteFilter(raw: unknown): string {
  return String(Array.isArray(raw) ? raw[0] : raw ?? "").trim().toLowerCase().slice(0, 254);
}

export function parseStageFilter(raw: unknown): string | null {
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? "");

  return STAGE_FILTERS.some((stage) => stage.key === value) ? value : null;
}

export function filterOrders<T extends FilterableOrder>(allRows: T[], payment: PaymentFilter, stage: string | null): T[] {
  if (payment === "cartao-pendente") return allRows.filter((order) => order.status === CARD_NOT_DONE);

  const rows = allRows.filter((order) => order.status !== CARD_NOT_DONE);

  if (payment === "todos") return rows;

  if (payment === "nao-pagos") {
    return rows.filter((order) => !isPaidOrder(order) && !CANCELLED.includes(order.status));
  }

  const picked = rows.filter(payment === "pagos" ? isPaidOrder : isBoletoReceivable);

  return stage ? picked.filter((order) => order.fulfillmentStatus === stage) : picked;
}

/** Link dos filtros (mantém o filtro de cliente). */
export function ordersFilterHref(input: { payment: PaymentFilter; stage?: string | null; cliente?: string }): string {
  const params = new URLSearchParams();

  if (input.cliente) params.set("cliente", input.cliente);
  if (input.payment !== "todos") params.set("pagamento", input.payment);
  if (filterHasStage(input.payment) && input.stage) params.set("etapa", input.stage);

  const query = params.toString();

  return query ? `/admin/pedidos?${query}` : "/admin/pedidos";
}

/** Item 102: link "Ver pedido" que leva junto a lista de onde veio (?de=<filtros da lista>). */
export function orderDetailHref(orderId: string, listHref: string): string {
  const base = `/admin/pedidos/${encodeURIComponent(orderId)}`;
  const query = listHref.includes("?") ? listHref.slice(listHref.indexOf("?") + 1) : "";

  return query ? `${base}?de=${encodeURIComponent(query)}` : base;
}

/** Item 102: "Voltar aos pedidos" da página do pedido, a partir do ?de=. Só remonta filtros conhecidos (nada de endereço solto). */
export function ordersBackHref(raw: unknown): string {
  const value = String(Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 600);
  const params = new URLSearchParams(value.startsWith("?") ? value.slice(1) : value);
  const payment = parsePaymentFilter(params.get("pagamento"));

  return ordersFilterHref({
    payment,
    stage: filterHasStage(payment) ? parseStageFilter(params.get("etapa")) : null,
    cliente: parseClienteFilter(params.get("cliente")),
  });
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
