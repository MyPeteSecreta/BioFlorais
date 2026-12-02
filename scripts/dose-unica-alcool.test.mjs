// Dose Única (Luis, 02/12): é conservada em brandy, então todo texto que a cita avisa que contém álcool,
// e nenhum texto diz que ela "potencializa" o tratamento. Fonte: o cadastro (o rótulo ainda não foi conferido).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { productEditorialContent } from "../src/lib/content/product-content.ts";
import { GUIDES } from "../src/lib/content/guides.ts";
import { LINE_SEO } from "../src/lib/seo/metadata.ts";

const DOSES = Object.keys(productEditorialContent).filter((slug) => slug.startsWith("dose-unica-"));

test("cadastro das 6 Doses Únicas: avisa álcool, sem 'Não contém álcool' e sem 'potencializa'", () => {
  assert.equal(DOSES.length, 6);
  for (const slug of DOSES) {
    const item = productEditorialContent[slug];
    const all = [item.about, item.howToUse, item.ingredients, item.importantNote].join(" ");
    assert.match(item.howToUse, /^Contém álcool: .*brandy/, slug);
    assert.match(item.ingredients, /Contém Álcool/, slug);
    assert.ok(!/n[aã]o cont[ée]m [áa]lcool/i.test(all), slug);
    assert.ok(!/potencializ|dose de ataque|mais potente|primeiros socorros/i.test(all), slug);
  }
});

test("guia do Sono: o link e a pergunta sobre álcool avisam da Dose Única", () => {
  const sono = GUIDES.find((guide) => guide.slug === "floral-sono");
  assert.match(sono.related.find((item) => item.path.includes("dose-unica")).about, /contém álcool/);
  assert.match(sono.faq.find((item) => /álcool/i.test(item.question)).answer, /Dose Única.*contém álcool/);
});

test("linha, SEO, quiz, Sobre e Terapia floral avisam; nada de 'sem álcool' na Dose Única", () => {
  assert.ok(!/sem álcool/i.test(LINE_SEO["dose-unica"].title + LINE_SEO["dose-unica"].description));
  assert.match(LINE_SEO["dose-unica"].description, /Contêm álcool/);
  const files = {
    linha: "src/app/linha/[slug]/page.tsx",
    quiz: "src/app/quiz/BioQuizClient.tsx",
    perguntas: "src/lib/quiz/bio-florais-questions.ts",
    sobre: "src/app/sobre/page.tsx",
    terapia: "src/app/terapia-floral/page.tsx",
    frases: "src/lib/b2b/offer-line-phrases.ts",
  };
  const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
  assert.match(read(files.linha), /Frascos práticos de 7 ml[^"]*Contêm álcool/);
  assert.match(read(files.quiz), /Dose Única contém álcool/);
  assert.ok(!/potencializ/i.test(read(files.quiz) + read(files.perguntas)));
  assert.match(read(files.perguntas), /cont\\u00e9m \\u00e1lcool/);
  assert.match(read(files.sobre), /Dose Única \(7 ml\), que contém álcool/);
  assert.match(read(files.terapia), /Dose Única contém álcool/);
  assert.match(read(files.frases), /"dose-unica": "[^"]*Contêm álcool/);
});
