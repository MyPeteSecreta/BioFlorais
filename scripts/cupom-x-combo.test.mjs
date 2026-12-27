// Cupom × combo (Luis, V4.3 item 8 + complemento, 25/12; COM-011 a 014): vale o menor valor final, a mesma conta do servidor.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { calculateSelectedOffers } from "@/lib/commerce/offers";
import {
  COMBO_COUPON_FIXED_TEXT,
  COMBO_COUPON_NEEDS_CEP_TEXT,
  comboVsCouponMessage,
  cupomXComboOn,
  decideComboVsCoupon,
  scenarioTotals,
  withoutComboV42,
} from "@/lib/commerce/combo-vs-coupon";
import { B2C_SHIPPING_HIGH_CAP_STATES } from "@/lib/checkout/benefits";
import { getProduct } from "@/lib/catalog/bio-products";

const FM = "pet-flormed-ansiedade";
const ANS = "adulto-floral-em-gotas-sensacao-de-ansiedade";
const DUPLA = { code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM], qty: 1 };
const line = (slug, qty = 1) => ({ productSlug: slug, name: slug, category: null, qty, unitPriceCents: getProduct(slug).priceCents });
const pct = (value) => ({ discountType: "percentage", discountValue: value });

// Frete do exemplo 1 (R$ 12,00: 65% de 18,46 num estado de teto alto) e do exemplo 2 (R$ 6,79: 65% de 10,45 num estado de teto baixo).
const FRETE_12 = { optionCostCents: 1846, cheapestCostCents: 1846, uf: B2C_SHIPPING_HIGH_CAP_STATES[0] };
const FRETE_679 = { optionCostCents: 1045, cheapestCostCents: 1045, uf: "RJ" };

/** Os dois lados, como o servidor (decideComboVsCouponForOrder, sem campanha). */
function compare(lines, offers, { commercial = null, partner = null, shipping = FRETE_12, payment = "card" } = {}) {
  const withCombo = calculateSelectedOffers(lines, offers);
  const plain = calculateSelectedOffers(lines, withoutComboV42(offers));
  const side = (result, comboFreeShipping, c, p) =>
    scenarioTotals({
      grossSubtotalCents: result.grossSubtotalCents,
      promotionDiscountCents: 0,
      comboFreeShipping,
      siteSubtotalCents: result.grossSubtotalCents,
      siteOfferDiscountCents: result.offerDiscountCents,
      campaignSubtotalCents: null,
      campaignOfferDiscountCents: null,
      commercial: c,
      partnerDiscountPercent: p,
      shipping,
      paymentMethod: payment,
    });
  const combo = side(withCombo, withCombo.comboFreeShipping, null, null);
  const coupon = side(plain, false, commercial, partner);

  return { withCombo, combo, coupon, decision: decideComboVsCoupon(combo, coupon) };
}

test("exemplo 1 do Luis: combo 56,81 × cupom de 10% 65,82 → fica o combo, com o texto aprovado", () => {
  assert.equal(getProduct(FM).priceCents, 2990);
  const { combo, coupon, decision } = compare([line(FM, 2)], [DUPLA], { commercial: pct(10) });

  assert.equal(combo.totalCents, 5681);
  assert.equal(combo.shippingCents, 0);
  assert.equal(coupon.totalCents, 6582);
  assert.equal(coupon.shippingCents, 1200);
  assert.deepEqual(decision, { status: "decided", winner: "combo", comboTotalCents: 5681, couponTotalCents: 6582, differenceCents: 901 });
  assert.deepEqual(comboVsCouponMessage(decision, [5], true), {
    title: "Você já está aproveitando a melhor oferta!",
    lines: [
      "Seu combo inclui desconto de 5% e frete econômico grátis.",
      "Com o cupom informado, sua compra ficaria R$ 9,01 mais cara.",
      "Mantivemos o menor valor para você.",
      COMBO_COUPON_FIXED_TEXT,
    ],
  });
});

test("exemplo 2 do Luis: cupom de 20% 54,63 × combo 56,81 → vale o cupom, com o texto aprovado", () => {
  const { coupon, decision } = compare([line(FM, 2)], [DUPLA], { commercial: pct(20), shipping: FRETE_679 });

  assert.equal(coupon.shippingCents, 679);
  assert.equal(coupon.totalCents, 5463);
  assert.deepEqual(decision, { status: "decided", winner: "coupon", comboTotalCents: 5681, couponTotalCents: 5463, differenceCents: 218 });
  assert.deepEqual(comboVsCouponMessage(decision, [5], true), {
    title: "Encontramos uma oferta melhor para você!",
    lines: [
      "Seu cupom oferece uma economia adicional de R$ 2,18.",
      "Valor anterior com o combo R$ 56,81",
      "Novo total com seu cupom R$ 54,63",
      "Aplicamos a condição mais vantajosa para você.",
      COMBO_COUPON_FIXED_TEXT,
    ],
  });
});

