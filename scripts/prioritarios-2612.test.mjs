// "Leve 2 florais" nos adultos prioritários (COM-2608, Mestre 26/12/2026): conferência produto a produto ANTES de incluir
// (nome exato, R$ 35,90, 31 ml, linha Adulto) e margem pelas regras em vigor (FIN-003 custo R$ 2,20; FIN-004 imposto 25%
// menos crédito; frete econômico grátis do combo pago pela empresa, hipótese R$ 15; criadora 20%; contribuição mínima 20%).
import test from "node:test";
import assert from "node:assert/strict";
import { ADULT_DUO_ONLY_ANCHORS_V42, COMBO_V42_DOIS_FLORAIS, comboV42SuggestionsFor, findComboV42, validComboV42Slugs } from "@/lib/commerce/combos-v42";
import { getProduct } from "@/lib/catalog/bio-products";
import { pixDiscountCents } from "@/lib/checkout/benefits";

const NOMES = {
  "adulto-floral-em-gotas-stress": "Stress",
  "adulto-floral-em-gotas-rescue": "Rescue",
  "adulto-floral-em-gotas-sono": "Sono",
  "adulto-floral-em-gotas-medo": "Medo",
  "adulto-floral-em-gotas-carencia-de-alegria": "Carência de Alegria",
  "adulto-floral-em-gotas-tristeza-estado-depressivo": "Tristeza — Estado Depressivo",
  "adulto-floral-em-gotas-reducao-de-peso": "Redução de Peso",
  "adulto-floral-em-gotas-fase-da-menopausa": "Fase da Menopausa",
};

test("os 8 prioritários novos: nome exato, Adulto, R$ 35,90 e 31 ml (o 2º floral também)", () => {
  assert.deepEqual(Object.keys(ADULT_DUO_ONLY_ANCHORS_V42).sort(), Object.keys(NOMES).sort());
  for (const [anchor, seconds] of Object.entries(ADULT_DUO_ONLY_ANCHORS_V42)) {
    const p = getProduct(anchor);
    assert.equal(p.name, NOMES[anchor]);
    assert.equal(p.lineSlug, "adulto");
    assert.equal(p.priceCents, 3590, anchor);
    assert.equal(p.content, "31 ml", anchor);
    assert.ok(seconds.length >= 3, "a cliente pode trocar o 2º");
    assert.ok(!seconds.includes(anchor));
    for (const second of seconds) {
      assert.equal(getProduct(second)?.priceCents, 3590, second);
      assert.equal(getProduct(second).content, "31 ml", second);
    }
  }
});

test("só o 'Dois florais' (5%) nos prioritários: trio e floral + ambiente não entram nem pelo servidor", () => {
  const trio = findComboV42("BIO_V42_ADULTO_TRIO");
  const ambiente = findComboV42("BIO_V42_ADULTO_AMBIENTE");
  for (const [anchor, seconds] of Object.entries(ADULT_DUO_ONLY_ANCHORS_V42)) {
    const s = comboV42SuggestionsFor(anchor);
    assert.deepEqual(s.map((c) => c.code), [COMBO_V42_DOIS_FLORAIS]);
    assert.equal(s[0].percent, 5);
    assert.deepEqual(s[0].slugs, [anchor, seconds[0]]);
    assert.ok(!validComboV42Slugs(trio, [anchor, seconds[0], "home-care-aromatizador-spray-serenidade"]));
    assert.ok(!validComboV42Slugs(ambiente, [anchor, "home-care-aromatizador-spray-serenidade"]));
  }
});

test("margem da dupla: pior caso (Pix + criadora 20%, frete R$ 15) fica acima de 20%", () => {
  const revenue = 6821 - pixDiscountCents(6821);
  const production = 2 * 220;
  const tax = Math.round(revenue * 0.25 - production * 0.25);
  const left = revenue - production - tax - 1500 - Math.round(revenue * 0.2);
  assert.ok((left * 100) / revenue >= 20, `${left} de ${revenue}`);
});
