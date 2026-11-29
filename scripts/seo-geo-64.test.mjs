// Item 64: llms.txt só com fatos do site, dados da empresa nos dados estruturados e canonical nas páginas institucionais.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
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

const { GUIDES, guideForProduct } = await import("../src/lib/content/guides.ts");
const { bioProducts } = await import("../src/lib/catalog/bio-products.ts");
const { productEditorialContent } = await import("../src/lib/content/product-content.ts");

test("guias: resposta no começo, rótulo sem reescrever, aviso, links que existem e nenhuma promessa", () => {
  const slugs = new Set(bioProducts.map((product) => product.slug));
  for (const guide of GUIDES) {
    assert.ok(slugs.has(guide.productSlug) && guideForProduct(guide.productSlug) === guide);
    assert.ok(guide.answer.length <= 320 && guide.answer.includes("Não é medicamento"), "resposta curta com o aviso");
    assert.ok(guide.faq.length >= 6);

    const label = productEditorialContent[guide.productSlug];
    const letters = (value) => value.toLowerCase().replace(/[^a-zà-ú0-9]/g, "");
    assert.ok(letters(guide.howToUse) === letters(label.howToUse), "modo de uso igual ao cadastro");
    assert.ok(letters(guide.ingredients) === letters(label.ingredients), "composição igual ao cadastro");

    const everything = JSON.stringify([guide.title, guide.description, guide.answer, guide.faq, guide.related]);
    assert.ok(!/\b(cura|curar|trata\b|alivia|combate|elimina|melhora o sono|ins[oô]nia|ansiedade|depress|comprovad|estudo|cient[ií]fic|depoimento)/i.test(everything), guide.slug);

    for (const item of guide.related) {
      const [, kind, slug] = item.path.split("/");
      if (kind === "produto") assert.ok(slugs.has(slug), item.path);
    }
  }
  const page = read("src/app/guia/[slug]/page.tsx");
  assert.ok(page.indexOf('data-testid="resposta-curta"') < page.indexOf("Como usar, conforme o rótulo") && page.includes("HEALTH_NOTICE") && page.includes('"FAQPage"'));
  assert.ok(read("src/app/sitemap.ts").includes("/guia/${guide.slug}"));
  assert.ok(buildLlmsTxt(SITE, GUIDES).includes(`${SITE}/guia/floral-sono`));
});

test("guias: foto do produto inteira (medidas reais, sem corte); no Sono, a ambientada", async () => {
  const { default: sharp } = await import("sharp");
  for (const guide of GUIDES) {
    const file = new URL(`../public${guide.image.src}`, import.meta.url);
    assert.ok(existsSync(file), guide.image.src);
    const meta = await sharp(fileURLToPath(file)).metadata();
    assert.deepEqual([meta.width, meta.height], [guide.image.width, guide.image.height]);
  }
  assert.equal(GUIDES[0].image.src, "/products/floral-adulto/sono/sono.png");
  const page = read("src/app/guia/[slug]/page.tsx");
  assert.ok(page.includes("h-auto w-full") && !page.includes("object-cover"));
});
