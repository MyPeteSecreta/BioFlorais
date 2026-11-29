// Item 64: llms.txt só com fatos do site, dados da empresa nos dados estruturados e canonical nas páginas institucionais.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { buildLlmsTxt, HEALTH_NOTICE } from "../src/lib/seo/llms.ts";
import { organizationJsonLd } from "../src/lib/seo/structured-data.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SITE = "https://www.bioflorais.com.br";

test("llms.txt: marca, aviso, contato, todas as linhas e mapa do site; sem promessa de saúde", () => {
  const text = buildLlmsTxt(SITE);
  assert.ok(text.startsWith("# Bio Florais\n") && text.includes(HEALTH_NOTICE) && text.includes("(21) 3955-3713"));
  assert.equal((text.match(/\/linha\//g) ?? []).length, 11);
  assert.ok(text.includes(`${SITE}/sitemap.xml`) && text.includes("R$ 70,00"));
  assert.ok(!/\b(cura|curar|trata|tratamento de|alivia|combate|elimina|ansiedade|depress)/i.test(text));
  assert.ok(read("src/app/llms.txt/route.ts").includes('"text/plain; charset=utf-8"'));
});

test("empresa nos dados estruturados e canonical nas páginas institucionais", () => {
  const organization = organizationJsonLd(SITE);
  assert.equal(organization.legalName, "Pharma e Natural Distribuidora Ltda.");
  assert.equal(organization.contactPoint.telephone, "+55-21-3955-3713");
  for (const path of ["terapia-floral", "frete-e-entrega", "trocas-e-devolucoes", "sobre"]) {
    assert.ok(read(`src/app/${path}/page.tsx`).includes(`canonical: "/${path}"`), path);
  }
});