test("Pix entra nos dois lados (sobre os produtos, nunca sobre o frete)", () => {
  const ex1 = compare([line(FM, 2)], [DUPLA], { commercial: pct(10), payment: "pix" });

  assert.equal(ex1.combo.pixCents, 227);
  assert.equal(ex1.combo.totalCents, 5681 - 227);
  assert.equal(ex1.coupon.totalCents, 5382 - 215 + 1200);
  assert.equal(ex1.decision.winner, "combo");

  const ex2 = compare([line(FM, 2)], [DUPLA], { commercial: pct(20), shipping: FRETE_679, payment: "pix" });

  assert.equal(ex2.coupon.totalCents, 4784 - 191 + 679);
  assert.equal(ex2.decision.winner, "coupon");
});

test("CEP trocado recalcula: o mesmo cupom de 20% perde quando o frete sobe", () => {
  assert.equal(compare([line(FM, 2)], [DUPLA], { commercial: pct(20), shipping: FRETE_679 }).decision.winner, "coupon");

  const longe = compare([line(FM, 2)], [DUPLA], { commercial: pct(20), shipping: FRETE_12 });

  assert.equal(longe.coupon.totalCents, 4784 + 1200);
  assert.equal(longe.decision.winner, "combo");
});

test("antes do CEP: não decide, fica o combo e avisa que depende do frete", () => {
  const { decision } = compare([line(FM, 2)], [DUPLA], { commercial: pct(20), shipping: null });

  assert.deepEqual(decision, { status: "needs-shipping", winner: "combo" });
  assert.deepEqual(comboVsCouponMessage(decision, [5], true), { title: COMBO_COUPON_NEEDS_CEP_TEXT, lines: [COMBO_COUPON_FIXED_TEXT] });
});

test("item removido desfaz o combo: sem comparação, o cupom de hoje vale normal", () => {
  const { withCombo } = compare([line(FM, 1)], [DUPLA], { commercial: pct(10) });

  assert.equal(withCombo.breakdown.length, 0);
  assert.equal(withCombo.comboNoCoupon, false);
});

