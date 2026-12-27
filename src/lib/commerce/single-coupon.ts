/**
 * CUPOM ÚNICO POR PEDIDO (B2C; Luis, 26/12/2026: REGISTRO COM-026, completa COM-011 a 014, COM-025 e COM-2607).
 *  - Só UM cupom promocional por pedido. Vale o MENOR valor final (produtos − Pix + frete) entre:
 *      a) a compra sem cupom, com os combos V4.2 e o frete econômico grátis deles;
 *      b) só o cupom da criadora;  c) só o cupom da loja — os dois SEM os combos V4.2 (os kits antigos continuam somando).
 *    Empate: fica o combo; entre os dois cupons, o da criadora. Com combo e sem CEP: fica o combo até o frete aparecer.
 *  - A tela (checkout) e o servidor (orders/create) usam ESTA conta. A tela não lê variável: a cotação (/api/cart/quote) manda
 *    singleCoupon: true, então tela e servidor nunca discordam sobre a chave.
 *  - A criadora continua identificada quando o cupom dela não é o aplicado (combo-won.ts avisa a Academia).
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
export const ONE_COUPON_HELP_TEXT = "Vale um cupom por pedido. Se houver mais de um, usamos o que deixa a sua compra com o menor valor.";

export type CouponSide = "none" | "partner" | "commercial";

export type SingleCouponDecision = {
  winner: CouponSide;
  combo: boolean;
  none: ScenarioTotals;
  partner: ScenarioTotals | null;
  commercial: ScenarioTotals | null;
  /** O melhor lado com cupom (null = nenhum cupom válido). */
  bestCoupon: "partner" | "commercial" | null;
  /** Sem cupom × melhor cupom, no formato dos textos aprovados (COM-013). */
  versusCombo: ComboVsCouponDecision | null;
};

/** Valor para comparar os cupons entre si: sem CEP o frete é igual nos dois lados (mesma base), então basta a mercadoria. */
const comparable = (side: ScenarioTotals) => side.totalCents ?? side.merchandiseCents - side.pixCents;

export function decideSingleCoupon(input: {
  none: ScenarioTotals;
  partner: ScenarioTotals | null;
  commercial: ScenarioTotals | null;
  /** Há combo V4.2 na sacola? */
  combo: boolean;
}): SingleCouponDecision {
  const { none, partner, commercial, combo } = input;
  // Empate entre cupons: a criadora.
  const bestCoupon =
    partner && commercial ? (comparable(commercial) < comparable(partner) ? "commercial" : "partner") : partner ? "partner" : commercial ? "commercial" : null;
  const best = bestCoupon === "partner" ? partner : bestCoupon === "commercial" ? commercial : null;
  const versusCombo = combo && best ? decideComboVsCoupon(none, best) : null;
  // Sem combo não há o que comparar com "sem cupom": o cupom nunca encarece.
  const winner: CouponSide = !bestCoupon ? "none" : !versusCombo || versusCombo.winner === "coupon" ? bestCoupon : "none";

  return { winner, combo, none, partner, commercial, bestCoupon, versusCombo };
}

/** O total do lado que vale. */
export const winnerTotals = (decision: SingleCouponDecision): ScenarioTotals =>
  (decision.winner === "partner" ? decision.partner : decision.winner === "commercial" ? decision.commercial : null) ?? decision.none;

/** Explicação da escolha. null = nada a explicar (um cupom só e sem combo). */
export function singleCouponMessage(
  decision: SingleCouponDecision,
  codes: { partner: string | null; commercial: string | null },
  combo: { percents: number[]; freeShipping: boolean }
): { title: string; lines: string[] } | null {
  const usedCode = decision.winner === "none" ? null : codes[decision.winner];
  const both = decision.partner && decision.commercial && usedCode ? [`${ONE_COUPON_TEXT} Usamos o ${usedCode}, que deixa a sua compra com o menor valor.`] : [];
  const creatorKept = decision.partner && codes.partner && decision.winner !== "partner" ? [`A indicação ${codes.partner} continua registrada no seu pedido.`] : [];

  if (decision.versusCombo) {
    const message = comboVsCouponMessage(decision.versusCombo, combo.percents, combo.freeShipping);

    return { title: message.title, lines: [...message.lines.filter((line) => line !== COMBO_COUPON_FIXED_TEXT), ...both, ...creatorKept, COMBO_COUPON_FIXED_TEXT] };
  }

  return both.length ? { title: "Aplicamos o melhor cupom para você!", lines: [...both, ...creatorKept] } : null;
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

/** A escolha na TELA, com a cotação do servidor. null = chave desligada ou nenhum cupom informado. */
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
    partner: partnerPercent === null ? null : totals(plain, null, partnerPercent),
    commercial: commercial ? totals(plain, commercial, null) : null,
  });
}

type CreatorIds = { code: string; partnerId: unknown; partnerCouponId: unknown };

/** A escolha do pedido no servidor: cada cupom é validado sozinho (o da loja recusado não derruba o da criadora). */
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
    partner: lookup.partner ? input.totals("partner", null, lookup.partner.discountPercent) : null,
    commercial: commercial ? input.totals("commercial", commercial, null) : null,
  });
  const winner = winnerTotals(decision);

  // O cupom da criadora não entrou: ela continua identificada, com o motivo aceito pela Academia. Quando a LOJA vence não há
  // motivo próprio (motivo novo seria recusado): vai COMBO_MENOR_VALOR, e storeCouponWon separa o caso (combo-won.ts).
  const record =
    decision.winner === "partner"
      ? null
      : creatorRecordWhenComboWins({
          typedCode: input.typedPartnerCode,
          partner: lookup.partner,
          lookupFailed: lookup.lookupFailed,
          decision: decision.partner ? decideComboVsCoupon(winner, decision.partner) : null,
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
      couponTotalCents: decision.bestCoupon ? decision[decision.bestCoupon]?.totalCents ?? null : null,
      partnerTotalCents: decision.partner?.totalCents ?? null,
      commercialTotalCents: decision.commercial?.totalCents ?? null,
      couponRefused: commercialRefused ?? lookup.refused,
      creatorIdentified: record ? { ...record, storeCouponWon: decision.winner === "commercial" } : null,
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
