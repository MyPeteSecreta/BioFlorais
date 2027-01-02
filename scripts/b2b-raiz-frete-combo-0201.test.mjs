// Itens 53 e 4 (Mestre 02/01/2027): /b2b leva a /parceiros; frase dos combos com frete grátis só com a chave do cupom único.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { cupomUnicoOn } from "../src/lib/commerce/single-coupon-switch.ts";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("/b2b: só o desvio para /parceiros", () => {
  const page = read("src/app/b2b/page.tsx");
  assert.ok(page.includes('redirect("/parceiros")'));
  assert.ok(!page.includes("<") && !page.includes("return"), "só o desvio, sem tela própria");
});

test("frete e entrega: frase dos combos só com BIO_CUPOM_UNICO_ON=1", () => {
  const page = read("src/app/frete-e-entrega/page.tsx");
  assert.ok(page.includes("...(cupomUnicoOn() ? [COMBO_FRETE_GRATIS_TEXT] : [])"));
  assert.ok(page.includes("mesmo abaixo de R$ 70,00") && page.includes("Combos e cupons não se somam"));
  assert.ok(!/export const COMBO_FRETE/.test(page), "página do Next só exporta o permitido");
  assert.equal(cupomUnicoOn({}), false);
  assert.equal(cupomUnicoOn({ BIO_CUPOM_UNICO_ON: "1" }), true);
  assert.equal(cupomUnicoOn({ BIO_CUPOM_UNICO_ON: "true" }), false, "só o valor 1 liga");
});
