/*
 * GER-2618 item 9 (26/12): no feed, o Perfume Spray Pet 500 ml aponta direto para o endereço final
 * (página do perfume já no tamanho 500 ml), sem o desvio temporário (307) da página /produto/<slug>-500ml.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { bioProducts } from "../src/lib/catalog/bio-products.ts";
import { buildFeedItem, feedProductPath } from "../src/lib/feeds/products.ts";

const BASE = "https://www.bioflorais.com.br";
const items = bioProducts.map((product) => [product, buildFeedItem(product, BASE, () => "/img.jpg")]).filter(([, item]) => item);

test("feed: Perfume Pet 500 ml com o endereço final (?tamanho=500ml), preço do 500 ml; nenhum link do feed passa pelo desvio", () => {
  const perfume500 = items.filter(([product]) => /^cosmeticos-pet-perfume-spray-.*-500ml$/.test(product.slug));

  assert.equal(perfume500.length, 3, "agressividade, ansiedade e filhotes (rescue e tristeza seguem fora pela regra de nome)");
  for (const [product, item] of perfume500) {
    assert.equal(item.link, `${BASE}/produto/${product.slug.slice(0, -6)}?tamanho=500ml`);
    assert.equal(item.price, `${(product.priceCents / 100).toFixed(2)} BRL`);
  }
  assert.ok(items.every(([, item]) => !/-500ml$/.test(new URL(item.link).pathname)), "nenhum link do 500 ml que desvia (o galão de 5 L só entra com foto própria)");
});

test("feed: os demais produtos seguem /produto/<slug>", () => {
  for (const [product, item] of items.filter(([product]) => !product.slug.endsWith("-500ml"))) assert.equal(item.link, `${BASE}/produto/${product.slug}`);
  assert.equal(feedProductPath("adulto-floral-em-gotas-sono"), "/produto/adulto-floral-em-gotas-sono");
});

test("o endereço final do feed é o mesmo do desvio da página (mesma regra, mesmo parâmetro)", () => {
  const page = fs.readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8");

  assert.match(page, /slug\.endsWith\("-500ml"\)[\s\S]{0,300}redirect\(forwardQuery\(`\/produto\/\$\{slug\.slice\(0, -6\)\}`, \{ \.\.\.query, tamanho: "500ml" \}\)\)/);
  assert.match(page, /query\.tamanho === "500ml"/);
});
