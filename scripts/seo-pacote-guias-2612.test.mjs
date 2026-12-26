// Pacote de guias Bio (SEO Bio, 26/12/2026): 4 guias humanos, 6 guias que tinham 1 link só, mapa do site e llms.txt.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";

const { GUIDES } = await import("../src/lib/content/guides.ts");
const { TOPIC_GUIDES } = await import("../src/lib/content/topic-guides.ts");
const { PRODUCT_SALES_SEO, LINE_SALES_SEO } = await import("../src/lib/seo/sales-pages.ts");
const { bioProducts, bioLines } = await import("../src/lib/catalog/bio-products.ts");
const { buildLlmsTxt, isPetGuide } = await import("../src/lib/seo/llms.ts");
const { default: sitemap } = await import("../src/app/sitemap.ts");

const SITE = "https://www.bioflorais.com.br";
const ALL = [...GUIDES, ...TOPIC_GUIDES];
const HUMANOS = ["floral-sono", "floral-sensacao-de-ansiedade", "floral-rescue", "floral-reducao-de-peso"];
const ERAM_1_LINK = ["floral-autoestima", "floral-momento-do-estudante", "floral-reequilibrio-dos-chakras", "floral-hiperatividade-pet", "como-dar-floral-ao-pet", "florais-para-gatos"];

const files = (dir) => readdirSync(dir).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
});
const SRC = files(new URL("../src", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")).map((path) => readFileSync(path, "utf8")).join("\n");

test("os 4 guias humanos existem, com produto de 31 ml da linha Adulto", () => {
  for (const slug of HUMANOS) {
    const guide = GUIDES.find((item) => item.slug === slug);
    assert.ok(guide, slug);
    const product = bioProducts.find((item) => item.slug === guide.productSlug);
    assert.equal(product.line, "Adulto", slug);
    assert.equal(product.content, "31 ml", slug);
    assert.match(guide.labelNotice, /não é um medicamento/i, slug);
    assert.equal(guide.related[0].path, `/produto/${guide.productSlug}`, slug + ": o 1º link é o de comprar");
  }
});

test("todo guia recebe pelo menos 3 links internos (página do produto conta 1 nos guias de produto)", () => {
  for (const guide of ALL) {
    const fixed = SRC.split(`"/guia/${guide.slug}"`).length - 1;
    const fromProduct = GUIDES.includes(guide) ? 1 : 0;
    assert.ok(fixed + fromProduct >= 3, `${guide.slug}: ${fixed + fromProduct}`);
  }
  for (const slug of ERAM_1_LINK) assert.ok(ALL.some((guide) => guide.slug === slug), slug);
});

test("nenhum link quebrado nos guias, nas páginas de venda e nas linhas", () => {
  const products = new Set(bioProducts.map((item) => item.slug));
  const lines = new Set(bioLines.map((item) => item.slug));
  const guides = new Set(ALL.map((item) => item.slug));
  const paths = [
    ...ALL.flatMap((guide) => guide.related.map((item) => item.path)),
    ...Object.values(PRODUCT_SALES_SEO).flatMap((page) => page.links.map((item) => item.path)),
    ...Object.values(LINE_SALES_SEO).flatMap((page) => page.guides.map((item) => item.path)),
  ];
  for (const path of paths) {
    const [, kind, rest = ""] = path.split("#")[0].split("/");
    if (kind === "produto") assert.ok(products.has(rest), path);
    else if (kind === "linha") assert.ok(lines.has(rest), path);
    else if (kind === "guia") assert.ok(guides.has(rest), path);
    else assert.ok(["terapia-floral", "quiz", "combos", "sobre"].includes(kind), path);
  }
  for (const line of Object.keys(LINE_SALES_SEO)) assert.ok(lines.has(line), line);
});

test("mapa do site: todos os guias, sem repetição, com a data da revisão", () => {
  const map = sitemap();
  const urls = map.map((item) => item.url);
  assert.equal(new Set(urls).size, urls.length, "endereço repetido");
  for (const guide of ALL) {
    const item = map.find((entry) => entry.url === `${SITE}/guia/${guide.slug}`);
    assert.ok(item, guide.slug);
    assert.equal(item.lastModified, guide.updatedAt, guide.slug);
  }
});

test("llms.txt: guias de pessoas e de pets em blocos separados, todos presentes", () => {
  const text = buildLlmsTxt(SITE, ALL);
  const people = text.indexOf("## Guias: florais para pessoas");
  const pets = text.indexOf("## Guias: florais para pets (cães e gatos)");
  assert.ok(people > 0 && pets > people);
  for (const guide of ALL) {
    const at = text.indexOf(`${SITE}/guia/${guide.slug})`);
    assert.ok(at > 0, guide.slug);
    assert.equal(at > pets, isPetGuide(guide.slug), guide.slug);
  }
  for (const slug of HUMANOS) assert.equal(isPetGuide(slug), false, slug);
});
