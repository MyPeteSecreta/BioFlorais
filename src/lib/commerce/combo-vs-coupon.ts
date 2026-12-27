/**
 * CUPOM × COMBO (Luis, V4.3 item 8 + complemento, 25/12/2026; REGISTRO COM-011 a COM-014).
 *  - Combos novos (V4.2) e cupons NÃO somam. O SERVIDOR compara e vale o MENOR valor final pago:
 *      A) com o combo (frete econômico grátis próprio, sem cupom);
 *      B) com o cupom sobre os produtos avulsos (sem os combos V4.2; os kits que já existem continuam com a regra deles).
 *    Cada lado com o seu frete, o Pix (se for o pagamento) e os outros itens da sacola. Empate: fica o combo.
 *  - Fora dos combos V4.2 nada muda (cupom de hoje, campanha, kits). B2B não usa este arquivo.
 *  - A tela usa ESTA MESMA conta (checkout) e o pedido refaz no servidor (orders/create).
 *  - Criadora UGC: continua identificada quando o combo vence (sem desconto do cupom). A comissão desse caso NÃO está escrita:
 *    nada é calculado nem enviado à Academia; o pedido marca "comissão pendente de regra" para a Mestre.
 *  - Chave DESLIGADA: vale o de antes (combo descarta o cupom). Liga só pela chave única BIO_CUPOM_UNICO_ON (27/12), junto com
 *    a premiação da criadora e o limite de um cupom por pedido (single-coupon.ts).
 */

import { COMBOS_V42_ON, findComboV42 } from "@/lib/commerce/combos-v42";
import { cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";
import { decideCampaignCoupons, type CouponRule } from "@/lib/campaign/esquenta-black";
import { computeB2CShipping, freeShippingBaseCents } from "@/lib/checkout/shipping-b2c";
import { pixDiscountCents } from "@/lib/checkout/benefits";

/** Comparação cupom × combo: só com a chave única do cupom único. */
export function cupomXComboOn(env: Record<string, string | undefined> = process.env): boolean {
  return COMBOS_V42_ON && cupomUnicoOn(env);
}

/** Texto fixo aprovado (complemento V4.3, item 1): nos combos, no campo de cupom e no resultado. */
export const COMBO_COUPON_FIXED_TEXT = "Combos e cupons não são cumulativos. Sempre que possível, aplicamos a melhor condição para você.";

/** Antes do CEP (V4.3 item 8). */
export const COMBO_COUPON_NEEDS_CEP_TEXT = "A comparação final entre combo e cupom depende do frete. Informe o CEP para ver o menor valor.";

/** As ofertas sem os combos V4.2 (o lado do cupom). Kits que já existem ficam. */
export function withoutComboV42<T extends { code: string }>(offers: readonly T[]): T[] {
  return offers.filter((offer) => !findComboV42(offer.code));
}

export type ScenarioInput = {
  /** Base do frete grátis: bruto e promoção (a mesma conta de hoje). */
  grossSubtotalCents: number;
  promotionDiscountCents: number;
  comboFreeShipping: boolean;
  /** Base dos cupons (a mesma de decideCampaignCoupons). */
  siteSubtotalCents: number;
  siteOfferDiscountCents: number;
  campaignSubtotalCents: number | null;
  campaignOfferDiscountCents: number | null;
  commercial: CouponRule | null;
  partnerDiscountPercent: number | null;
  /** Sem frete escolhido (antes do CEP): null. */
  shipping: { optionCostCents: number; cheapestCostCents: number; uf: string | null } | null;
  paymentMethod: string | null | undefined;
};

export type ScenarioTotals = {
  merchandiseCents: number;
  commercialCouponCents: number;
  partnerCouponCents: number;
  shippingCents: number | null;
  pixCents: number;
  /** null enquanto não há frete. */
  totalCents: number | null;
};

/** Valor final pago de um lado: produtos (com ofertas e cupons) − Pix + frete. */
export function scenarioTotals(input: ScenarioInput): ScenarioTotals {
  const coupons = decideCampaignCoupons({
    siteSubtotalCents: input.siteSubtotalCents,
    siteOfferDiscountCents: input.siteOfferDiscountCents,
    campaignSubtotalCents: input.campaignSubtotalCents,
    campaignOfferDiscountCents: input.campaignOfferDiscountCents,
    commercial: input.commercial,
    partnerDiscountPercent: input.partnerDiscountPercent,
  });
  const merchandiseCents = Math.max(0, coupons.merchandiseCents);
  const pixCents = String(input.paymentMethod ?? "").toLowerCase() === "pix" ? pixDiscountCents(merchandiseCents) : 0;
  const shippingCents = input.shipping
    ? computeB2CShipping({
        subtotalCents: freeShippingBaseCents(input.grossSubtotalCents, input.promotionDiscountCents, input.comboFreeShipping),
        optionCostCents: input.shipping.optionCostCents,
        cheapestCostCents: input.shipping.cheapestCostCents,
        uf: input.shipping.uf as Parameters<typeof computeB2CShipping>[0]["uf"],
      }).customerCents
    : null;

  return {
    merchandiseCents,
    commercialCouponCents: input.commercial ? coupons.commercialCouponCents : 0,
    partnerCouponCents: input.partnerDiscountPercent ? coupons.partnerCouponCents : 0,
    shippingCents,
    pixCents,
    totalCents: shippingCents === null ? null : Math.max(0, merchandiseCents - pixCents + shippingCents),
  };
}

export type ComboVsCouponDecision =
  | { status: "needs-shipping"; winner: "combo" }
  | { status: "decided"; winner: "combo" | "coupon"; comboTotalCents: number; couponTotalCents: number; differenceCents: number };

/** Vale o menor valor final. Empate = combo (não tira o que a cliente escolheu). Sem frete = combo até o CEP. */
export function decideComboVsCoupon(combo: ScenarioTotals, coupon: ScenarioTotals): ComboVsCouponDecision {
  if (combo.totalCents === null || coupon.totalCents === null) return { status: "needs-shipping", winner: "combo" };

  const winner = coupon.totalCents < combo.totalCents ? "coupon" : "combo";

  return {
    status: "decided",
    winner,
    comboTotalCents: combo.totalCents,
    couponTotalCents: coupon.totalCents,
    differenceCents: Math.abs(combo.totalCents - coupon.totalCents),
  };
}

/** R$ 9,01 (sempre com espaço comum, para o texto ficar igual ao aprovado). */
export const brl = (cents: number) =>
  `R$ ${(Math.max(0, cents) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const joinPt = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`);

