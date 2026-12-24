// Item 64, lote 2: guias por assunto (Bio Florais x Florais de Bach; Florais e álcool). Sem promessa, sem recado interno,
// links que existem, álcool conferido no cadastro e nada repetido dos guias de produto.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { buildLlmsTxt } from "../src/lib/seo/llms.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SITE = "https://www.bioflorais.com.br";

const { TOPIC_GUIDES, findTopicGuide } = await import("../src/lib/content/topic-guides.ts");
const { GUIDES } = await import("../src/lib/content/guides.ts");
const { bioLines, bioProducts } = await import("../src/lib/catalog/bio-products.ts");
const { productEditorialContent } = await import("../src/lib/content/product-content.ts");

const text = (guide) => JSON.stringify([guide.title, guide.description, guide.answer, guide.sections, guide.table, guide.faq, guide.related]);

test("guias por assunto: resposta curta com aviso, tamanhos, links que existem e nenhuma promessa", () => {
  const slugs = new Set(bioProducts.map((product) => product.slug));
  for (const guide of TOPIC_GUIDES) {
    assert.equal(findTopicGuide(guide.slug), guide);
    assert.ok(!GUIDES.some((other) => other.slug === guide.slug), "slug repetido com guia de produto");
    assert.ok(guide.answer.length <= 320 && guide.answer.includes("Não é medicamento"), guide.slug + " resposta");
    assert.ok(guide.title.length <= 60 && guide.description.length <= 160, guide.slug + " título ou descrição longos");
    assert.ok(guide.faq.length >= 6, guide.slug);
    const all = text(guide);
    assert.ok(!/\b(cura|curar|trata\b|alivia|combate|elimina|melhora|ins[oô]nia|ansiedade|depress|comprovad|cient[ií]fic|depoimento|potencializ|eficaz|mais forte|melhor que|superior|primeir[oa] do brasil|pioneir|copi)/i.test(all), guide.slug);
    assert.ok(!/auditoria|a validar|a confirmar|pendente|diverg|fundador [A-Z]/.test(all), guide.slug + " recado interno");
    for (const item of [...guide.related, guide.cta]) {
      const [, kind, slug] = item.path.split("/");
      if (kind === "produto") assert.ok(slugs.has(slug), item.path);
      else if (kind === "guia") assert.ok([...GUIDES, ...TOPIC_GUIDES].some((other) => other.slug === slug), item.path);
      else if (kind === "linha") assert.ok(bioLines.some((line) => line.slug === slug), item.path);
      else assert.ok(existsSync(new URL(`../src/app/${kind}/page.tsx`, import.meta.url)), item.path);
    }
    assert.ok(buildLlmsTxt(SITE, [...GUIDES, ...TOPIC_GUIDES]).includes(`${SITE}/guia/${guide.slug}`));
  }
  assert.ok(read("src/app/sitemap.ts").includes("TOPIC_GUIDES") && read("src/app/llms.txt/route.ts").includes("TOPIC_GUIDES"));
  const page = read("src/app/guia/[slug]/page.tsx");
  assert.ok(page.includes("...TOPIC_GUIDES") && page.includes("TopicGuideView"));
  const view = read("src/app/guia/[slug]/topic-view.tsx");
  assert.ok(view.indexOf('data-testid="resposta-curta"') < view.indexOf("guide.sections") && view.includes("HEALTH_NOTICE") && view.includes('"FAQPage"') && view.includes("552139553713"));
});

test("Florais e álcool: cada linha da tabela bate com o cadastro", () => {
  const alcohol = findTopicGuide("florais-e-alcool");
  const ing = (slug) => productEditorialContent[slug]?.ingredients ?? "";
  const ofLine = (prefix) => bioProducts.filter((product) => product.slug.startsWith(prefix));
  // Gotas: nenhuma composição do cadastro cita álcool ou brandy.
  for (const prefix of ["adulto-floral-em-gotas", "teen-floral", "kids-floral", "infantil-floral", "baby-floral", "pet-floral-em-gotas", "adulto-flormed", "baby-flormed"]) {
    const products = ofLine(prefix);
    assert.ok(products.length > 0, prefix);
    for (const product of products) assert.ok(!/brandy|hidro ?alc|álcool de|etanol/i.test(ing(product.slug)) && !/(^|, ?)álcool\b/i.test(ing(product.slug)), product.slug);
  }
  // Baby e Infantil: o rótulo diz "Não contém álcool" em todos.
  for (const prefix of ["baby-floral-em-gotas", "infantil-floral-em-gotas"]) for (const product of ofLine(prefix)) assert.match(ing(product.slug), /n[ãa]o cont[ée]m [áa]lcool/i, product.slug);
  // Dose Única (7 ml): brandy a 20%.
  for (const product of ofLine("dose-unica-floral")) {
    assert.equal(product.content, "7 ml");
    assert.match(ing(product.slug), /20 ?% de Brandy/i, product.slug);
  }
  // Sprays com álcool, como diz a tabela.
  assert.match(ing("cosmeticos-pet-perfume-spray-ansiedade"), /Álcool de cereais/);
  assert.match(ing("cosmeticos-pet-floral-de-ambiente-ansiedade"), /^Álcool/);
  assert.match(ing("home-care-aromatizador-spray-bem-estar"), /Alcohol/);
  assert.equal(bioProducts.find((product) => product.slug === "home-care-aromatizador-spray-bem-estar").content, "240 ml");
  assert.equal(bioProducts.find((product) => product.slug === "cosmeticos-pet-perfume-spray-ansiedade").content, "120 ml");
  assert.equal(bioProducts.find((product) => product.slug === "virtudes-divinas-virtudes-divinas-amor").content, "15 ml");
  const rows = Object.fromEntries(alcohol.table.rows.map((row) => [row[0], row[2]]));
  assert.equal(rows["Dose Única"], "Contém álcool (brandy)");
  assert.match(alcohol.answer, /Dose Única, de 7 ml, conservada em brandy/);
  assert.match(alcohol.related.find((item) => item.path === "/linha/dose-unica").about, /contém álcool/);
  // A página da Bach não diz que todo floral é sem álcool sem a ressalva.
  const bach = findTopicGuide("bio-florais-e-florais-de-bach");
  assert.ok(/Dose Única/.test(bach.answer + JSON.stringify(bach.sections)) && !/todos os florais (são )?sem álcool/i.test(text(bach)));
});

test("guias por assunto: perguntas e textos próprios (nada repetido dos outros guias)", () => {
  const all = [...GUIDES, ...TOPIC_GUIDES];
  const questions = all.flatMap((guide) => guide.faq.map((item) => item.question.toLowerCase()));
  assert.equal(new Set(questions).size, questions.length, "pergunta repetida");
  const pieces = (guide) => {
    const words = [guide.answer, ...guide.faq.flatMap((item) => [item.question, item.answer])].join(" ").toLowerCase().match(/[a-zà-ú0-9]+/g);
    return new Set(words.slice(3).map((_, index) => words.slice(index, index + 4).join(" ")));
  };
  for (const a of TOPIC_GUIDES) {
    for (const b of all.filter((other) => other !== a)) {
      const [one, two] = [pieces(a), pieces(b)];
      const same = [...one].filter((piece) => two.has(piece)).length;
      assert.ok(same / Math.min(one.size, two.size) < 0.15, a.slug + " x " + b.slug + ": " + same);
    }
  }
});
