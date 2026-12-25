/** 25/12: o link da vitrine do perfume pet de 500 ml abre a página no 500 ml, com o mesmo preço da vitrine. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const page = fs.readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("o endereço -500ml leva o tamanho para a página base", () => {
  assert.ok(page.includes('{ ...query, tamanho: "500ml" }'));
  assert.ok(page.includes('perfume500 && query.tamanho === "500ml" ? perfume500 : product'));
});

test("preço do topo, dados estruturados e medição usam o tamanho aberto", () => {
  for (const part of ["sku: shown.slug", "price: (shown.priceCents / 100)", "<ViewContentEvent slug={shown.slug}", "priceCents={shown.priceCents}\n                slug={shown.slug}\n                withPix"]) {
    assert.ok(page.includes(part), part);
  }
});

test("o endereço oficial da página continua sendo o da base", () => {
  assert.ok(page.includes("alternates: { canonical: `/produto/${product.slug}` }"));
});

test("sem foto do 500 ml a página avisa que a foto é do 120 ml; no 500 ml o quadro dele vem primeiro", () => {
  assert.ok(page.includes('perfume500 && getPetPerfume500Gallery().length === 0') && page.includes("Foto do frasco de 120 ml."));
  assert.ok(page.includes('shown === perfume500 ? " order-first" : ""'));
});
