/**
 * Base do prêmio da criadora que volta numa devolução TOTAL (item 3, 08/12): produtos − descontos (oferta, promoção,
 * cupom comercial e cupom da criadora). O frete nunca entra; o desconto do Pix também não (é o mesmo cálculo do
 * "order_created" em src/app/api/orders/create/route.ts). Função pura, testável sem banco.
 */
export type PartnerRefundBaseOrder = {
  subtotalCents: number;
  offerDiscountCents?: number | null;
  promotionDiscountCents?: number | null;
  couponDiscountCents?: number | null;
  partnerCouponDiscountCents?: number | null;
};

export function partnerRefundBaseCents(order: PartnerRefundBaseOrder): number {
  const discounts =
    (order.offerDiscountCents ?? 0) +
    (order.promotionDiscountCents ?? 0) +
    (order.couponDiscountCents ?? 0) +
    (order.partnerCouponDiscountCents ?? 0);

  return Math.max(0, Math.round(order.subtotalCents - discounts));
}

/** Id da ocorrência: limpo e curto (vai no eventId; a mesma ocorrência nunca duplica). Vazio = não manda. */
export function partnerRefundOccurrenceId(value: string): string {
  return value.trim().slice(0, 120);
}
