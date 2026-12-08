/*
 * Item 10 da ORDEM (08/12): testes do B2B da Bio — pedido mínimo, frete B2B e boleto, nos limites exatos e na fiação do
 * servidor (a tela pode errar; quem decide é o servidor). Sem banco e sem rede: funções puras + leitura do código.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import * as p from "../src/lib/b2b/pricing.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const opts = [
  { serviceName: "PAC", priceCents: 4200, etaDays: 8 },
  { serviceName: "SEDEX", priceCents: 7800, etaDays: 3 },
];

test("pedido mínimo: R$ 249,99 não passa, R$ 250,00 passa (produtos, depois da promoção)", () => {
  assert.equal(p.B2B_MIN_ORDER_CENTS, 25000);
  assert.equal(p.isB2BOrderAboveMinimum(24999), false);
  assert.equal(p.isB2BOrderAboveMinimum(25000), true);
});

test("pedido mínimo no SERVIDOR: o orçamento recusa abaixo do mínimo antes do cupom e do frete; pedido e cotação usam o mesmo cálculo", () => {
  const quote = read("src/lib/b2b/quote.ts");
  const minCheck = quote.indexOf("if (!isB2BOrderAboveMinimum(subtotalCents)) {");
  assert.ok(minCheck > 0, "servidor confere o mínimo");
  assert.ok(minCheck < quote.indexOf("const coupon = await resolveB2BCouponDiscount("), "mínimo antes do cupom (cupom não derruba o mínimo)");
  assert.ok(minCheck < quote.indexOf("melhorEnvioProvider.calculate("), "abaixo do mínimo nem cota frete");
  for (const route of ["src/app/api/b2b/orders/create/route.ts", "src/app/api/b2b/orders/quote/route.ts", "src/app/api/b2b/shipping/quote/route.ts"]) {
    assert.ok(read(route).includes("computeB2BQuote"), `${route} usa computeB2BQuote`);
  }
  const checkout = read("src/app/b2b/checkout/B2BCheckoutContent.tsx");
  assert.ok(checkout.includes("cart.subtotalCents < B2B_MIN_ORDER_CENTS"), "a tela trava os botões abaixo do mínimo");
});

test("frete B2B: R$ 449,99 paga a tarifa da região; R$ 450,00 a mais barata é grátis; as outras no preço real", () => {
  const below = p.applyB2BCheapestModalityRule(opts, 44999, "SP");
  assert.equal(below[0].priceCents, 990);
  assert.equal(below[1].priceCents, 7800);
  const at = p.applyB2BCheapestModalityRule(opts, 45000, "SP");
  assert.equal(at[0].priceCents, 0);
  assert.equal(at[0].realPriceCents, 4200, "custo real preservado");
  assert.equal(at[1].priceCents, 7800);
});

test("frete B2B: tarifa por região (CE no grupo Norte), nunca acima do preço real, e UF não conferida = preço real", () => {
  assert.equal(p.applyB2BCheapestModalityRule(opts, 30000, "BA")[0].priceCents, 3590);
  assert.equal(p.applyB2BCheapestModalityRule(opts, 30000, "CE")[0].priceCents, 4200, "R$ 169,90 > real: cobra o real");
  assert.equal(p.applyB2BCheapestModalityRule(opts, 30000, "am")[0].priceCents, 4200);
  assert.equal(p.applyB2BCheapestModalityRule(opts, 30000, "")[0].priceCents, 4200);
  assert.equal(p.applyB2BCheapestModalityRule(opts, 99999, "XX")[0].priceCents, 4200);
  assert.deepEqual(p.applyB2BCheapestModalityRule([], 99999, "SP"), []);
});

test("frete B2B no servidor: a base do frete grátis é produtos − cupom (o desconto do Pix não tira o frete grátis); UF vem do CEP", () => {
  const quote = read("src/lib/b2b/quote.ts");
  assert.ok(quote.includes("applyB2BCheapestModalityRule(\n    realOptions,\n    subtotalAfterCouponCents,\n    verifiedState\n  )"));
  assert.ok(quote.includes('const verifiedState = cepCheck.verified ? cepCheck.resolvedUf : "";'));
  // R$ 460 em produtos: com Pix (7%) o total de produtos cai para R$ 427,80, mas o frete grátis continua
  const [cheapest] = p.applyB2BCheapestModalityRule(opts, 46000, "RJ");
  const totals = p.resolveB2BOrderTotalsByPaymentMethod(46000, cheapest.priceCents);
  assert.equal(cheapest.priceCents, 0);
  assert.deepEqual(totals, { pix: 42780, card: 44620, boleto: 46000 });
});

test("boleto: parcelas pelo TOTAL (com frete), parcela mínima R$ 500 e no máximo 3x", () => {
  assert.equal(p.resolveB2BAllowedInstallments(99999), 1);
  assert.equal(p.resolveB2BAllowedInstallments(100000), 2);
  assert.equal(p.resolveB2BAllowedInstallments(149999), 2);
  assert.equal(p.resolveB2BAllowedInstallments(150000), 3);
  assert.equal(p.resolveB2BAllowedInstallments(9_999_999), 3);
  assert.equal(p.isB2BInstallmentCountValid(100000, 2), true);
  assert.equal(p.isB2BInstallmentCountValid(99999, 2), false);
  assert.equal(p.isB2BInstallmentCountValid(500000, 4), false);
  assert.equal(p.isB2BInstallmentCountValid(500000, 0), false);
  assert.equal(p.isB2BInstallmentCountValid(500000, 1.5), false);
});

test("boleto: 3 parcelas de 28/42/56 dias somam o total exato", () => {
  const schedule = p.buildB2BBoletoSchedule(150001, 3, new Date("2026-12-08T15:00:00Z"));
  assert.deepEqual(schedule.map((row) => row.dueDate), ["2027-01-05", "2027-01-19", "2027-02-02"]);
  assert.equal(schedule.reduce((sum, row) => sum + row.amountCents, 0), 150001);
});

test("boleto no servidor: só pessoa jurídica, preço cheio e parcelas conferidas antes de gravar", () => {
  const create = read("src/app/api/b2b/orders/create/route.ts");
  assert.ok(create.includes('if (personType === "pf" && paymentMethod === "boleto") {'));
  assert.ok(create.includes("!isB2BInstallmentCountValid(totalCents, installments)"));
  assert.equal(p.B2B_PAYMENT_METHOD_DISCOUNT_PERCENT.boleto, 0);
});
