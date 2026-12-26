/*
 * Linha Pet (25/12/2026): bloco "Flormed Pet" com link próprio perto do topo, sem mudar a ordem dos cards em gotas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { getProductsByLine } from "../src/lib/catalog/bio-products.ts";

const page = fs.readFileSync(new URL("../src/app/linha/[slug]/page.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("a linha Pet tem os 11 Flormed Pet que o bloco lista", () => {
  const flormed = getProductsByLine("pet").filter((p) => p.slug.startsWith("pet-flormed-"));
  assert.equal(flormed.length, 11);
});

test("o bloco fica antes da grade de produtos, só na linha Pet, com âncora e link para cada produto", () => {
  const bloco = page.indexOf('id="flormed-pet"');
  const grade = page.indexOf("{/* PRODUTOS */}");
  assert.ok(bloco > 0 && grade > bloco);
  assert.match(page, /slug === "pet"\n\s+\? allLineProducts\.filter\(\(product\) => product\.slug\.startsWith\("pet-flormed-"\)\)/);
  assert.match(page, /href=\{`\/produto\/\$\{product\.slug\}`\}/);
});

test("26/12: faixa de cartões pequenos (foto do cadastro, nome curto, preço do catálogo), sem preço fixo, fora de venda não aparece", () => {
  const start = page.indexOf('id="flormed-pet"');
  const bloco = page.slice(start, page.indexOf("{/* PRODUTOS */}"));
  assert.ok(bloco.includes("Flormed Pet: seus florais de Bach em gotas, sem álcool") && bloco.includes("Bisnaga de 31 g."));
  assert.ok(bloco.includes("overflow-x-auto") && bloco.includes("lg:grid-cols-11"), "desliza no celular, uma linha no computador");
  assert.ok(bloco.includes("src={explicitProductCards[product.slug] ?? product.image}") && bloco.includes('loading="lazy"'), "capa da embalagem (ou foto do cadastro), carregada aos poucos");
  assert.ok(!/line-clamp-2 block/.test(bloco), "o corte em 2 linhas não pode ser desfeito por display:block");
  assert.ok(bloco.includes("<CampaignPriceInline priceCents={product.priceCents} slug={product.slug} />"), "preço vem do catálogo");
  assert.ok(!/R\$\s?\d|29,90|2990/.test(bloco), "nenhum preço escrito no código");
  assert.ok(!bloco.includes("flex-wrap"), "a pilha de botões saiu");
  assert.match(page, /product\.priceCents > 0 && Boolean\(product\.image\)/);
  const flormed = getProductsByLine("pet").filter((p) => p.slug.startsWith("pet-flormed-"));
  for (const p of flormed) {
    assert.equal(p.priceCents, 2990, p.slug);
    assert.ok(fs.existsSync(new URL(`../public${p.image}`, import.meta.url)), p.image);
    assert.ok(fs.existsSync(new URL(`../public/cardprodutos/floralpet/${p.slug.replace("pet-flormed-", "flormed-pet-")}.webp`, import.meta.url)), p.slug + ": capa");
  }
});