test("cupom inválido ou esgotado não derruba o pedido: o combo fica (servidor)", () => {
  // 27/12: a regra foi para single-coupon.ts; a rota real é exercitada em cupom-unico-2712.test.mjs.
  assert.match(readFileSync("src/lib/commerce/single-coupon.ts", "utf8"), /commercialRefused = error instanceof Error/);
  assert.match(readFileSync("src/app/api/orders/create/route.ts", "utf8"), /await chooseSingleCouponForOrder\(\{/);
});

test("cupom de criadora: entra na conta; quando o combo vence ela continua identificada, comissão pendente de regra", () => {
  const { decision } = compare([line(FM, 2)], [DUPLA], { partner: 10 });

  assert.equal(decision.winner, "combo");
  assert.equal(compare([line(FM, 2)], [DUPLA], { partner: 20, shipping: FRETE_679 }).decision.winner, "coupon");

  const route = readFileSync("src/app/api/orders/create/route.ts", "utf8");

  assert.match(route, /typedPartnerCode: input\.informedPartnerCouponCode/);
  assert.match(readFileSync("src/lib/commerce/single-coupon.ts", "utf8"), /creatorRecordWhenComboWins\(\{\s+typedCode: input\.typedPartnerCode/);
  assert.doesNotMatch(route, /commissionPaid: true/);
});

test("pedido misto: o cupom vale sobre todos os avulsos e os outros itens entram nos dois lados", () => {
  const floral = getProduct(ANS).priceCents;
  const { combo, coupon, decision } = compare([line(FM, 2), line(ANS, 1)], [DUPLA], { commercial: pct(10) });
  const gross = 5980 + floral;

  assert.equal(combo.totalCents, 5681 + floral);
  assert.equal(coupon.shippingCents, gross >= 7000 ? 0 : coupon.shippingCents);
  assert.equal(coupon.totalCents, gross - Math.round(gross * 0.1) + coupon.shippingCents);
  assert.equal(decision.winner, coupon.totalCents < combo.totalCents ? "coupon" : "combo");
});

test("kits que já existem ficam no lado do cupom; só os combos V4.2 saem", () => {
  const offers = [{ code: "BIO_SHAMPOO_CONDICIONADOR_10" }, { code: "BIO_V42_FLORMED_DUPLA" }, { code: "BIO_V42_ADULTO_TRIO" }];

  assert.deepEqual(withoutComboV42(offers), [{ code: "BIO_SHAMPOO_CONDICIONADOR_10" }]);
});

test("chave DESLIGADA; liga só pela chave única (27/12): a antiga sozinha não liga mais nada", () => {
  assert.equal(cupomXComboOn({}), false);
  assert.equal(cupomXComboOn({ BIO_CUPOM_X_COMBO_PREVIA: "1", NEXT_PUBLIC_BIO_CUPOM_X_COMBO_PREVIA: "1" }), false);
  assert.equal(cupomXComboOn({ BIO_CUPOM_UNICO_ON: "1" }), true);
});

test("textos: frase fixa exata nos combos (com a chave), no campo de cupom e no resultado; sem depender só de cor", () => {
  assert.equal(COMBO_COUPON_FIXED_TEXT, "Combos e cupons não são cumulativos. Sempre que possível, aplicamos a melhor condição para você.");

  const checkout = readFileSync("src/app/checkout/page.tsx", "utf8");
  const combos = readFileSync("src/components/product/ComboSuggestionsV42.tsx", "utf8");

  assert.match(checkout, /data-testid="cupom-x-combo"/);
  assert.match(checkout, /role="status" aria-live="polite"/);
  assert.match(checkout, /const comboInCart = Boolean\(quote\?\.comboNoCoupon && couponScenarioQuote\)/);
  assert.match(combos, /\{couponNote \? <p [^>]*data-testid="combos-v42-nao-cumulativo">\{COMBO_COUPON_FIXED_TEXT\}<\/p> : null\}/);
  assert.match(comboVsCouponMessage({ status: "decided", winner: "combo", comboTotalCents: 1, couponTotalCents: 1, differenceCents: 0 }, [5, 8], true).lines[0], /^Seus combos incluem descontos de 5% e 8% e frete econômico grátis\.$/);
});

test("B2B intacto: nada do B2B usa a comparação cupom × combo", () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);

      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name)) files.push(path);
    }
  };

  for (const dir of ["src/app/api/b2b", "src/lib/b2b", "src/app/b2b"]) {
    try {
      walk(dir);
    } catch {
      // pasta ausente
    }
  }

  assert.ok(files.length > 0);
  for (const file of files) assert.doesNotMatch(readFileSync(file, "utf8"), /combo-vs-coupon|cupomXCombo|single-coupon|cupomUnico/, file);
});

// 26/12 (item 4 do pedido da Mestre): código digitado e motivo ficam no pedido para a Academia; comissão não é paga.
import { creatorDropReason, creatorRecordWhenComboWins } from "@/lib/commerce/combo-vs-coupon";

test("combo vence: guarda o código digitado e o motivo, mesmo se o código não for achado; comissão não paga", () => {
  const decided = { status: "decided", winner: "combo", comboTotalCents: 5681, couponTotalCents: 5980, differenceCents: 299 };
  const found = creatorRecordWhenComboWins({ typedCode: " ANA20 ", partner: { code: "ANA20", partnerId: "p1", partnerCouponId: "c1" }, lookupFailed: false, decision: decided, couponRefused: null });
  assert.equal(found.typedCode, "ANA20");
  assert.equal(found.reason, "COMBO_MENOR_VALOR");
  assert.equal(found.found, true);
  assert.equal(found.partnerId, "p1");
  assert.equal(found.commission, "PENDENTE_REGRA_MESTRE");
  assert.equal(found.commissionPaid, false);
  assert.equal(found.discountApplied, false);

  const missing = creatorRecordWhenComboWins({ typedCode: "XYZ", partner: null, lookupFailed: true, decision: null, couponRefused: "cupom recusado" });
  assert.equal(missing.typedCode, "XYZ");
  assert.equal(missing.found, false);
  assert.equal(missing.lookupFailed, true);
  assert.equal(missing.reason, "CUPOM_RECUSADO");

  assert.equal(creatorRecordWhenComboWins({ typedCode: "  ", partner: null, lookupFailed: false, decision: null, couponRefused: null }), null);
  assert.equal(creatorDropReason({ ...decided, differenceCents: 0 }, null), "EMPATE_VALE_COMBO");
  assert.equal(creatorDropReason({ status: "needs-shipping", winner: "combo" }, null), "SEM_CEP_VALE_COMBO");
});
