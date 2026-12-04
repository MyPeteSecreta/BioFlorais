// GA4 da Bio (04/12): liga por NEXT_PUBLIC_GA4_ID; funil view_item, add_to_cart, begin_checkout só com o aceite de marketing;
// sem dado pessoal e sem tokens; purchase e AW- como estavam.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { ga4MeasurementId, googleAddToCartEvent, googleBeginCheckoutEvent, googleTagIds, googleViewItemEvent } from "../src/lib/measurement.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sono = { slug: "adulto-floral-em-gotas-sono", name: "Floral Sono 31 ml", unitCents: 4990 };

test("ID do GA4: só G-; soma ao NEXT_PUBLIC_GOOGLE_TAG_ID sem repetir; sem nenhum, a tag não liga", () => {
  assert.equal(ga4MeasurementId(" G-ABC123 "), "G-ABC123");
  for (const bad of ["", null, undefined, "AW-123", "UA-1-1", "G-", "G-abc 1"]) assert.equal(ga4MeasurementId(bad), null, String(bad));

  assert.deepEqual(googleTagIds("", ""), []);
  assert.deepEqual(googleTagIds(undefined, undefined), []);
  assert.deepEqual(googleTagIds("", "G-ABC123"), ["G-ABC123"]);
  assert.deepEqual(googleTagIds("AW-111", "G-ABC123"), ["AW-111", "G-ABC123"]);
  assert.deepEqual(googleTagIds("G-ABC123,AW-111", "g-abc123"), ["G-ABC123", "AW-111"]);
  assert.deepEqual(googleTagIds("AW-111", "AW-222"), ["AW-111"]);
});

test("eventos no formato do GA4: BRL, valor quando há preço e itens com o id dos feeds", () => {
  assert.deepEqual(googleViewItemEvent(sono), {
    name: "view_item",
    params: { currency: "BRL", value: 49.9, items: [{ item_id: sono.slug, item_name: sono.name, quantity: 1, price: 49.9 }] },
  });

  // a sacola não guarda preço: sem valor, só itens
  const cart = googleAddToCartEvent([{ slug: sono.slug, name: sono.name, qty: 2 }]);
  assert.equal(cart.name, "add_to_cart");
  assert.equal("value" in cart.params, false);
  assert.equal(cart.params.items[0].quantity, 2);

  // id longo vira o id curto dos feeds (o mesmo do purchase)
  const longo = googleAddToCartEvent([{ slug: "pet-floral-em-gotas-carencia-e-sindrome-do-abandono", name: "x" }]);
  assert.equal(longo.params.items[0].item_id, "pet-floral-carencia-e-sindrome-do-abandono");

  const checkout = googleBeginCheckoutEvent({ valueCents: 8982, items: [{ ...sono, qty: 2 }] });
  assert.equal(checkout.name, "begin_checkout");
  assert.equal(checkout.params.value, 89.82);
  assert.equal(googleViewItemEvent({ ...sono, unitCents: null }).params.value, undefined);
  assert.doesNotMatch(JSON.stringify([checkout, cart, googleViewItemEvent(sono)]), /email|phone|cpf|cnpj|address|customer|first_name|last_name/i);
});

test("ligações: produto, sacola (produto, combo e kit) e checkout; tag com endereço sem tokens", () => {
  const view = read("src/components/measurement/ViewContentEvent.tsx");
  assert.ok(view.includes("useGoogleEventOnce(slug, googleViewItemEvent({ slug, name, unitCents: priceCents }))"));
  assert.ok(read("src/app/produto/[slug]/page.tsx").includes("<ViewContentEvent slug={product.slug} name={product.name} priceCents={product.priceCents} />"));

  const cart = read("src/components/cart/CartProvider.tsx");
  assert.equal(cart.split("trackGoogleFunnel(").length - 1, 3);

  const checkout = read("src/app/checkout/page.tsx");
  assert.ok(checkout.includes('beginCheckoutReady ? "checkout" : null'));
  assert.ok(checkout.includes("googleBeginCheckoutEvent({") && checkout.includes("valueCents: quote.totalCents"));

  const hook = read("src/components/measurement/useGoogleEventOnce.ts");
  assert.ok(hook.includes("window.addEventListener(CONSENT_EVENT, onConsent)"));

  const tag = read("src/components/measurement/GoogleTag.tsx");
  assert.ok(tag.indexOf('gtag("set"') > tag.indexOf('gtag("consent", "default"') && tag.indexOf('gtag("set"') < tag.indexOf('gtag("config"'));
});

test("disparo no navegador: só com aceite, em página que mede e com o endereço limpo", async () => {
  const { trackGoogleFunnel } = await import("../src/lib/measurement-client.ts");
  const calls = [];
  const choice = (marketing) => ({ getItem: () => (marketing === null ? null : JSON.stringify({ v: 1, marketing, at: "" })), setItem: () => {} });
  const page = (pathname, search = "", marketing = true) => ({
    location: { pathname, href: `https://www.bioflorais.com.br${pathname}${search}` },
    localStorage: choice(marketing),
    gtag: (...args) => calls.push(args),
  });

  try {
    globalThis.window = page(`/produto/${sono.slug}`, "?email=x%40y.test&utm_source=google");
    assert.equal(trackGoogleFunnel(googleViewItemEvent(sono)), true);
    assert.deepEqual(calls[0].slice(0, 2), ["event", "view_item"]);
    assert.equal(calls[0][2].page_location, `https://www.bioflorais.com.br/produto/${sono.slug}?utm_source=google`);

    for (const refused of [false, null]) {
      globalThis.window = page(`/produto/${sono.slug}`, "", refused);
      assert.equal(trackGoogleFunnel(googleViewItemEvent(sono)), false, `sem aceite (${refused})`);
    }

    globalThis.window = page("/admin/pedidos");
    assert.equal(trackGoogleFunnel(googleViewItemEvent(sono)), false);

    globalThis.window = { ...page("/checkout"), gtag: undefined };
    assert.equal(trackGoogleFunnel(googleViewItemEvent(sono)), false);
    assert.equal(calls.length, 1);
  } finally {
    delete globalThis.window;
  }
});
