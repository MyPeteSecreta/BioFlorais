/**
 * PREMIAÇÃO DA CRIADORA QUANDO O COMBO VENCE O CUPOM (COM-2607, Mestre 26/12/2026). Chave PRÓPRIA, DESLIGADA.
 *
 * A cliente digitou o cupom da criadora, mas o combo saiu mais barato e o cupom saiu do pedido (156b6aa já guarda o código
 * digitado e o motivo em comboVsCoupon.creatorIdentified). Com a chave ligada, o aviso "pedido criado" vai à Academia:
 *  - SEM o bloco `partner` (o desconto da criadora não entrou) e com partnerDiscountCents = 0;
 *  - COM o bloco `creatorWhenComboWins` no formato da Academia (06_CONSTRUCAO_ACADEMIA_PORTAL\ACADEMIA_DOIS_CAMINHOS_26_12.md,
 *    seção 3; academia combo-won-commission.ts, 9573896) e `paidProductsCents` = subtotal − promoção (combo) − cupom comercial:
 *    produtos pagos, SEM frete (a base dos 20%).
 *  - Depois, "pago", "cancelado" e "devolvido" saem como hoje (confirm-paid.ts reconhece o pedido por este aviso).
 * Um pedido, uma premiação: com cupom aplicado vale o caminho normal (`partner`) e este bloco nunca é montado.
 * Só manda quando a Bio achou a criadora (ou a consulta falhou e a Academia procura pelo código): código inexistente não vira
 * aviso (a Academia recusaria e o aviso ficaria preso na fila).
 * 27/12: liga junto com o cupom único (BIO_CUPOM_UNICO_ON, single-coupon-switch.ts), nunca separada: comparar sem premiar
 * deixava a criadora sem ganhar.
 */

import { cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";

/** Liga com a chave única BIO_CUPOM_UNICO_ON=1 (só DEPOIS de ligar a ACADEMIA_COMISSAO_COMBO_ON=1 na Academia). */
export function premiacaoComboOn(env: Record<string, string | undefined> = process.env): boolean {
  return cupomUnicoOn(env);
}

/*
 * ------------------------------------------------------------------------------------------------------------------
 * CRIADORA QUANDO O CUPOM DA LOJA VENCE O DELA — CASO ISOLADO, O LUIS AINDA VAI CONFIRMAR ANTES DE LIGAR.
 * COM-2607 fala do combo; aqui segue a mesma regra da Secreta: a criadora ganha 20% dos produtos pagos.
 * Para desligar SÓ este caso, sem mexer no resto: BIO_CRIADORA_LOJA_VENCE_OFF=1 na Vercel (ou false na linha abaixo).
 * Desligado, o pedido continua guardando a criadora (storeCouponWon: true), mas nada vai à Academia.
 * ------------------------------------------------------------------------------------------------------------------
 */
export const CRIADORA_GANHA_QUANDO_LOJA_VENCE = true;

export function criadoraGanhaQuandoLojaVence(env: Record<string, string | undefined> = process.env): boolean {
  return CRIADORA_GANHA_QUANDO_LOJA_VENCE && env["BIO_CRIADORA_LOJA_VENCE_OFF"] !== "1";
}

export const COMBO_WON_REASONS = ["COMBO_MENOR_VALOR", "EMPATE_VALE_COMBO", "SEM_CEP_VALE_COMBO", "CUPOM_RECUSADO"] as const;

export type ComboWonCommercial = {
  subtotalCents: number;
  /** Combos/ofertas + promoção (o mesmo número que vai em commercial.promotionDiscountCents). */
  promotionDiscountCents: number;
  commercialCouponDiscountCents: number;
  shippingCents: number;
};

export type CreatorWhenComboWins = {
  typedCode: string;
  reason: (typeof COMBO_WON_REASONS)[number];
  found: boolean;
  code: string | null;
  partnerId: string | null;
  partnerCouponId: string | null;
  discountApplied: false;
  commissionPaid: false;
  paidProductsCents: number;
};

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Produtos pagos, sem frete: a mesma conta da Academia (productsPaidCents). */
export const paidProductsCentsOf = (c: ComboWonCommercial) =>
  c.subtotalCents - c.promotionDiscountCents - c.commercialCouponDiscountCents;

/** Monta o bloco a partir do registro do pedido (creatorRecordWhenComboWins). null = não manda. */
export function creatorWhenComboWinsBlock(creator: Record<string, unknown> | null | undefined, commercial: ComboWonCommercial): CreatorWhenComboWins | null {
  if (!creator) return null;

  const typedCode = text(creator["typedCode"])?.slice(0, 60);
  const reason = COMBO_WON_REASONS.find((item) => item === creator["reason"]);
  const found = creator["found"] === true;
  const paidProductsCents = paidProductsCentsOf(commercial);

  if (!typedCode || !reason) return null;
  if (!found && creator["lookupFailed"] !== true) return null;
  if (!Number.isInteger(paidProductsCents) || paidProductsCents <= 0) return null;

  return {
    typedCode,
    reason,
    found,
    code: text(creator["code"]),
    partnerId: text(creator["partnerId"]),
    partnerCouponId: text(creator["partnerCouponId"]),
    discountApplied: false,
    commissionPaid: false,
    paidProductsCents,
  };
}

/**
 * Aviso "pedido criado" com o bloco (null = chave desligada, cupom aplicado ou nada a mandar).
 * `partnerApplied` = o cupom da criadora entrou no pedido: aí vale o caminho normal, nunca os dois.
 */
export function comboWonOrderCreatedPayload(input: {
  orderId: string;
  creator: Record<string, unknown> | null | undefined;
  partnerApplied: boolean;
  commercial: ComboWonCommercial;
  orderCreatedAt: string;
  env?: Record<string, string | undefined>;
}) {
  if (!premiacaoComboOn(input.env)) return null;
  if (input.partnerApplied) return null;
  if (input.creator?.["storeCouponWon"] === true && !criadoraGanhaQuandoLojaVence(input.env)) return null;

  const block = creatorWhenComboWinsBlock(input.creator, input.commercial);
  if (!block) return null;

  const { subtotalCents, promotionDiscountCents, commercialCouponDiscountCents, shippingCents } = input.commercial;

  return {
    schemaVersion: 1 as const,
    eventId: `bio-florais:${input.orderId}:order_created`,
    eventType: "order_created" as const,
    brand: "bio-florais" as const,
    externalOrderId: input.orderId,
    commercial: {
      currency: "BRL" as const,
      subtotalCents,
      promotionDiscountCents,
      commercialCouponDiscountCents,
      partnerDiscountCents: 0,
      shippingCents,
      totalCents: subtotalCents - promotionDiscountCents - commercialCouponDiscountCents + shippingCents,
    },
    creatorWhenComboWins: block,
    orderCreatedAt: input.orderCreatedAt,
  };
}

/** O aviso "pedido criado" gravado é de combo vencedor? Devolve o id do cupom (pode ser null) para os avisos seguintes. */
export function comboWonFromOrderCreated(payload: unknown): { partnerCouponId: string | null } | null {
  if (!payload || typeof payload !== "object") return null;
  const block = (payload as Record<string, unknown>)["creatorWhenComboWins"];
  if (!block || typeof block !== "object") return null;

  return { partnerCouponId: text((block as Record<string, unknown>)["partnerCouponId"]) };
}
