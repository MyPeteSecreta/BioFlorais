import assert from "node:assert/strict";
import { test } from "node:test";

import { productShippingView } from "../src/lib/checkout/product-shipping-view.ts";

// Cotações reais lidas no site em 25/12 para 1 floral de 31 ml.
const SP = { cep: "01310100", options: [{ serviceName: "Loggi", priceCents: 1045, etaDays: 3 }, { serviceName: "SEDEX", priceCents: 1233, etaDays: 2 }] };
const CE = { cep: "60175047", options: [{ serviceName: "Loggi", priceCents: 1633, etaDays: 7 }, { serviceName: "LATAM", priceCents: 2782, etaDays: 3 }] };

test("1 floral: a página mostra o que o cliente paga, não a cotação cheia", () => {
  assert.equal(productShippingView({ ...SP, subtotalCents: 3590 }).cheapest.customerCents, 679);
  assert.equal(productShippingView({ ...SP, subtotalCents: 3590 }).fastest.customerCents, 801);
  assert.equal(productShippingView({ ...CE, subtotalCents: 3590 }).cheapest.customerCents, 1061);
});

test("limite de R$ 70: 69,99 paga; 70,00, 70,01 e 2 florais (71,80) têm a econômica grátis", () => {
  assert.equal(productShippingView({ ...SP, subtotalCents: 6999 }).cheapest.free, false);
  for (const subtotalCents of [7000, 7001, 7180]) {
    const view = productShippingView({ ...SP, subtotalCents });
    assert.equal(view.cheapest.free, true);
    assert.equal(view.fastest.customerCents, 1233 - Math.round(1045 * 0.5));
  }
});

test("teto do estado: SP nunca passa de R$ 9,90 e CE de R$ 15,90 na mais barata", () => {
  assert.equal(productShippingView({ cep: SP.cep, options: [{ serviceName: "X", priceCents: 2000, etaDays: 3 }], subtotalCents: 3590 }).cheapest.customerCents, 990);
  assert.equal(productShippingView({ cep: CE.cep, options: [{ serviceName: "X", priceCents: 4000, etaDays: 3 }], subtotalCents: 3590 }).cheapest.customerCents, 1590);
});

test("sem cotação não quebra a página", () => assert.equal(productShippingView({ cep: SP.cep, options: [], subtotalCents: 3590 }), null));

// V4.2 (25/12): "Levando 2: frete grátis" segue o VALOR REAL da compra (a sacola + a quantidade escolhida).
import { mergeWithCart, showTakeTwoFree } from "../src/lib/checkout/product-shipping-view.ts";

const T = 7000;
const take2 = (baseCents, unitPriceCents, qty = 1, otherItemsInCart = false) => showTakeTwoFree({ baseCents, unitPriceCents, qty, thresholdCents: T, otherItemsInCart });

test("Levando 2: 2 florais de 35,90 (71,80) mostra; 2 Flormed Pet de 29,90 (59,80) não", () => {
  assert.equal(take2(3590, 3590), true);
  assert.equal(take2(2990, 2990), false);
  assert.equal(take2(3290, 3290), false); // Flormed adulto 32,90: 65,80
});

test("Levando 2: 1 Flormed + 1 floral (65,80) não promete frete grátis; com outro item na sacola a frase some (nunca 3)", () => {
  // página do floral com 1 Flormed Pet na sacola: base 29,90 + 35,90 = 65,80
  assert.equal(take2(6580, 3590, 1, true), false);
  assert.equal(productShippingView({ ...SP, subtotalCents: 6580 }).cheapest.free, false);
});

test("3 Flormed Pet (89,70): frete grátis direto, sem a frase de 'levando 2'", () => {
  assert.equal(productShippingView({ ...SP, subtotalCents: 8970 }).cheapest.free, true);
  assert.equal(take2(8970, 2990, 3), false);
});

test("Levando 2 só com 1 unidade escolhida e só quando 1 ainda não chega a R$ 70", () => {
  assert.equal(take2(7180, 3590, 2), false);
  assert.equal(take2(7000, 7000), false);
  assert.equal(take2(3500, 3500), true); // 70,00 exatos
  assert.equal(take2(3499, 3499), false); // 69,98
  assert.equal(take2(3590, null), false);
});

test("sacola + produto: soma a quantidade no mesmo item e acrescenta o novo", () => {
  const cart = [{ productSlug: "a", qty: 1 }, { productSlug: "b", qty: 2 }, { productSlug: "z", qty: 0 }];
  assert.deepEqual(mergeWithCart(cart, "a", 2), [{ productSlug: "a", qty: 3 }, { productSlug: "b", qty: 2 }]);
  assert.deepEqual(mergeWithCart(cart, "c", 1), [{ productSlug: "a", qty: 1 }, { productSlug: "b", qty: 2 }, { productSlug: "c", qty: 1 }]);
  assert.deepEqual(cart[0].qty, 1); // não altera a sacola
  assert.deepEqual(mergeWithCart([], "c", 1), [{ productSlug: "c", qty: 1 }]);
});

test("cupom e Pix não tiram o frete grátis: a base é o preço praticado antes deles (2 florais + GPT10 = 64,62 mantém)", async () => {
  const { freeShippingBaseCents, computeB2CShipping } = await import("../src/lib/checkout/shipping-b2c.ts");
  const base = freeShippingBaseCents(7180, 0);
  assert.equal(base, 7180);
  assert.equal(computeB2CShipping({ subtotalCents: base, optionCostCents: 1105, cheapestCostCents: 1105, uf: "SP" }).customerCents, 0);
  // campanha de preço conta: 2 × 32,31 = 64,62 NÃO tem
  assert.equal(computeB2CShipping({ subtotalCents: freeShippingBaseCents(7180, 718), optionCostCents: 1105, cheapestCostCents: 1105, uf: "SP" }).free, false);
});

test("regiões: AM e CE no teto de R$ 15,90, RJ/SP no de R$ 9,90; modalidade rápida paga 65% e nunca menos que a econômica", () => {
  const am = productShippingView({ cep: "69005000", options: [{ serviceName: "PAC", priceCents: 3240, etaDays: 7 }, { serviceName: "SEDEX", priceCents: 5480, etaDays: 3 }], subtotalCents: 3590 });
  assert.equal(am.cheapest.customerCents, 1590);
  assert.equal(am.fastest.customerCents, 3562);
  const rj = productShippingView({ cep: "20040002", options: [{ serviceName: "PAC", priceCents: 1800, etaDays: 5 }, { serviceName: "SEDEX", priceCents: 1900, etaDays: 2 }], subtotalCents: 3590 });
  assert.equal(rj.cheapest.customerCents, 990);
  assert.equal(rj.fastest.customerCents, 1235);
  const rs = productShippingView({ cep: "90010000", options: [{ serviceName: "PAC", priceCents: 1510, etaDays: 6 }], subtotalCents: 3590 });
  assert.equal(rs.cheapest.customerCents, 982);
  assert.equal(rs.fastest, null);
});
