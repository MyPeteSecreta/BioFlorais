/**
 * CUPOM ÚNICO POR PEDIDO (B2C; Luis, 27/12/2026: REGISTRO COM-2703, com COM-011 a 014 e COM-2607).
 *  - UM cupom por pedido, escolhido pela CLIENTE: vale o último que ela aplicou, com aviso da troca. O sistema nunca compara
 *    um cupom com outro, não sugere e não troca em silêncio.
 *  - Combo não é cupom: com combo V4.2 na sacola vale o MENOR valor final (produtos − Pix + frete) entre a compra com o combo
 *    (e o frete econômico grátis dele) e a compra com o cupom aplicado, SEM os combos V4.2 (os kits antigos continuam somando).
 *    Empate: fica o combo. Com combo e sem CEP: fica o combo até o frete aparecer.
 *  - Dois códigos juntos (rascunho antigo ou página antiga): a tela pede para a cliente escolher e o servidor recusa.
 *  - A tela (checkout) e o servidor (orders/create) usam ESTA conta. A tela não lê variável: a cotação (/api/cart/quote) manda
 *    singleCoupon: true, então tela e servidor nunca discordam sobre a chave.
 *  - Comissão só com o cupom da criadora aplicado no pedido; se o combo vence esse cupom, combo-won.ts avisa a Academia.
 *  - UMA chave só liga tudo: comparação, premiação da criadora e limite de um cupom. B2B não usa este arquivo.
 */

import type { CouponRule } from "@/lib/campaign/esquenta-black";
import {
  brl,
  COMBO_COUPON_FIXED_TEXT,
  comboVsCouponMessage,
  creatorRecordWhenComboWins,
  decideComboVsCoupon,
  scenarioTotals,
  type ComboVsCouponDecision,
  type ScenarioInput,
  type ScenarioTotals,
} from "@/lib/commerce/combo-vs-coupon";
import type { PartnerLookup } from "@/lib/partners/coupon-lookup";

export const ONE_COUPON_TEXT = "Vale um cupom por pedido.";
export const ONE_COUPON_HELP_TEXT = "Vale um cupom por pedido. Se você aplicar outro, ele entra no lugar do anterior.";

export type CouponSide = "none" | "partner" | "commercial";

export type SingleCouponDecision = {
  winner: CouponSide;
  combo: boolean;
  none: ScenarioTotals;
  /** Qual cupom a cliente aplicou (null = nenhum válido, ou dois à espera da escolha dela). */
  side: "partner" | "commercial" | null;
  /** O total com esse cupom. */
  coupon: ScenarioTotals | null;
  /** Combo × cupom aplicado, no formato dos textos aprovados (COM-013). */
  versusCombo: ComboVsCouponDecision | null;
};

/** Um cupom só: a única comparação é com o combo V4.2 da sacola. */
export function decideSingleCoupon(input: {
  none: ScenarioTotals;
  applied: { side: "partner" | "commercial"; totals: ScenarioTotals } | null;
  /** Há combo V4.2 na sacola? */
  combo: boolean;
}): SingleCouponDecision {
  const { none, applied, combo } = input;
  const versusCombo = combo && applied ? decideComboVsCoupon(none, applied.totals) : null;
  // Sem combo não há o que comparar: vale o cupom que a cliente aplicou.
  const winner: CouponSide = !applied ? "none" : !versusCombo || versusCombo.winner === "coupon" ? applied.side : "none";

  return { winner, combo, none, side: applied?.side ?? null, coupon: applied?.totals ?? null, versusCombo };
}

/** O total do lado que vale. */
export const winnerTotals = (decision: SingleCouponDecision): ScenarioTotals =>
  (decision.winner === "none" ? null : decision.coupon) ?? decision.none;

/** Combo × cupom aplicado, explicado. null = nada a explicar (sem combo ou sem cupom). */
export function singleCouponMessage(
  decision: SingleCouponDecision,
  codes: { partner: string | null; commercial: string | null },
  combo: { percents: number[]; freeShipping: boolean }
): { title: string; lines: string[] } | null {
  if (!decision.versusCombo) return null;

  const creatorKept = decision.side === "partner" && codes.partner && decision.winner === "none" ? [`A indicação ${codes.partner} continua registrada no seu pedido.`] : [];
  const message = comboVsCouponMessage(decision.versusCombo, combo.percents, combo.freeShipping);

  return { title: message.title, lines: [...message.lines.filter((line) => line !== COMBO_COUPON_FIXED_TEXT), ...creatorKept, COMBO_COUPON_FIXED_TEXT] };
}