/**
 * Textos EXATOS do complemento V4.3, com os valores do pedido. Sempre com título + linhas (não depende de cor).
 * percents = percentuais dos combos aplicados; freeShipping = o combo dá frete econômico grátis.
 */
export function comboVsCouponMessage(decision: ComboVsCouponDecision, percents: number[], freeShipping: boolean): { title: string; lines: string[] } {
  if (decision.status === "needs-shipping") return { title: COMBO_COUPON_NEEDS_CEP_TEXT, lines: [COMBO_COUPON_FIXED_TEXT] };

  if (decision.winner === "combo") {
    const unique = [...new Set(percents)].sort((a, b) => a - b).map((p) => `${p}%`);
    const benefit = unique.length > 1 ? `Seus combos incluem descontos de ${joinPt(unique)}` : `Seu combo inclui desconto de ${unique[0] ?? "0%"}`;
    const lines = [`${benefit}${freeShipping ? " e frete econômico grátis" : ""}.`];

    lines.push(
      decision.differenceCents > 0
        ? `Com o cupom informado, sua compra ficaria ${brl(decision.differenceCents)} mais cara.`
        : "Com o cupom informado, sua compra ficaria com o mesmo valor.",
      "Mantivemos o menor valor para você.",
      COMBO_COUPON_FIXED_TEXT
    );

    return { title: "Você já está aproveitando a melhor oferta!", lines };
  }

  return {
    title: "Encontramos uma oferta melhor para você!",
    lines: [
      `Seu cupom oferece uma economia adicional de ${brl(decision.differenceCents)}.`,
      `Valor anterior com o combo ${brl(decision.comboTotalCents)}`,
      `Novo total com seu cupom ${brl(decision.couponTotalCents)}`,
      "Aplicamos a condição mais vantajosa para você.",
      COMBO_COUPON_FIXED_TEXT,
    ],
  };
}

/** Por que o cupom da criadora saiu do pedido (para a Academia). */
export type CreatorDropReason = "COMBO_MENOR_VALOR" | "EMPATE_VALE_COMBO" | "SEM_CEP_VALE_COMBO" | "CUPOM_RECUSADO";

export function creatorDropReason(decision: ComboVsCouponDecision | null, couponRefused: string | null): CreatorDropReason {
  if (!decision) return "CUPOM_RECUSADO";
  if (decision.status === "needs-shipping") return couponRefused ? "CUPOM_RECUSADO" : "SEM_CEP_VALE_COMBO";
  return decision.differenceCents === 0 ? "EMPATE_VALE_COMBO" : "COMBO_MENOR_VALOR";
}

/**
 * Combo venceu e a cliente digitou cupom de criadora (COM-014/022/2606, 26/12): o pedido guarda o código DIGITADO e o
 * motivo para a Academia, mesmo quando o código não é achado. A criadora fica identificada; a comissão NÃO é paga aqui
 * (COM-2604 sem decisão do Luis): commission fica "PENDENTE_REGRA_MESTRE" e commissionPaid false.
 */
export function creatorRecordWhenComboWins(input: {
  typedCode: string | null | undefined;
  partner: { code: string; partnerId: unknown; partnerCouponId: unknown } | null;
  lookupFailed: boolean;
  decision: ComboVsCouponDecision | null;
  couponRefused: string | null;
}): Record<string, unknown> | null {
  const typedCode = String(input.typedCode ?? "").trim().slice(0, 60);
  if (!typedCode) return null;

  return {
    typedCode,
    reason: creatorDropReason(input.decision, input.couponRefused),
    found: Boolean(input.partner),
    lookupFailed: input.lookupFailed,
    code: input.partner?.code ?? null,
    partnerId: input.partner?.partnerId ?? null,
    partnerCouponId: input.partner?.partnerCouponId ?? null,
    discountApplied: false,
    commission: "PENDENTE_REGRA_MESTRE",
    commissionPaid: false,
    forAcademia: true,
  };
}
