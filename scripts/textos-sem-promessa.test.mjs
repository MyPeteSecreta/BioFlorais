// Textos de produto (Luis, 29/11): sai só o que promete cura ou tratamento; os neutros ficam como estavam, sem encurtar à toa.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { productEditorialContent } from "../src/lib/content/product-content.ts";

const EDITED = ["adulto-floral-em-gotas-sensacao-de-ansiedade","adulto-floral-em-gotas-rescue","adulto-floral-em-gotas-tristeza-estado-depressivo","adulto-floral-em-gotas-stress","adulto-floral-em-gotas-sono","adulto-floral-em-gotas-fase-da-menopausa","adulto-floral-em-gotas-vicios-e-dependencias","adulto-floral-em-gotas-medo","adulto-floral-em-gotas-reequilibrio-dos-chakras","adulto-floral-em-gotas-momento-tpm","adulto-floral-em-gotas-panico","adulto-floral-em-gotas-fase-da-adolescencia","adulto-floral-em-gotas-mudancas-na-vida","pet-floral-em-gotas-stress","pet-floral-em-gotas-carencia-e-sindrome-do-abandono","pet-floral-em-gotas-medo","kids-floral-em-gotas-ansiedade","dose-unica-floral-dose-unica-ansiedade","dose-unica-floral-dose-unica-stress","dose-unica-floral-dose-unica-sono","dose-unica-floral-dose-unica-depressao","dose-unica-floral-dose-unica-perda-de-peso","cosmeticos-pet-condicionador-rescue-sos","cosmeticos-pet-shampoo-tristeza-e-depressao","cosmeticos-pet-condicionador-tristeza-e-depressao"];
const PROMISE = /(dist[uú]rbio|dissipad|fobia|patologia|autocura|sintomas?\b|potencializa o tratamento|dose de ataque|mais potente|primeiro socorro|trauma|superar|sublima|alivia|imunol|n[aã]o se alimentar)/i;
const notice = /n[aã]o [ée] (um )?medicamento/i;

test("textos revisados: sem promessa e com o aviso de que não é medicamento", () => {
  assert.equal(EDITED.length, 25);
  for (const slug of EDITED) {
    const about = productEditorialContent[slug].about;
    assert.ok(!PROMISE.test(about), slug + ": " + about.match(PROMISE)?.[0]);
    assert.ok(notice.test(about), slug);
  }
});

test("neutros voltam como eram: Aceitando um Novo Animal, Não Fica Nervoso e Separação", () => {
  assert.ok(productEditorialContent["pet-floral-em-gotas-aceitando-um-novo-animal"].about.includes("tratando a agressividade da personalidade"));
  assert.ok(productEditorialContent["infantil-floral-em-gotas-nao-fica-nervoso"].about.includes("Por que tanta braveza?"));
  assert.ok(productEditorialContent["kids-floral-em-gotas-separacao"].about.includes("A separação dos pais é uma situação extremamente traumática"));
});