/** Aviso da troca. null = não havia outro cupom (ou é o mesmo código). */
export function couponSwapMessage(previous: (string | null | undefined)[], next: string): string | null {
  const out = previous.filter((code): code is string => Boolean(code) && code !== next);

  return out.length ? `Trocamos o cupom ${out.join(" e o ")} pelo ${next}. ${ONE_COUPON_TEXT}` : null;
}

/** Dois cupons guardados de antes: a cliente escolhe, o sistema não. */
export const chooseCouponMessage = (first: string, second: string) =>
  `${ONE_COUPON_TEXT} Escolha qual você quer usar: ${first} ou ${second}.`;

/** Dois códigos no mesmo pedido: o servidor não sabe qual foi o último e não escolhe. null = pode seguir. */
export function refuseTwoCoupons(commercialCode: unknown, partnerCode: unknown) {
  const filled = (code: unknown) => typeof code === "string" && code.trim() !== "";

  return filled(commercialCode) && filled(partnerCode)
    ? { code: "ONE_COUPON", error: `${ONE_COUPON_TEXT} Remova um dos dois cupons e toque de novo no botão para continuar.` }
    : null;
}

/**
 * Cupom que entra sozinho por link (GPT10 de /para/* ou o da criadora): só com a sacola sem NENHUM cupom aplicado, digitado
 * ou saldo. Se os dois links foram abertos, vale o último. As datas são ISO; null = esse link não está à espera.
 */
export function linkCouponAllowed(input: { mine: string; other: string | null; applied: boolean; typed: boolean; storeCredit: boolean }): boolean {
  if (input.applied || input.typed || input.storeCredit) return false;

  return input.other === null || Date.parse(input.mine) >= Date.parse(input.other);
}

type QuoteSide = {
  offerDiscountCents: number;
  totalCents: number;
  siteTotalCents?: number;
  comboFreeShipping?: boolean;
};

export type SingleCouponQuote = QuoteSide & {
  singleCoupon?: boolean;
  grossSubtotalCents: number;
  promotionDiscountCents: number;
  campaign?: unknown;
  /** A mesma sacola sem os combos V4.2 (só vem quando há combo). */
  couponScenario?: QuoteSide | null;
};

/**
 * A conta na TELA, com a cotação do servidor. null = chave desligada ou nenhum cupom informado.
 * Dois cupons (rascunho antigo): nenhum entra na conta até a cliente escolher (chooseCouponMessage).
 */
export function decideSingleCouponForScreen(input: {
  quote: SingleCouponQuote | null;
  commercial: CouponRule | null;
  partnerPercent: number | null;
  shipping: ScenarioInput["shipping"];
  paymentMethod: string;
}): SingleCouponDecision | null {
  const { quote, commercial, partnerPercent } = input;

  if (!quote?.singleCoupon || (!commercial && partnerPercent === null)) return null;

  const totals = (side: QuoteSide, rule: CouponRule | null, percent: number | null) =>
    scenarioTotals({
      grossSubtotalCents: quote.grossSubtotalCents,
      promotionDiscountCents: quote.promotionDiscountCents ?? 0,
      comboFreeShipping: Boolean(side.comboFreeShipping),
      siteSubtotalCents: side.siteTotalCents ?? side.totalCents,
      siteOfferDiscountCents: 0,
      campaignSubtotalCents: quote.campaign ? side.totalCents : null,
      campaignOfferDiscountCents: quote.campaign ? 0 : null,
      commercial: rule,
      partnerDiscountPercent: percent,
      shipping: input.shipping,
      paymentMethod: input.paymentMethod,
    });
  const plain = quote.couponScenario ?? quote;

  return decideSingleCoupon({
    combo: Boolean(quote.couponScenario),
    none: totals(quote, null, null),
    applied:
      commercial && partnerPercent !== null
        ? null
        : commercial
          ? { side: "commercial", totals: totals(plain, commercial, null) }
          : { side: "partner", totals: totals(plain, null, partnerPercent) },
  });
}

