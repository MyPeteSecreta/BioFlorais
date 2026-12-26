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
    assert.ok(guide.answer.length <= 320 && !/n[aã]o [ée] (um )?medicamento|estado de esp[ií]rito/i.test(guide.answer + " " + guide.description), guide.slug + " resposta sem destaque de medicamento (Luis 26/12)");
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
  assert.ok(!/amber|role="note"/.test(view) && view.indexOf('data-testid="aviso-rotulo"') > view.indexOf("Perguntas frequentes") && view.split("{HEALTH_NOTICE}").length === 2, "aviso uma vez, discreto, depois das perguntas");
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

test("guias Pet (como dar e gatos): gotas iguais ao rótulo, gatos só onde o cadastro cita gatos, sem calmante nem fogos", () => {
  const howTo = findTopicGuide("como-dar-floral-ao-pet");
  const cats = findTopicGuide("florais-para-gatos");
  assert.ok(howTo && cats);
  const content = (slug) => productEditorialContent[slug] ?? {};
  const drops = bioProducts.filter((product) => product.slug.startsWith("pet-floral-em-gotas"));
  assert.ok(drops.length >= 20);
  // Todo floral Pet em gotas tem 31 ml e o rótulo com 2/4/6 gotas 3x ao dia ou 10/20/30 gotas em 300 ml.
  for (const product of drops) {
    assert.equal(product.content, "31 ml", product.slug);
    const use = (content(product.slug).howToUse ?? "").replace(/\s+/g, " ");
    assert.match(use, /pequeno porte ?: 2 gotas,? 3 ?(x|vezes) ao dia.*10 gotas.*300 ml.*2 ?(x|vezes)/i, product.slug);
    assert.match(use, /M[ée]dio porte ?: 4 gotas.*20 gotas/i, product.slug);
    assert.match(use, /Grande porte ?: 6 gotas.*30 gotas/i, product.slug);
  }
  assert.deepEqual(howTo.table.rows.map((row) => row.join(" | ")), [
    "Pequeno | 2 gotas, 3 vezes ao dia | 10 gotas, água trocada 2 vezes ao dia",
    "Médio | 4 gotas, 3 vezes ao dia | 20 gotas, água trocada 2 vezes ao dia",
    "Grande | 6 gotas, 3 vezes ao dia | 30 gotas, água trocada 2 vezes ao dia",
  ]);
  // Gatos: cada versão citada (tabela e links de produto) tem "gatos" no cadastro.
  const byName = (name) => drops.find((product) => product.name === name);
  for (const [name] of cats.table.rows) {
    const product = byName(name);
    assert.ok(product, name);
    assert.match(content(product.slug).indication ?? "", /c[ãa]es e gatos/i, name);
  }
  for (const item of cats.related.filter((link) => link.path.startsWith("/produto/"))) {
    assert.match(content(item.path.split("/")[2]).indication ?? "", /c[ãa]es e gatos/i, item.path);
  }
  // Versões do texto: só nomes da tabela (nada de produto que não cita gatos).
  const names = new Set(cats.table.rows.map((row) => row[0]));
  for (const product of drops.filter((product) => !names.has(product.name))) {
    assert.ok(!cats.answer.includes(product.name + ",") && !JSON.stringify(cats.sections).includes(product.name + ":"), product.name);
  }
  assert.match(content("pet-floral-em-gotas-fase-do-cio").importantNote ?? "", /não interrompe o cio, não é contraceptivo/);
  for (const guide of [howTo, cats]) {
    const all = text(guide);
    assert.ok(!/calmante|acalm|fogos|fim de ano|r[ée]veillon|natal\b|ano novo|R\$|%/i.test(all), guide.slug);
    // Luis 26/12: o aviso do veterinário sai da abertura e fica no rodapé discreto (HEALTH_NOTICE cita o veterinário).
    assert.ok(/veterinário/.test(read("src/lib/seo/llms.ts").match(/HEALTH_NOTICE = "([^"]+)"/)[1]) && /veterinário/.test(JSON.stringify(guide.sections)), guide.slug);
    assert.ok(guide.related.some((item) => item.path === "/linha/pet") && guide.cta.path === "/linha/pet", guide.slug);
  }
});

test("guias Pet de produto (Stress, Medo, Novo Animal, Novo Lar, Hiperatividade): produto ativo, espécie só do cadastro, sem fogos nem calmante", () => {
  const content = (slug) => productEditorialContent[slug] ?? {};
  const expected = {
    "floral-stress-pet": "pet-floral-em-gotas-stress",
    "floral-medo-pet": "pet-floral-em-gotas-medo",
    "floral-novo-animal-pet": "pet-floral-em-gotas-aceitando-um-novo-animal",
    "floral-adaptacao-novo-lar-pet": "pet-floral-em-gotas-adaptacao-a-um-novo-lar",
    "floral-hiperatividade-pet": "pet-floral-em-gotas-hiperatividade",
  };
  for (const [slug, productSlug] of Object.entries(expected)) {
    const guide = GUIDES.find((item) => item.slug === slug);
    assert.ok(guide && guide.productSlug === productSlug, slug);
    const product = bioProducts.find((item) => item.slug === productSlug);
    assert.ok(product && product.lineSlug === "pet" && product.content === "31 ml" && product.priceCents > 0, productSlug);
    const all = JSON.stringify([guide.title, guide.description, guide.answer, guide.faq, guide.related, guide.image.alt]);
    assert.ok(!/calmante|acalm|fogos|rojõ|fim de ano|r[ée]veillon|natal\b|ano novo|R\$|%/i.test(all), slug);
    // Luis 26/12: o aviso do veterinário fica no rodapé discreto: rótulo "Uso veterinário." + "Não substitui o veterinário." (ou o rótulo já o diz).
    assert.ok(/^Uso veterinário\./.test(guide.labelNotice) && (/veterinária/.test(guide.labelNotice) || read("src/app/guia/[slug]/page.tsx").includes(" Não substitui o veterinário.")), slug);
    assert.ok(guide.related.some((item) => item.path === "/linha/pet") && guide.related[0].path === `/produto/${productSlug}`, slug);
    assert.ok(!guide.related.some((item) => /medo-de-fogos/.test(item.path)), slug);
    // "Cães e gatos" só onde o cadastro diz isso.
    if (/c[ãa]es e gatos/i.test(all)) assert.match(content(productSlug).indication ?? "", /c[ãa]es e gatos/i, slug);
  }
  // Composição fora da página onde a frente do frasco tem outra grafia; se o cadastro for corrigido, este teste avisa.
  assert.match(content("pet-floral-em-gotas-stress").ingredients, /Rágia/);
  assert.match(content("pet-floral-em-gotas-aceitando-um-novo-animal").ingredients, /Genais/);
  assert.match(content("pet-floral-em-gotas-hiperatividade").ingredients, /Calinda,/);
});
