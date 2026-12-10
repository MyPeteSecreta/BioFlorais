/*
 * Conversão do site (10/12, lista da Marketing Bio "BIO_VENDER_09_12"): compra rápida na linha, "Mais procurados" na home, aviso
 * "Adicionado", ícone da sacola abre a sacola, CEP antes dos dados pessoais e convite de criadora só depois de rolar no celular.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { CART_ADDED_EVENT, cartAddedText, hideCartAddedOn } from "../src/components/cart/cart-added.ts";
import { INVITE_MIN_SCROLL, inviteAllowedAt } from "../src/lib/ugc-invite.ts";
import { getProduct } from "../src/lib/catalog/bio-products.ts";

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

test("página da linha: todo cartão tem compra rápida (preço, Pix, Adicionar); kit de shampoo + condicionador leva à página", () => {
  const line = read("src/app/linha/[slug]/page.tsx");
  assert.ok(line.includes('import QuickBuy from "@/components/product/QuickBuy";'));
  assert.ok(/<QuickBuy\s+productSlug=\{card\.product\.slug\}[\s\S]*?priceCents=\{card\.product\.priceCents\}[\s\S]*?chooseOnPage=\{card\.isPair\}/.test(line));
  assert.ok(line.includes('className={isPriorityLine && index < 6 ? "lg:col-span-3" : "lg:col-span-2"}'), "mesma grade de antes");

  const quick = read("src/components/product/QuickBuy.tsx");
  assert.ok(quick.includes("campaignUnitPriceCents(priceCents, phase, productSlug)") && quick.includes("pixPrice(salePriceCents)"), "mesmo preço e Pix da página de produto");
  assert.ok(quick.includes("addProduct({ productSlug, name, image })"), "mesmo addProduct (mesma medição)");
  assert.ok(quick.includes('"Ver opções"') && quick.includes('"Ver produto"'));
  assert.ok(!/\d+\s*%/.test(quick), "sem percentual na tela");
});

test("home: 'Mais procurados' logo depois da primeira tela, só produtos com preço, florais de 31 ml", async () => {
  const { HOME_BEST_SELLERS } = { HOME_BEST_SELLERS: read("src/components/product/HomeBestSellers.tsx").match(/"[a-z0-9-]+"/g).map((s) => s.slice(1, -1)).filter((s) => s.includes("-floral-")) };
  assert.equal(HOME_BEST_SELLERS.length, 4);
  for (const slug of HOME_BEST_SELLERS) {
    const product = getProduct(slug);
    assert.ok(product, slug);
    assert.ok(product.priceCents > 0, `${slug} com preço`);
    assert.equal(product.content, "31 ml", `${slug} 31 ml`);
  }

  const home = read("src/app/page.tsx");
  const best = home.indexOf("<HomeBestSellers />");
  assert.ok(best > home.indexOf("{/* HERO */}") && best < home.indexOf("{/* TRIO */}"), "entre a primeira tela e o trio");
  const block = read("src/components/product/HomeBestSellers.tsx");
  assert.ok(block.includes("Mais procurados") && !block.includes(">Mais vendidos<"), "não afirma 'mais vendidos' sem conferir as vendas");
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