type CreatorIds = { code: string; partnerId: unknown; partnerCouponId: unknown };

/** Combo × o cupom do pedido, no servidor. Dois códigos nunca chegam aqui (refuseTwoCoupons recusa antes). */
export async function chooseSingleCouponForOrder<C extends { discountType: string; discountValue: number }, P extends CreatorIds & { discountPercent: number }>(input: {
  combo: boolean;
  typedPartnerCode: string | null;
  resolveCommercial: () => Promise<C | null>;
  lookupPartner: () => Promise<PartnerLookup<P>>;
  totals: (side: CouponSide, commercial: C | null, partnerPercent: number | null) => ScenarioTotals;
}) {
  let commercial: C | null = null;
  let commercialRefused: string | null = null;

  try {
    commercial = await input.resolveCommercial();
  } catch (error) {
    commercialRefused = error instanceof Error ? error.message : "cupom recusado";
  }

  const lookup = await input.lookupPartner();
  const decision = decideSingleCoupon({
    combo: input.combo,
    none: input.totals("none", null, null),
    applied: lookup.partner
      ? { side: "partner", totals: input.totals("partner", null, lookup.partner.discountPercent) }
      : commercial
        ? { side: "commercial", totals: input.totals("commercial", commercial, null) }
        : null,
  });

  // O combo venceu o cupom da criadora: ela continua identificada, com o motivo aceito pela Academia (COM-2607).
  const record =
    decision.winner === "partner"
      ? null
      : creatorRecordWhenComboWins({
          typedCode: input.typedPartnerCode,
          partner: lookup.partner,
          lookupFailed: lookup.lookupFailed,
          decision: decision.side === "partner" ? decision.versusCombo : null,
          couponRefused: lookup.refused,
        });

  return {
    decision,
    commercialRefused,
    partnerRefused: lookup.refused,
    partnerLookupFailed: lookup.lookupFailed,
    record: {
      winner: decision.winner === "none" ? "combo" : "coupon",
      singleCoupon: decision.winner,
      comboTotalCents: decision.none.totalCents,
      couponTotalCents: decision.coupon?.totalCents ?? null,
      couponRefused: commercialRefused ?? lookup.refused,
      creatorIdentified: record,
    },
  };
}

export type SingleCouponChoice = Awaited<ReturnType<typeof chooseSingleCouponForOrder>>;

/**
 * O servidor recusa valor diferente do que a cliente viu, ANTES de gravar cliente e pedido. null = pode seguir.
 * Página aberta antes da mudança (sem o total da tela): recusa só quando houve comparação.
 * A tela pode confirmar o valor certo (totalCents) e mandar de novo: ninguém fica preso.
 */
export function refuseDifferentTotal(input: { totalCents: number; expectedTotalCents: unknown; choice: SingleCouponChoice | null }) {
  const { totalCents, expectedTotalCents, choice } = input;
  const shown = typeof expectedTotalCents === "number" && Number.isFinite(expectedTotalCents) ? expectedTotalCents : null;

  if (shown === totalCents || (shown === null && !choice)) return null;

  if (shown === null) {
    return { code: "TOTAL_CHANGED", totalCents, error: "O valor da sua compra mudou. Atualize a página para conferir antes de pagar." };
  }

  // Um cupom que a tela aceitou foi recusado agora: diz qual e por quê, no campo dele.
  if (choice?.partnerLookupFailed) {
    return { code: "PARTNER_LOOKUP_FAILED", totalCents, field: "partnerCoupon", error: "Não conseguimos conferir o cupom da parceira agora. Tente de novo em instantes." };
  }
  if (choice?.commercialRefused) return { code: "COUPON_REFUSED", totalCents, field: "coupon", error: choice.commercialRefused };
  if (choice?.partnerRefused) return { code: "COUPON_REFUSED", totalCents, field: "partnerCoupon", error: choice.partnerRefused };

  return {
    code: "TOTAL_CHANGED",
    totalCents,
    error: `O valor da sua compra mudou para ${brl(totalCents)}. Se estiver de acordo, toque de novo no botão para continuar.`,
  };
}
