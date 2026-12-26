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
  // Luis 08/12: só a Dose Única tem álcool; o resumo não pode dizer "sem álcool" sem a ressalva.
  assert.ok(text.includes("sem álcool (exceto a linha Dose Única") && /Dose Única: .*contêm álcool/.test(text));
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
const { TOPIC_GUIDES } = await import("../src/lib/content/topic-guides.ts");
const { bioLines, bioProducts } = await import("../src/lib/catalog/bio-products.ts");
const { productEditorialContent } = await import("../src/lib/content/product-content.ts");

test("guias: resposta no começo, rótulo sem reescrever, aviso, links que existem e nenhuma promessa", () => {
  const slugs = new Set(bioProducts.map((product) => product.slug));
  for (const guide of GUIDES) {
    assert.ok(slugs.has(guide.productSlug) && guideForProduct(guide.productSlug) === guide);
    // Luis 26/12: sem destaque de "não é medicamento" na abertura e na descrição; a frase do rótulo fica uma vez, discreta, no fim.
    assert.ok(guide.answer.length <= 320, "resposta curta");
    assert.ok(!/n[aã]o [ée] (um )?medicamento|estado de esp[ií]rito/i.test(guide.answer + " " + guide.description), guide.slug + ": aviso na abertura ou na descrição");
    assert.ok(guide.labelNotice.length > 0, guide.slug + ": frase do rótulo");
    assert.ok(guide.faq.length >= 6);

    const label = productEditorialContent[guide.productSlug];
    const letters = (value) => value.toLowerCase().replace(/[^a-zà-ú0-9]/g, "");
    assert.ok(letters(guide.howToUse) === letters(label.howToUse), "modo de uso igual ao cadastro");
    // Sem composição só onde a grafia do cadastro diverge (Medo: Granatta/Grannata; Autoestima: Melmava;
    // Pet, frente do frasco x cadastro: Stress Régia/Rágia, Aceitando um Novo Animal Genai/Genais, Hiperatividade Calindra/Calinda).
    // Rescue (26/12): o cadastro traz Cinnamomun comphora, gradiflora e Sórbito; a página manda ler a composição no rótulo.
    if (guide.ingredients === null) assert.ok(["floral-rescue", "floral-medo", "floral-autoestima", "floral-stress-pet", "floral-novo-animal-pet", "floral-hiperatividade-pet"].includes(guide.slug), guide.slug);
    else assert.ok(letters(guide.ingredients) === letters(label.ingredients), "composição igual ao cadastro");

    // "Ansiedade" só como NOME de produto (Sensação de Ansiedade, Dose Única Ansiedade, Flormed Ansiedade...); a palavra solta segue proibida.
    const everything = JSON.stringify([guide.title, guide.description, guide.answer, guide.faq, guide.related]).replace(/(Sensação de|Dose Única|Flormed|Infantil|Kids|Pet) Ansiedade|floral-sensacao-de-ansiedade|ansiedade(?=")|-ansiedade"/g, "NOME");
    assert.ok(!/\b(cura|curar|trata\b|alivia|combate|elimina|melhora o sono|ins[oô]nia|ansiedade|depress|comprovad|estudos? (mostr|comprov|indic|cl[ií]nic)|pesquisas? (mostr|comprov|indic)|cient[ií]fic|depoimento|potencializ|brandy puro)/i.test(everything), guide.slug);

    for (const item of guide.related) {
      const [, kind, slug] = item.path.split("/");
      if (kind === "produto") assert.ok(slugs.has(slug), item.path);
      else if (kind === "guia") assert.ok([...GUIDES, ...TOPIC_GUIDES].some((other) => other.slug === slug), item.path);
      else if (kind === "linha") assert.ok(bioLines.some((line) => line.slug === slug), item.path);
      else assert.ok(existsSync(new URL(`../src/app/${kind.split("#")[0]}/page.tsx`, import.meta.url)), item.path);
    }
  }
  const page = read("src/app/guia/[slug]/page.tsx");
  assert.ok(page.indexOf('data-testid="resposta-curta"') < page.indexOf("Como usar, conforme o rótulo") && page.includes('"FAQPage"'));
  // Sem caixa amarela; a frase do rótulo aparece uma vez, pequena e cinza, depois das perguntas.
  assert.ok(!/amber|role="note"|HEALTH_NOTICE/.test(page), "caixa de destaque voltou");
  assert.ok(page.indexOf('data-testid="aviso-rotulo"') > page.indexOf("Perguntas frequentes") && page.split("No rótulo:").length === 2);
  assert.ok(/data-testid="aviso-rotulo"/.test(page) && !/font-bold[^"]*" data-testid="aviso-rotulo"|aviso-rotulo"[^>]*(bg-|border )/.test(page));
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

test("guias: cada página tem dúvida e texto próprios (nada repetido nem quase igual)", () => {
  for (const key of ["slug", "productSlug", "title", "description", "answer"]) {
    assert.equal(new Set(GUIDES.map((guide) => guide[key])).size, GUIDES.length, key);
  }
  const questions = GUIDES.flatMap((guide) => guide.faq.map((item) => item.question.toLowerCase()));
  assert.equal(new Set(questions).size, questions.length, "pergunta repetida em outra página");

  // Trechos de 4 palavras em comum nos textos próprios (a ficha, o uso e o aviso do rótulo são iguais de propósito).
  const pieces = (guide) => {
    const words = [guide.answer, ...guide.faq.flatMap((item) => [item.question, item.answer])].join(" ").toLowerCase().match(/[a-zà-ú0-9]+/g);
    return new Set(words.slice(3).map((_, index) => words.slice(index, index + 4).join(" ")));
  };
  for (const [index, a] of GUIDES.entries()) {
    for (const b of GUIDES.slice(index + 1)) {
      const [one, two] = [pieces(a), pieces(b)];
      const same = [...one].filter((piece) => two.has(piece)).length;
      assert.ok(same / Math.min(one.size, two.size) < 0.15, a.slug + " x " + b.slug + ": " + same);
    }
  }
});

test("guias: tamanho, álcool e buscadores certos; nenhum recado interno", () => {
  for (const guide of GUIDES) {
    assert.equal(bioProducts.find((product) => product.slug === guide.productSlug).content, "31 ml", guide.slug);
    assert.ok(guide.title.length <= 60 && guide.description.length <= 160, guide.slug + " título ou descrição longos");
    assert.ok(!/auditoria|a validar|a confirmar|conferir a grafia|pendente|diverg/i.test(JSON.stringify(guide)), guide.slug);
    assert.ok(buildLlmsTxt(SITE, GUIDES).includes(SITE + "/guia/" + guide.slug));
  }
  // A Dose Única é conservada em brandy: a página nova tem de avisar, na resposta e no link.
  const stress = GUIDES.find((guide) => guide.slug === "floral-stress");
  assert.ok(stress.faq.some((item) => /Dose Única/.test(item.question) && /brandy/.test(item.answer)));
  assert.match(stress.related.find((item) => /dose-unica/.test(item.path)).about, /contém álcool/);
  assert.match(productEditorialContent["dose-unica-floral-dose-unica-stress"].howToUse, /brandy/);

  const page = read("src/app/guia/[slug]/page.tsx");
  assert.ok(page.includes("canonical: `/guia/${guide.slug}`") && page.includes("breadcrumbJsonLd") && !/AggregateRating|"Review"/.test(page));
  assert.ok(read("src/app/produto/[slug]/page.tsx").includes("guideForProduct(product.slug)"), "link na página do produto");
});
