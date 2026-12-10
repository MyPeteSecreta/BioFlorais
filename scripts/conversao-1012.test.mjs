/*
 * Conversão do site (10/12, lista da Marketing Bio "BIO_VENDER_09_12"): aviso "Adicionado",
 * ícone da sacola abre a sacola, CEP antes dos dados pessoais e convite de criadora só depois de rolar no celular.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import { CART_ADDED_EVENT, cartAddedText, hideCartAddedOn } from "../src/components/cart/cart-added.ts";
import { INVITE_MIN_SCROLL, inviteAllowedAt } from "../src/lib/ugc-invite.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("aviso Adicionado: texto, páginas onde não aparece e fiação em todas as formas de adicionar", () => {
  assert.equal(cartAddedText({ name: "S.O.S.", qty: 1 }), "S.O.S. foi para a sacola");
  assert.equal(cartAddedText({ name: "S.O.S.", qty: 2 }), "2 × S.O.S. foram para a sacola");
  for (const path of ["/carrinho", "/checkout", "/checkout/pagamento", "/pagar/abc", "/b2b/oferta/x", "/admin"]) assert.ok(hideCartAddedOn(path), path);
  for (const path of ["/", "/linha/pet", "/produto/pet-floral-em-gotas-s-o-s", "/para/pet", "/combos"]) assert.ok(!hideCartAddedOn(path), path);

  const provider = read("src/components/cart/CartProvider.tsx");
  assert.equal(provider.split("announceCartAdded(").length - 1, 3, "produto, combo e kit avisam");

  const toast = read("src/components/cart/CartAddedToast.tsx");
  assert.ok(toast.includes(`window.addEventListener(CART_ADDED_EVENT`) && toast.includes('href="/carrinho"') && toast.includes("Continuar comprando"));
  assert.ok(toast.includes('role="status"'), "leitor de tela anuncia");
  assert.equal(CART_ADDED_EVENT, "bio:cart-added");

  const layout = read("src/app/layout.tsx");
  assert.ok(/<HideOnB2B>\s*<GlobalCartButton \/>\s*<CartAddedToast \/>/.test(layout), "só no B2C");
});

test("ícone da sacola abre a sacola (/carrinho, com 'falta R$ X'), não o pagamento direto", () => {
  const button = read("src/components/cart/GlobalCartButton.tsx");
  assert.ok(button.includes('href="/carrinho"') && !button.includes('href="/checkout"'));
  const cart = read("src/app/carrinho/page.tsx");
  assert.ok(cart.includes("<CartShippingSuggestions") && cart.includes('href="/checkout"'), "a sacola segue levando ao checkout");
});

test("linha e home sem compra rápida nem 'Mais procurados' (Luis 10/12: não poluir)", () => {
  const line = read("src/app/linha/[slug]/page.tsx");
  assert.ok(!line.includes("QuickBuy") && !line.includes("compra-rapida"), "cartão da linha volta a ser só a arte com link");
  const home = read("src/app/page.tsx");
  assert.ok(!home.includes("HomeBestSellers") && !home.includes("Mais procurados"));
  assert.ok(!existsSync(new URL("../src/components/product/QuickBuy.tsx", import.meta.url)));
  assert.ok(!existsSync(new URL("../src/components/product/HomeBestSellers.tsx", import.meta.url)));
});

test("checkout: CEP (endereço e frete) antes dos dados pessoais; RG segue opcional e recolhido", () => {
  const checkout = read("src/app/checkout/page.tsx");
  assert.ok(checkout.indexOf('name="postalCode"') < checkout.indexOf('name="name"'));
  assert.ok(checkout.indexOf("Etapa 1") < checkout.indexOf("Endereço de entrega") && checkout.indexOf("Endereço de entrega") < checkout.indexOf("Seus dados"));
  assert.ok(checkout.indexOf("Etapa 2") < checkout.indexOf("Seus dados"));
  assert.ok(checkout.includes('data-testid="campo-opcional-rg"'));
});

test("convite de criadora: no celular só depois de rolar; no computador como antes", () => {
  assert.equal(inviteAllowedAt(0, 375), false);
  assert.equal(inviteAllowedAt(INVITE_MIN_SCROLL - 1, 375), false);
  assert.equal(inviteAllowedAt(INVITE_MIN_SCROLL, 375), true);
  assert.equal(inviteAllowedAt(0, 1280), true);
  const invite = read("src/components/ugc/UgcFloatingButton.tsx");
  assert.ok(invite.includes("if (!inviteAllowedAt(window.scrollY, window.innerWidth))"));
});
