/*
 * Item 23 (Luis, 08/12): no B2C da Bio o cupom de criadora (Academia) SOMA com a promoção do site, como na Secreta (267f73c) e
 * na My Pet (4e75265): cascata sobre o preço já promocional (campanha e combos/ofertas), depois do cupom comercial; 1 cupom
 * comercial por compra (+ no máximo 1 da criadora); frete nunca entra; prêmio da criadora = (produtos − descontos) × percentual.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { creatorCouponBaseCents, decideCampaignCoupons, partnerDiscountOn } from "../src/lib/campaign/esquenta-black.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gpt10 = { discountType: "percentage", discountValue: 10 };

test("base do cupom da criadora: preço promocional menos o comercial, nunca negativa", () => {
  assert.equal(creatorCouponBaseCents(6462, null), 6462, "sem comercial: o próprio preço promocional");
  assert.equal(creatorCouponBaseCents(6462, gpt10), 5816, "10% de R$ 64,62 = R$ 6,46 -> R$ 58,16");
  assert.equal(creatorCouponBaseCents(600, { discountType: "fixed", discountValue: 1000 }), 0, "fixo maior que a base");
  assert.equal(creatorCouponBaseCents(-50, gpt10), 0);
});

test("cascata com combo/oferta (sem campanha): criadora 10% sobre o preço já com o combo; comissão sobre produtos − descontos", () => {
  // 2 florais de R$ 35,90 = R$ 71,80; combo de 10% = R$ 7,18 -> R$ 64,62
  const base = { siteSubtotalCents: 7180, siteOfferDiscountCents: 718, campaignSubtotalCents: null, campaignOfferDiscountCents: null };

  const d = decideCampaignCoupons({ ...base, commercial: null, partnerDiscountPercent: 10 });
  assert.deepEqual([d.campaignApplied, d.offerDiscountCents, d.partnerBaseCents, d.partnerCouponCents, d.merchandiseCents], [false, 718, 6462, 646, 5816]);
  assert.equal(d.partnerBaseCents, creatorCouponBaseCents(7180 - 718, null), "mesma base da validação na Academia");

  // Prêmio de 15% da criadora: (R$ 64,62 − R$ 6,46) × 15% = R$ 8,72 (frete fora)
  assert.equal(Math.round((d.partnerBaseCents - d.partnerCouponCents) * 0.15), 872);
});

test("cascata com campanha + comercial + criadora: base de validação = base usada no desconto", () => {
  // Esquenta: R$ 71,80 -> R$ 64,62; GPT10 R$ 6,46 -> R$ 58,16; criadora 10% R$ 5,82 -> R$ 52,34
  const d = decideCampaignCoupons({
    siteSubtotalCents: 7180,
    siteOfferDiscountCents: 0,
    campaignSubtotalCents: 6462,
    campaignOfferDiscountCents: 0,
    commercial: gpt10,
    partnerDiscountPercent: 10,
  });

  assert.equal(d.partnerBaseCents, creatorCouponBaseCents(6462, gpt10));
  assert.equal(d.partnerCouponCents, partnerDiscountOn(10, creatorCouponBaseCents(6462, gpt10)));
  assert.equal(d.partnerDiscountOverridden, false, "a promoção nunca anula o cupom da criadora");
  assert.equal(d.merchandiseCents, 5234);
});

test("servidor: criadora validada no preço promocional; comissão e evento da Academia sem frete", () => {
  const order = read("src/app/api/orders/create/route.ts");

  assert.ok(order.includes("creatorCouponBaseCents(campaignCouponBaseCents, commercialCoupon)"));
  assert.ok(!order.includes("couponDiscountOn(commercialCoupon, siteCouponBaseCents)"), "fim da validação pelo preço sem promoção");
  assert.ok(/const partnerCommissionBaseCents =\s*Math\.max\(\s*0,\s*partnerCouponBaseCents -\s*partnerCouponDiscountCents\s*\)/.test(order), "prêmio = produtos − descontos");
  const commissionDecl = order.slice(order.indexOf("const partnerCommissionBaseCents ="), order.indexOf("const partnerCommissionCents ="));
  assert.ok(commissionDecl.length > 0 && !commissionDecl.includes("shipping"), "frete fora do prêmio");
  assert.ok(order.includes("promotionDiscountCents:\n            offerDiscountCents +\n            promotionDiscountCents,"), "Academia recebe a promoção (combo + campanha)");
  assert.ok(order.includes("partnerDiscountCents:\n            partnerCouponDiscountCents,"), "Academia recebe o desconto da criadora");
  assert.ok(!order.includes("vale o MAIOR desconto"));
});

test("checkout: mesma base do servidor, 1 cupom comercial + 1 da criadora, sem aviso de 'vale o maior'", () => {
  const checkout = read("src/app/checkout/page.tsx");

  // 27/12: com o cupom único ligado, o comercial não entra na base da criadora; desligado, a cascata de sempre.
  assert.ok(checkout.includes("creatorCouponBaseCents(commercialBaseOf(quote), quote.singleCoupon ? null : commercial ?? null)"));
  assert.ok(checkout.includes('"J\\u00e1 existe um cupom comercial aplicado."'), "1 cupom comercial por compra");
  assert.ok(checkout.includes('"J\\u00e1 existe um cupom UGC/parceira aplicado."'), "no máximo 1 da criadora");
  assert.ok(checkout.includes("O cupom vale em cima das promoções do site."));
  assert.ok(!checkout.includes("vale o maior") && !checkout.includes("que é maior.") && !checkout.includes("partnerCouponOverridden"));
});
