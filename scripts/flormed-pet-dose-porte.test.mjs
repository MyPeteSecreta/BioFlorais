// Flormed Pet: dose pelo porte, como nas artes da caixa (provas da gráfica de 09/02/2026, 11 de 11): 2, 4 ou 6 gotas, 3 vezes ao dia;
// no pote, 4, 8 ou 12 gotas trocando a água 2 vezes ao dia. Nenhuma dose única ("4 gotas" para todos). Quantidade de água do pote: ausente na caixa.
import test from "node:test";
import assert from "node:assert/strict";
import { bioProducts } from "@/lib/catalog/bio-products";
import { getProductEditorialContent } from "@/lib/content/product-content";
import { shortHowToUse } from "@/lib/product-conversion";

const pets = bioProducts.filter((p) => p.slug.startsWith("pet-flormed-"));

test("Flormed Pet: os 11 com os três portes, direto e no pote", () => {
  assert.equal(pets.length, 11);
  for (const p of pets) {
    const how = getProductEditorialContent(p.slug)?.howToUse ?? "";
    assert.match(how, /gatos e cães pequenos, 2 gotas/, p.slug);
    assert.match(how, /cães médios, 4 gotas/, p.slug);
    assert.match(how, /cães grandes, 6 gotas/, p.slug);
    assert.match(how, /3 vezes ao dia/, p.slug);
    assert.match(how, /4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia/, p.slug);
  }
});

test("Flormed Pet: nenhuma dose única e nenhuma quantidade de água inventada", () => {
  for (const p of pets) {
    const how = getProductEditorialContent(p.slug)?.howToUse ?? "";
    assert.doesNotMatch(how, /^Dar 4 gotas/, p.slug);
    assert.doesNotMatch(how, /diluídas na água/, p.slug);
    assert.doesNotMatch(how, /\d+\s*ml/i, p.slug);
  }
});

test("Flormed Pet: o 'como usar' curto perto da compra leva os três portes inteiros", () => {
  for (const p of pets) {
    const short = shortHowToUse(getProductEditorialContent(p.slug)?.howToUse);
    assert.equal(short, "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas.", p.slug);
  }
});

test("Florais Pet em gotas: dose intocada (não é o Flormed Pet)", () => {
  const drops = bioProducts.filter((p) => p.slug.startsWith("pet-floral-em-gotas-"));
  assert.ok(drops.length > 0);
  for (const p of drops) {
    const how = getProductEditorialContent(p.slug)?.howToUse ?? "";
    assert.doesNotMatch(how, /Pelo porte, 3 vezes ao dia: gatos e cães pequenos/, p.slug);
  }
});
