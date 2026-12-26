// SEO Bio, lote 2 (24/12): páginas de venda Ansiedade Pet, Sensação de Ansiedade e Linha Pet. Tamanhos de busca, nenhuma
// promessa de saúde, gotas e composição iguais ao cadastro, nenhum preço escrito à mão e links que existem.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const { PRODUCT_SALES_SEO, LINE_SALES_SEO, productSalesSeo, lineSalesSeo } = await import("../src/lib/seo/sales-pages.ts");
const { GUIDES } = await import("../src/lib/content/guides.ts");
const { TOPIC_GUIDES } = await import("../src/lib/content/topic-guides.ts");
const { bioLines, bioProducts } = await import("../src/lib/catalog/bio-products.ts");
const { productEditorialContent } = await import("../src/lib/content/product-content.ts");

const PROMISE = /\b(calmante|cura|curar|trata\b|tratamento|alivia|combate|elimina|ansiol[ií]tico natural|comprovad|cient[ií]fic|garant|resultado em|melhor que|eficaz)/i;
const productSlugs = new Set(bioProducts.map((product) => product.slug));
const guidePaths = new Set([...GUIDES, ...TOPIC_GUIDES].map((guide) => `/guia/${guide.slug}`));
const linePaths = new Set(bioLines.map((line) => `/linha/${line.slug}`));
const pathExists = (path) =>
  (path.startsWith("/produto/") && productSlugs.has(path.slice("/produto/".length))) || guidePaths.has(path) || linePaths.has(path);

test("páginas de venda de produto: tamanhos, sem promessa, sem preço escrito, links que existem", () => {
  assert.deepEqual(Object.keys(PRODUCT_SALES_SEO).sort(), ["adulto-floral-em-gotas-sensacao-de-ansiedade", "pet-floral-em-gotas-ansiedade"]);
  for (const [slug, page] of Object.entries(PRODUCT_SALES_SEO)) {
    assert.ok(productSlugs.has(slug), slug);
    assert.equal(productSalesSeo(slug), page);
    assert.ok(page.title.length <= 65 && page.title.endsWith("| Bio Florais"), slug + " título");
    assert.ok(page.description.length >= 100 && page.description.length <= 160, slug + " descrição " + page.description.length);
    assert.ok(page.faq.length >= 4, slug + " perguntas");
    const all = JSON.stringify(page);
    assert.ok(!PROMISE.test(all), slug + " promessa: " + all.match(PROMISE)?.[0]);
    assert.ok(!/R\$\s?\d/.test(all), slug + " preço escrito à mão");
    assert.ok(/sem álcool/i.test(page.intro) && /31 ml/.test(page.intro), slug + " abertura sem 31 ml/sem álcool");
    for (const link of page.links) assert.ok(pathExists(link.path), slug + " link " + link.path);
    // Composição e "sem álcool" iguais ao cadastro.
    const ingredients = productEditorialContent[slug].ingredients;
    assert.ok(!/álcool/i.test(ingredients), slug + " cadastro com álcool");
  }
  assert.equal(productSalesSeo("adulto-floral-em-gotas-rescue"), null);
});

test("Ansiedade Pet: gotas por porte e bebedouro iguais ao modo de uso do cadastro", () => {
  const page = PRODUCT_SALES_SEO["pet-floral-em-gotas-ansiedade"];
  const howToUse = productEditorialContent["pet-floral-em-gotas-ansiedade"].howToUse;
  for (const piece of ["2 gotas, 3 vezes ao dia", "10 gotas em 300 ml", "4 gotas, 3 vezes ao dia", "20 gotas", "6 gotas, 3 vezes ao dia", "30 gotas", "2 vezes ao dia"]) {
    assert.ok(howToUse.includes(piece), "cadastro mudou: " + piece);
  }
  const faq = page.faq.map((item) => item.answer).join(" ");
  for (const piece of ["2 gotas 3 vezes ao dia", "4 gotas 3 vezes ao dia", "6 gotas 3 vezes ao dia", "10 gotas", "20 gotas", "30 gotas", "300 ml", "2 vezes ao dia"]) {
    assert.ok(faq.includes(piece), "pergunta sem: " + piece);
  }
  assert.match(productEditorialContent["pet-floral-em-gotas-ansiedade"].indication, /cães e gatos/);
  assert.equal(bioProducts.find((product) => product.slug === "pet-snack-floral-ansiedade").content, "40 g");
});

