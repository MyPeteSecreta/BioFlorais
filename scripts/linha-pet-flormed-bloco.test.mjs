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
