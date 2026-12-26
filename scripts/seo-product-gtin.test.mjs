/*
 * EAN nos dados estruturados da página do produto (Product.gtin13, 25/12/2026): mesmo código do feed do Google/Meta, dígito
 * verificador válido, e produto sem EAN confirmado fica SEM o campo (33 das 36 Virtudes Divinas, por exemplo).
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

test("os 11 Flormed Pet têm EAN próprio, e quem não tem fonte fica sem o campo", () => {
  const flormed = bioProducts.filter((p) => p.slug.startsWith("pet-flormed-"));
  assert.equal(flormed.length, 11);
  assert.equal(new Set(flormed.map((p) => siteGtinFor(p.slug))).size, 11);
  for (const product of flormed) assert.ok(isValidGtin13(siteGtinFor(product.slug)), product.slug);
  assert.equal(siteGtinFor("pet-flormed-stress"), "7898552639112");
  assert.equal(siteGtinFor("virtudes-nao-cadastrada"), null);
  assert.equal(siteGtinFor("produto-que-nao-existe"), null);
});

test("a página do produto põe gtin13 no Product só quando há EAN", () => {
  const page = fs.readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /siteGtinFor\(shown\.slug\) \? \{ gtin13: siteGtinFor\(shown\.slug\) \} : \{\}/);
});
