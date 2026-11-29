/*
 * Combos de preço fechado (Luis, 29/11): preços aprovados, todas as versões que existem, só a partir de 01/12, sem
 * desconto automático, sem somar com campanha (vale o menor) e cada unidade em um combo só. Conta feita no servidor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { COMBOS, COMBOS_START_MS, combosActive, findCombo } = await import("../src/lib/commerce/combos.ts");
const { calculateSelectedOffers } = await import("../src/lib/commerce/offers.ts");
const { campaignSelectedOffers } = await import("../src/lib/campaign/campaign-offers.ts");
const { getProduct } = await import("../src/lib/catalog/bio-products.ts");

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DEPOIS = Date.parse("2026-12-02T12:00:00-03:00");
const lines = (slugs, qty = 1, factor = 1) =>
  slugs.map((slug) => ({ productSlug: slug, name: getProduct(slug).name, category: getProduct(slug).category, qty, unitPriceCents: Math.round(getProduct(slug).priceCents * factor) }));
const pick = (code, key) => ({ code, qty: 1, productSlugs: findCombo(code).versions.find((version) => version.key === key).slugs });

test("preços aprovados e todas as versões que existem", () => {
  const summary = Object.fromEntries(COMBOS.map((combo) => [combo.code.slice(-1), [combo.priceCents, combo.versions.length]]));
  assert.deepEqual(summary, { A: [6790, 6], B: [6690, 5], C: [9990, 5], E: [6790, 8], D: [5890, 4] });
  assert.ok(!findCombo("BIO_COMBO_B").versions.some((version) => version.key === "adestramento"), "não há perfume de Adestramento");
  const alegria = findCombo("BIO_COMBO_D").versions[0];
  assert.deepEqual(alegria.slugs, ["cosmeticos-sabonete-liquido-alegria", "adulto-floral-em-gotas-carencia-de-alegria"]);
  for (const combo of COMBOS) {
    for (const version of combo.versions) {
      const regular = version.slugs.reduce((sum, slug) => sum + getProduct(slug).priceCents, 0);
      assert.ok(regular > combo.priceCents, `${combo.code} ${version.key}: o combo tem de ser mais barato que a soma`);
    }
  }
});

test("começa em 01/12 (Brasília)", () => {
  assert.equal(combosActive(COMBOS_START_MS - 1), false);
  assert.equal(combosActive(Date.parse("2026-12-01T00:00:00-03:00")), true);
  const selected = [pick("BIO_COMBO_A", "ansiedade")];
  const items = lines(selected[0].productSlugs);
  assert.equal(calculateSelectedOffers(items, selected, Date.parse("2026-11-30T23:59:00-03:00")).offerDiscountCents, 0);
  const after = calculateSelectedOffers(items, selected, DEPOIS);
  assert.equal(after.subtotalAfterOffersCents, 6790);
  assert.equal(after.breakdown[0].label, "Combo Ambiente + Floral Pet (Ansiedade)");
});

test("sem desconto automático: comprar os itens soltos não dá preço de combo; versão errada ou incompleta não vale", () => {
  const selected = pick("BIO_COMBO_C", "filhotes");
  const items = lines(selected.productSlugs);
  assert.equal(calculateSelectedOffers(items, [], DEPOIS).offerDiscountCents, 0);
  assert.equal(calculateSelectedOffers(items.slice(0, 2), [selected], DEPOIS).offerDiscountCents, 0);
  const mixed = { ...selected, productSlugs: [selected.productSlugs[0], "cosmeticos-pet-perfume-spray-ansiedade", selected.productSlugs[2]] };
  assert.equal(calculateSelectedOffers(lines(mixed.productSlugs), [mixed], DEPOIS).offerDiscountCents, 0);
  assert.equal(calculateSelectedOffers(items, [{ ...selected, code: "BIO_COMBO_Z" }], DEPOIS).offerDiscountCents, 0);
});

test("quantidade e unidade usada uma vez só", () => {
  const a = pick("BIO_COMBO_A", "ansiedade"),
    e = pick("BIO_COMBO_E", "ansiedade-pelos-claros");
  const floral = "pet-floral-em-gotas-ansiedade";
  assert.ok(a.productSlugs.includes(floral) && e.productSlugs.includes(floral));
  const items = [...lines([a.productSlugs[0], floral, e.productSlugs[0]])];
  const result = calculateSelectedOffers(items, [a, e], DEPOIS);
  assert.equal(result.breakdown.length, 1, "um floral não vale por dois combos");
  const two = calculateSelectedOffers(lines(a.productSlugs, 2), [{ ...a, qty: 2 }], DEPOIS);
  assert.equal(two.subtotalAfterOffersCents, 13580);
  assert.equal(calculateSelectedOffers(lines(a.productSlugs, 3), [{ ...a, qty: 2 }], DEPOIS).subtotalAfterOffersCents, 13580 + 7580);
});

test("campanha não soma: vale o menor preço", () => {
  const selected = pick("BIO_COMBO_A", "filhotes");
  const phase = { key: "black", percent: 25, priceLabel: "x" };
  assert.equal(campaignSelectedOffers([selected], phase).length, 1);
  // campanha de 25% já é menor que o combo: nenhum desconto de combo por cima
  assert.equal(calculateSelectedOffers(lines(selected.productSlugs, 1, 0.75), [selected], DEPOIS).offerDiscountCents, 0);
  // campanha pequena (5%): paga o preço do combo, não o combo menos 5%
  assert.equal(calculateSelectedOffers(lines(selected.productSlugs, 1, 0.95), [selected], DEPOIS).subtotalAfterOffersCents, 6790);
});

test("página /combos, sacola, rodapé e mapa do site; sem percentual e sem promessa", () => {
  const page = read("src/app/combos/page.tsx") + read("src/components/combos/ComboCard.tsx");
  assert.ok(page.includes("COMBOS.map") && page.includes("combosActive()") && page.includes("addBundle(") && page.includes("disabled={!active}"));
  assert.ok(!/\d+ ?%|\bcura\b|alivia|tratamento/i.test(page.replace(/className="[^"]*"/g, "")));
  assert.ok(read("src/components/cart/CartProvider.tsx").includes("addBundle"));
  assert.ok(read("src/components/layout/SiteFooter.tsx").includes('href="/combos"') && read("src/app/sitemap.ts").includes('"/combos"'));
  for (const route of ["src/app/api/orders/create/route.ts", "src/app/api/cart/quote/route.ts"]) assert.ok(read(route).includes("calculateSelectedOffers("), route);
});
