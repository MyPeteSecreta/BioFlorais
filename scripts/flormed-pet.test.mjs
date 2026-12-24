// Flormed Pet na Bio (Luis, 24/12): 11 produtos, preço, fotos, ligação com o floral Pet em gotas, feeds, Meta e sitemap.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { bioProducts, getProduct, getLine } from "@/lib/catalog/bio-products";
import { FLORMED_PET_BY_DROPS, flormedPetCounterpart } from "@/lib/catalog/flormed-pet-pairs";
import { META_CONTENT_IDS } from "@/lib/feeds/meta-content-ids";
import { getProductEditorialContent } from "@/lib/content/product-content";

const pets = bioProducts.filter((p) => p.slug.startsWith("pet-flormed-"));

test("Flormed Pet: os 11 da My Pet, linha Pet, R$ 29,90, 31 g, foto que existe", () => {
  assert.equal(pets.length, 11);
  assert.deepEqual(pets.map((p) => p.slug.replace("pet-flormed-", "")).sort(), [
    "agressividade", "ansiedade", "carencia-e-sindrome-do-abandono", "coprofagia", "filhotes", "hiperatividade",
    "lambedura", "latido-excessivo", "medo", "rescue", "stress",
  ]);
  for (const p of pets) {
    assert.equal(p.lineSlug, "pet", p.slug);
    assert.equal(p.priceCents, 2990, p.slug);
    assert.equal(p.content, "31 g", p.slug);
    assert.ok(p.name.startsWith("Flormed Pet "), p.slug);
    assert.ok(existsSync(new URL(`../public${p.image}`, import.meta.url)), p.image);
    assert.ok(getProductEditorialContent(p.slug)?.about, `texto: ${p.slug}`);
  }
  assert.equal(getLine("pet").productCount, bioProducts.filter((p) => p.lineSlug === "pet").length, "contador da linha Pet");
});

test("Flormed Pet: texto sem promessa de saúde e com o aviso de não ser medicamento", () => {
  for (const p of pets) {
    const c = getProductEditorialContent(p.slug);
    const all = Object.values(c).join(" ");
    assert.ok(!/\b(cura|curar|trata|tratamento|elimina|acaba com|garante)\b/i.test(all), p.slug);
    assert.match(c.importantNote, /não é um medicamento/);
  }
});

test("ligação gotas <-> Flormed Pet: 11 pares, nos dois sentidos, entre produtos que existem", () => {
  assert.equal(Object.keys(FLORMED_PET_BY_DROPS).length, 11);
  for (const [drops, flormed] of Object.entries(FLORMED_PET_BY_DROPS)) {
    assert.ok(getProduct(drops), drops);
    assert.ok(getProduct(flormed), flormed);
    assert.equal(flormedPetCounterpart(drops), flormed);
    assert.equal(flormedPetCounterpart(flormed), drops);
  }
  assert.equal(flormedPetCounterpart("pet-floral-em-gotas-viagens"), null);
  const page = readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /flormedPetCounterpart\(product\.slug\)/);
  assert.match(page, /link-outra-versao-pet/);
});

test("Flormed Pet: código da Meta próprio (BF0257 a BF0267) e card da linha", () => {
  const ids = pets.map((p) => META_CONTENT_IDS[p.slug]);
  assert.deepEqual([...ids].sort(), Array.from({ length: 11 }, (_, i) => `BF0${257 + i}`));
  const line = readFileSync(new URL("../src/app/linha/[slug]/page.tsx", import.meta.url), "utf8");
  for (const p of pets) {
    const card = `/cardprodutos/floralpet/${p.slug.replace("pet-flormed-", "flormed-pet-")}.webp`;
    assert.ok(line.includes(`"${p.slug}": "${card}"`), p.slug);
    assert.ok(existsSync(new URL(`../public${card}`, import.meta.url)), card);
  }
});
