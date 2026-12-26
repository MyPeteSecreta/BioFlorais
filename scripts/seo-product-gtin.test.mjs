/*
 * EAN nos dados estruturados da página do produto (Product.gtin13, 25/12/2026): mesmo código do feed do Google/Meta, dígito
 * verificador válido, e produto sem EAN confirmado fica SEM o campo (os 11 Flormed Pet não têm fonte confirmada).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { bioProducts } from "../src/lib/catalog/bio-products.ts";
import { isValidGtin13, siteGtinFor } from "../src/lib/catalog/ean.ts";
import { FEED_GTIN } from "../src/lib/feeds/products.ts";

test("o EAN da página é o mesmo do feed, sempre válido", () => {
  for (const product of bioProducts) {
    const gtin = siteGtinFor(product.slug);
    assert.equal(gtin, FEED_GTIN[product.slug] ?? null, product.slug);
    if (gtin) assert.ok(isValidGtin13(gtin), product.slug);
  }
});

test("sem EAN confirmado, sem campo: os 11 Flormed Pet", () => {
  const semFonte = bioProducts.filter((p) => p.slug.startsWith("pet-flormed-"));
  assert.equal(semFonte.length, 11);
  for (const product of semFonte) assert.equal(siteGtinFor(product.slug), null, product.slug);
  assert.equal(siteGtinFor("produto-que-nao-existe"), null);
});

test("a página do produto põe gtin13 no Product só quando há EAN", () => {
  const page = fs.readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /siteGtinFor\(shown\.slug\) \? \{ gtin13: siteGtinFor\(shown\.slug\) \} : \{\}/);
});
