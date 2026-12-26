// Página humana (BIO-2601, 26/12/2026): melhorias 1 a 5 de PAGINA_HUMANA_X_PET_26_12.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { humanFlormedCounterpart, twoFloralsShippingLine, momentLineFor } from "@/lib/content/human-floral-extras";
import { trustBadges } from "@/lib/product-conversion";
import { getProduct } from "@/lib/catalog/bio-products";

const PROMISE = /cura|trata|elimina|acaba com|garant|resolve/i;

test("momento de uso: Sono, Ansiedade e Rescue com o texto aprovado, sem promessa", () => {
  assert.equal(momentLineFor("adulto-floral-em-gotas-sono"), "Para a hora de desacelerar e fazer o seu ritual da noite.");
  assert.equal(momentLineFor("adulto-floral-em-gotas-sensacao-de-ansiedade"), "Para os dias de lista longa e cabeça acelerada.");
  assert.equal(momentLineFor("adulto-floral-em-gotas-rescue"), "Para ter por perto nos dias de imprevisto e emoção forte.");
  assert.equal(momentLineFor("pet-floral-em-gotas-ansiedade"), null);
  for (const s of ["sono", "sensacao-de-ansiedade", "rescue"]) assert.doesNotMatch(momentLineFor(`adulto-floral-em-gotas-${s}`), PROMISE);
});

test("2 florais = frete grátis só no floral adulto em gotas abaixo de R$ 70", () => {
  assert.equal(
    twoFloralsShippingLine("adulto-floral-em-gotas-sono", 3590),
    "Frete grátis a partir de R$ 70 · levando 2 florais (R$ 71,80) você já chega lá",
  );
  assert.equal(twoFloralsShippingLine("adulto-floral-em-gotas-sono", 3000), null);
  assert.equal(twoFloralsShippingLine("adulto-floral-em-gotas-sono", 7500), null);
  assert.equal(twoFloralsShippingLine("pet-floral-em-gotas-ansiedade", 3590), null);
  assert.equal(twoFloralsShippingLine("adulto-floral-em-gotas-sono", null), null);
});

test("Também em Flormed: Sono, Ansiedade e Stress apontam para Flormed que existe; Rescue fica sem", () => {
  for (const s of ["sono", "sensacao-de-ansiedade", "stress"]) {
    const slug = humanFlormedCounterpart(`adulto-floral-em-gotas-${s}`);
    assert.ok(slug && getProduct(slug), s);
    assert.match(getProduct(slug).name, /^Flormed /);
  }
  assert.equal(humanFlormedCounterpart("adulto-floral-em-gotas-rescue"), null);
});

test("desde 1997 perto do preço no floral humano; pet igual a antes", () => {
  const human = trustBadges({ lineSlug: "adulto", category: "Floral em gotas" }).map((b) => b.label);
  assert.ok(human.includes("Bio Florais desde 1997"));
  const pet = trustBadges({ lineSlug: "pet", category: "Floral em gotas" }).map((b) => b.label);
  assert.ok(!pet.includes("Bio Florais desde 1997"));
});

test("descrição do Sono começa pela situação e o aviso fica no fim", () => {
  const src = fs.readFileSync(new URL("../src/lib/content/product-content.ts", import.meta.url), "utf8");
  assert.ok(src.includes("\"Descrição Para as noites em que preocupação, medo e insegurança atrapalham o descanso."));
  assert.ok(src.includes("Floral não é medicamento e não é calmante. Se o sono mudar de forma persistente, procure um médico.\""));
});

test("página do produto usa a frase do momento e o par humano", () => {
  const page = fs.readFileSync(new URL("../src/app/produto/[slug]/page.tsx", import.meta.url), "utf8");
  assert.ok(page.includes("humanFlormedCounterpart(product.slug)"));
  assert.ok(page.includes("data-testid=\"momento-de-uso\""));
});
