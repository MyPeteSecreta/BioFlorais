// Combo "Flormed Pet + Floral Pet" visível (#120, Mestre 01/01/2027): na página de cada floral pet em gotas com Flormed par o combo que já
// existe fica aberto depois dos botões do avulso; na página do Flormed os combos já vêm abertos. Nenhum preço muda.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateSelectedOffers } from "@/lib/commerce/offers";
import { COMBO_V42_FLORMED_FLORAL, comboV42PriceCents, comboV42SuggestionsFor, findComboV42, validComboV42Slugs } from "@/lib/commerce/combos-v42";
import { FLORMED_PET_BY_DROPS } from "@/lib/catalog/flormed-pet-pairs";
import { bioProducts, getProduct } from "@/lib/catalog/bio-products";
import { comboV42ViewFor } from "@/lib/commerce/combos-v42-view.server";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const line = (slug, qty = 1) => ({ productSlug: slug, name: slug, category: null, qty, unitPriceCents: getProduct(slug).priceCents });
const total = (r) => r.grossSubtotalCents - r.offerDiscountCents;
const LAMBEDURA = "pet-floral-em-gotas-lambedura-e-automutilacao";

test("os 11 florais pet com par: combo certo, Flormed da mesma situação na posição 0, aceito pelo servidor", () => {
  const pairs = Object.entries(FLORMED_PET_BY_DROPS);
  assert.equal(pairs.length, 11);
  const combo = findComboV42(COMBO_V42_FLORMED_FLORAL);
  assert.equal(combo.title, "Flormed Pet + floral em gotas");

  for (const [drops, flormed] of pairs) {
    const view = comboV42ViewFor(drops);
    assert.ok(view, drops);
    assert.deepEqual(view.combos.map((c) => [c.code, c.slugs]), [[COMBO_V42_FLORMED_FLORAL, [flormed, drops]]], drops);
    assert.ok(validComboV42Slugs(combo, [flormed, drops]), drops);
    assert.ok(view.items[flormed].image && view.items[drops].image, `foto ${drops}`);
  }
  assert.equal(comboV42SuggestionsFor(LAMBEDURA)[0].slugs[0], "pet-flormed-lambedura", "Lambedura primeiro");
});

test("preço da tela = preço da sacola/pedido; frete econômico grátis; economia em reais", () => {
  for (const [drops, flormed] of Object.entries(FLORMED_PET_BY_DROPS)) {
    const regular = getProduct(flormed).priceCents + getProduct(drops).priceCents;
    const screen = comboV42PriceCents(regular, findComboV42(COMBO_V42_FLORMED_FLORAL).percent);
    const r = calculateSelectedOffers([line(flormed), line(drops)], [{ code: COMBO_V42_FLORMED_FLORAL, productSlugs: [flormed, drops] }]);
    assert.equal(total(r), screen, drops);
    assert.equal(r.comboFreeShipping, true, drops);
    assert.ok(regular - screen > 0, drops);
  }
  // Preços de hoje (nenhum muda): 29,90 + 35,90 = 65,80 -> 62,51 no combo (economia de 3,29).
  const r = calculateSelectedOffers([line("pet-flormed-lambedura"), line(LAMBEDURA)], [{ code: COMBO_V42_FLORMED_FLORAL, productSlugs: ["pet-flormed-lambedura", LAMBEDURA] }]);
  assert.equal(r.grossSubtotalCents, 6580);
  assert.equal(total(r), 6251);
});

test("cupom com combo: o servidor marca o combo como não cumulativo (o pedido descarta o cupom)", () => {
  const [drops, flormed] = Object.entries(FLORMED_PET_BY_DROPS)[0];
  const r = calculateSelectedOffers([line(flormed), line(drops)], [{ code: COMBO_V42_FLORMED_FLORAL, productSlugs: [flormed, drops] }]);
  assert.equal(r.comboNoCoupon, true);
  assert.match(read("src/app/api/orders/create/route.ts"), /comboV42Result\?\.comboNoCoupon\)\s*\{\s*body\.couponCode = null;/);
});

test("sem Flormed par: o bloco não aparece", () => {
  const withoutPair = bioProducts.filter((p) => p.slug.startsWith("pet-floral-em-gotas-") && !FLORMED_PET_BY_DROPS[p.slug]);
  assert.ok(withoutPair.length >= 10);
  for (const p of withoutPair) assert.equal(comboV42ViewFor(p.slug), null, p.slug);
});

test("página: botão do avulso primeiro e igual; bloco depois dos botões; Flormed com a lista aberta", () => {
  const actions = read("src/components/product/ProductPurchaseActions.tsx");
  const buttons = actions.indexOf('data-testid="adicionar-sacola"');
  const buyNow = actions.indexOf("Comprar agora", buttons);
  const block = actions.indexOf("<FlormedPairHighlight");
  assert.ok(buttons > 0 && buyNow > buttons && block > buyNow, "bloco depois de Adicionar à sacola e Comprar agora");
  assert.match(actions, /chosenCombo \? "Adicionar combo" : "Adicionar à sacola"/, "botão do avulso igual");
  assert.match(actions, /index !== duoIndex && index !== pairIndex/, "o par não repete na lista");
  assert.match(actions, /startOpen = FLORMED_PET_V42\.includes\(product\.productSlug\)/);
  assert.match(read("src/components/product/ComboSuggestionsV42.tsx"), /useState\(startOpen\)/);
});

test("texto do bloco: nome dos produtos, Flormed em gotas na bisnaga, sem preço fixo, sem percentual, sem promessa, sem link na bio", () => {
  const block = read("src/components/product/FlormedPairHighlight.tsx");
  const visible = block.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const text of ["Combo Flormed Pet + Floral Pet", "floral em gotas, na bisnaga, sem álcool", "Economize", "no Pix", "frete econômico grátis", "Levar o combo"]) {
    assert.ok(visible.includes(text), text);
  }
  assert.ok(visible.includes("comboV42Numbers(slugs, combo.percent, items)") && visible.includes("pixPrice(priceCents)"), "conta do sistema");
  assert.ok(!/R\$\s?\d/.test(visible), "preço escrito à mão");
  assert.ok(!/\d\s?%|combo\.percent\}%|percent}\s*%/.test(visible.replace("comboV42Numbers(slugs, combo.percent, items)", "")), "percentual");
  assert.ok(!/cura|trata|resolve|acalma|link na bio/i.test(visible), "promessa ou link na bio");
  assert.ok(!/truncate|line-clamp|whitespace-nowrap/.test(visible), "texto cortado no celular");
});
