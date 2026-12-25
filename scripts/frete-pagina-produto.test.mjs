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