test("Sensação de Ansiedade: dose, flores e aviso iguais ao cadastro; Dose Única com álcool e 7 ml", () => {
  const page = PRODUCT_SALES_SEO["adulto-floral-em-gotas-sensacao-de-ansiedade"];
  const editorial = productEditorialContent["adulto-floral-em-gotas-sensacao-de-ansiedade"];
  assert.match(editorial.howToUse, /4 gotas três vezes ao dia/);
  assert.ok(page.faq[0].answer.startsWith("4 gotas, três vezes ao dia"));
  for (const flower of ["Genái", "Nivus", "Alba"]) assert.ok(editorial.ingredients.includes(flower) && page.intro.includes(flower), flower);
  const all = JSON.stringify(page);
  // BIO-2603 (Luis 26/12): aviso fora do destaque (abertura), mas continua embaixo: pergunta frequente e quadro "Importante".
  assert.ok(!/medicamento|não substitui|da doença/i.test(page.intro), "aviso voltou para a abertura");
  assert.ok(/não é ansiolítico, não é medicamento e não substitui acompanhamento/i.test(all));
  assert.match(editorial.importantNote, /NÃO É UM MEDICAMENTO/);
  assert.equal(bioProducts.find((product) => product.slug === "dose-unica-floral-dose-unica-ansiedade").content, "7 ml");
  assert.ok(/contém álcool/.test(all));
});

test("Linha Pet: abertura sem promessa, nomes que existem, guias que existem; título e descrição da linha intactos", () => {
  const line = LINE_SALES_SEO.pet;
  assert.equal(lineSalesSeo("pet"), line);
  assert.equal(lineSalesSeo("infantil"), null);
  assert.ok(line.cardNameAndPrice);
  assert.ok(!PROMISE.test(JSON.stringify(line)) && !/R\$\s?\d/.test(line.intro));
  assert.ok(!/fogos/i.test(line.intro), "sem fogos (Luis 24/12)");
  // BIO-2603 (Luis 26/12): aviso fora da abertura, no fim da mesma página, legível.
  assert.ok(!/medicamento|não substitui/i.test(line.intro), "aviso voltou para a abertura");
  assert.equal(line.notice, "Floral não é medicamento e não substitui o veterinário.");
  const linePage = read("src/app/linha/[slug]/page.tsx");
  assert.ok(linePage.indexOf('data-testid="aviso-linha"') > linePage.indexOf('data-testid="guias-linha"'), "aviso embaixo, depois dos guias");
  const petNames = new Set(bioProducts.filter((product) => product.lineSlug === "pet").map((product) => product.name));
  for (const name of ["Ansiedade", "Medo", "Carência e Síndrome do Abandono", "Latido Excessivo", "Viagens", "Adaptação a um Novo Lar"]) {
    assert.ok(petNames.has(name) && line.intro.includes(name), name);
  }
  assert.ok(bioProducts.filter((product) => product.lineSlug === "pet" && product.category === "Floral em gotas" && !/flormed/.test(product.slug)).every((product) => product.content === "31 ml"));
  for (const guide of line.guides) assert.ok(pathExists(guide.path), guide.path);
});

test("Linha Adulto (26/12): só o bloco de guias, sem abertura nova e sem mudar os cartões; todos os guias existem", () => {
  const line = LINE_SALES_SEO.adulto;
  assert.equal(lineSalesSeo("adulto"), line);
  assert.equal(line.intro, undefined);
  assert.equal(line.cardNameAndPrice, false);
  assert.ok(!PROMISE.test(JSON.stringify(line)));
  assert.ok(line.guides.length >= 5);
  for (const guide of line.guides) assert.ok(pathExists(guide.path), guide.path);
  assert.ok(read("src/app/linha/[slug]/page.tsx").includes("{sales?.intro && ("), "linha sem abertura não mostra parágrafo vazio");
});

test("páginas usam os textos: título/descrição, abertura, perguntas com FAQPage, cartões com nome e preço do catálogo", () => {
  const product = read("src/app/produto/[slug]/page.tsx");
  assert.ok(product.includes("const sales = productSalesSeo(product.slug);"));
  assert.ok(product.includes("sales?.title ??") && product.includes("sales?.description ?? productDescription("));
  assert.ok(product.includes('data-testid="abertura-venda"') && product.includes('data-testid="perguntas-venda"') && product.includes('"@type": "FAQPage"'));
  const linePage = read("src/app/linha/[slug]/page.tsx");
  assert.ok(linePage.includes("const sales = lineSalesSeo(slug);"));
  assert.ok(linePage.includes('data-testid="abertura-linha"') && linePage.includes('data-testid="guias-linha"'));
  assert.ok(linePage.includes("<CampaignPriceInline priceCents={card.product.priceCents} slug={card.product.slug} />"), "preço vem do catálogo");
});
