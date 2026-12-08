/** Baixa manual de pagamento recebido fora do site: canais e regra do botão (puro; pode ir para o navegador). Regras em manual-pix.ts. */

/** Como o dinheiro chegou (fora do site). */
export const MANUAL_CHANNELS = [
  { key: "pix", label: "Pix direto na conta" },
  { key: "link_mp", label: "Link de pagamento do Mercado Pago" },
  { key: "transferencia", label: "Transferência (TED/DOC)" },
  { key: "outro", label: "Outro" },
] as const;

export type ManualChannel = (typeof MANUAL_CHANNELS)[number]["key"];

/** Status em que a baixa é aceita. */
export const MANUAL_PAYABLE_STATUSES = ["pending", "checkout_pending"];

/** O botão aparece neste pedido? (mesma regra da rota) */
export function manualPaymentAllowed(order: { status: string; paymentMethod?: string | null }): boolean {
  return MANUAL_PAYABLE_STATUSES.includes(order.status) && String(order.paymentMethod ?? "") !== "boleto";
}

/** Canal sugerido pela forma do pedido: Pix → Pix direto; cartão → link do Mercado Pago. */
export function defaultChannel(paymentMethod: string | null | undefined): ManualChannel {
  return paymentMethod === "card" || paymentMethod === "credit_card" ? "link_mp" : "pix";
}
