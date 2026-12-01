/*
 * Convite "Seja uma criadora" (Luis, 01/12): nunca por cima de um botão de compra. Na compra ele não aparece; nas outras
 * páginas, some enquanto estiver por cima de um botão ou campo.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { IGNORED_SELECTOR, PROTECTED_MARK, PROTECTED_MAX_HEIGHT, PROTECTED_SELECTOR, coversProtected, isPurchaseRoute } from "../src/lib/ugc-invite.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });

test("na compra o convite não aparece; na loja, sim", () => {
  for (const path of ["/carrinho", "/checkout", "/checkout/pagamento", "/pagar/x", "/retomar/x", "/sacola/x", "/sacola/sair/x"]) assert.ok(isPurchaseRoute(path), path);
  for (const path of ["/", "/combos", "/linha/pet", "/produto/x", "/sacolas", "/para/x"]) assert.ok(!isPurchaseRoute(path), path);
});

test("medidas reais em 390x844: o convite por cima de 'Escolher versão' some; com a área livre, volta", () => {
  const invite = box(148, 726, 222, 62);
  assert.ok(coversProtected(invite, [box(32, 768, 224, 44)]), "Escolher versão");
  assert.ok(coversProtected(invite, [box(32, 790, 224, 44)]), "encostado (folga de 8 px)");
  assert.ok(!coversProtected(invite, [box(32, 600, 224, 44)]), "longe");
  assert.ok(!coversProtected(invite, [box(20, 460, 248, 400)]), "cartão inteiro não conta");
  assert.ok(!coversProtected(invite, [box(0, 0, 0, 0)]), "elemento escondido não conta");
  assert.ok(PROTECTED_MAX_HEIGHT >= 60, "os botões da loja (44 a 60 px) contam");
});

test("o convite começa escondido, mede na rolagem (também a dos cartões) e quando a página muda", () => {
  const invite = read("src/components/ugc/UgcFloatingButton.tsx");
  assert.ok(invite.includes("useState(true)") && invite.includes('covering ? { visibility: "hidden" } : undefined'));
  assert.ok(invite.includes('addEventListener("scroll", onScroll, { passive: true, capture: true })'));
  assert.ok(/const onScroll = \(\) => \{\s*setCovering\(true\);/.test(invite), "some na hora em que a rolagem começa");
  assert.ok(invite.includes("MutationObserver(schedule)") && invite.includes("ResizeObserver(schedule)") && invite.includes('addEventListener("resize", schedule)'));
  assert.ok(invite.includes("isPurchaseRoute(pathname) ? null : <UgcInvite />"));
  assert.equal((invite.match(/data-ugc-invite/g) ?? []).length, 2, "o botão e a janela dele ficam fora da conta");
});

test("botão dentro de cartão que é um link: 'Escolher versão' dos combos é protegido", () => {
  assert.ok(PROTECTED_SELECTOR.includes(`[${PROTECTED_MARK}]`));
  assert.match(read("src/components/combos/HomeCombos.tsx"), new RegExp(`<span ${PROTECTED_MARK} [^>]*>Escolher versão</span>`));
  // a barra de linhas fica sempre logo abaixo do convite: só ela (e o próprio convite) fica fora da conta
  assert.ok(read("src/components/layout/MobileLineBar.tsx").includes('aria-label="Linhas Bio Florais"') && IGNORED_SELECTOR.includes('nav[aria-label="Linhas Bio Florais"]'));
});
