// "Leve 2 florais com frete grátis" em destaque (BIO-2602, Luis 26/12/2026): bloco sempre visível antes do botão, 2º floral
// trocável, conta igual à do servidor, sem repetir o combo em "Veja mais sugestões" e uma só mensagem de 2 florais.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateSelectedOffers } from "@/lib/commerce/offers";
import { ADULT_ANCHORS_V42, ADULT_DUO_ANCHORS_V42, COMBO_V42_DOIS_FLORAIS, comboV42SuggestionsFor, findComboV42, validComboV42Slugs } from "@/lib/commerce/combos-v42";
import { bioProducts, getProduct } from "@/lib/catalog/bio-products";
import { pixPrice } from "@/lib/product-conversion";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const line = (slug) => ({ productSlug: slug, name: slug, category: null, qty: 1, unitPriceCents: getProduct(slug).priceCents });

test("os florais humanos com o combo aprovado têm o 'Dois florais' e cada 2º floral permitido fecha a conta do servidor", () => {
  assert.deepEqual(Object.keys(ADULT_ANCHORS_V42).sort(), ["adulto-floral-em-gotas-falta-de-tolerancia", "adulto-floral-em-gotas-sensacao-de-ansiedade"], "trio e ambiente seguem só nos 2");
  const anchors = Object.keys(ADULT_DUO_ANCHORS_V42);
  assert.equal(anchors.length, 10, "2 de antes + 8 prioritários (COM-2608)");
  const combo = findComboV42(COMBO_V42_DOIS_FLORAIS);
  assert.equal(combo.title, "Dois florais");

  for (const anchor of anchors) {
    const duo = comboV42SuggestionsFor(anchor).find((item) => item.code === COMBO_V42_DOIS_FLORAIS);
    assert.ok(duo, anchor);
    assert.equal(duo.slugs[0], anchor);
    assert.equal(duo.slugs[1], ADULT_DUO_ANCHORS_V42[anchor][0], "sem escolher, vale a sugestão atual");
    assert.ok(duo.swaps[1].length >= 2, "dá para trocar o 2º floral");

    for (const second of duo.swaps[1]) {
      const slugs = [anchor, second];
      assert.ok(validComboV42Slugs(combo, slugs), second);
      const regular = getProduct(anchor).priceCents + getProduct(second).priceCents;
      const r = calculateSelectedOffers([line(anchor), line(second)], [{ code: COMBO_V42_DOIS_FLORAIS, productSlugs: slugs }]);
      const server = r.grossSubtotalCents - r.offerDiscountCents;
      // A tela mostra a mesma conta (5% sobre a soma, ao centavo) e o servidor dá frete econômico grátis.
      assert.equal(server, Math.round((regular * 95) / 100), second);
      assert.equal(r.comboFreeShipping, true);
    }
  }
});

test("números do pedido do Luis: R$ 71,80 riscado, R$ 68,21 no combo, economia de R$ 3,59 e Pix pelo sistema", () => {
  const anchor = "adulto-floral-em-gotas-sensacao-de-ansiedade";
  const second = ADULT_ANCHORS_V42[anchor][0];
  const r = calculateSelectedOffers([line(anchor), line(second)], [{ code: COMBO_V42_DOIS_FLORAIS, productSlugs: [anchor, second] }]);
  assert.equal(r.grossSubtotalCents, 7180);
  assert.equal(r.grossSubtotalCents - r.offerDiscountCents, 6821);
  assert.equal(r.offerDiscountCents, 359);
  assert.ok(pixPrice(6821).priceCents < 6821);
});

test("bloco em destaque: antes do botão, textos pedidos, nada escrito à mão, nada cortado em 375 px", () => {
  const block = read("src/components/product/TwoFloralsHighlight.tsx");
  for (const text of ["Leve 2 florais com frete grátis", "Levar os 2", "frete econômico grátis", "Economize", "no Pix", "Escolha o 2º floral"]) {
    assert.ok(block.includes(text), text);
  }
  assert.ok(block.includes("comboV42Numbers(slugs, combo.percent, items)") && block.includes("pixPrice(priceCents)"), "conta do sistema");
  assert.ok(!/R\$\s?\d/.test(block), "preço escrito à mão");
  assert.ok(!/truncate|line-clamp|whitespace-nowrap|text-ellipsis/.test(block), "texto cortado");
  assert.ok(/min-h-\[48px\] w-full/.test(block), "botão largo e fácil de tocar no celular");
  assert.ok(!/<details|aria-expanded/.test(block), "nada para abrir: sempre visível");
  assert.ok(!/cura|trata|calmante|garant|alivia/i.test(block), "sem promessa de saúde");

  const buy = read("src/components/product/ProductPurchaseActions.tsx");
  const at = (needle) => buy.indexOf(needle);
  assert.ok(at("<TwoFloralsHighlight") > 0 && at("<TwoFloralsHighlight") < at("<ComboSuggestionsV42"), "destaque antes das sugestões");
  assert.ok(at("<TwoFloralsHighlight") < at('data-testid="adicionar-sacola"'), "destaque antes do botão");
  assert.ok(buy.includes("index !== duoIndex"), "o 'Dois florais' não se repete em Veja mais sugestões");
  assert.ok(buy.includes("duoIndex < 0 ? twoFloralsShippingLine("), "uma só mensagem de 2 florais");
  assert.ok(buy.includes("addBundle({ code: duo.code, products })"), "vai à sacola como combo (o servidor recalcula)");
});

test("florais humanos fora do destaque: todos sem combo 'Dois florais' aprovado (matriz V3 + prioritários COM-2608)", () => {
  const human = bioProducts.filter((p) => /^(adulto|teen|kids|infantil|baby|dose-unica)-/.test(p.slug) && /floral|flormed/.test(p.slug));
  const out = human.filter((p) => !comboV42SuggestionsFor(p.slug)?.some((item) => item.code === COMBO_V42_DOIS_FLORAIS));
  assert.equal(human.length - out.length, 10);
  assert.ok(out.length > 0);
});
