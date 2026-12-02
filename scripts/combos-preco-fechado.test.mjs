/*
 * Combos de preço fechado (Luis, 29/11): preços aprovados, todas as versões que existem, só a partir de 01/12, sem
 * desconto automático, sem somar com campanha (vale o menor) e cada unidade em um combo só. Conta feita no servidor.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { COMBOS, COMBOS_START_MS, comboAnchor, comboRegularCents, combosActive, findCombo } = await import("../src/lib/commerce/combos.ts");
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

test("preço riscado na página inicial: só a soma igual em todas as versões, sempre maior que o combo", () => {
  for (const combo of COMBOS) {
    const sums = combo.versions.map((version) => version.slugs.reduce((sum, slug) => sum + getProduct(slug).priceCents, 0));
    assert.ok(sums.every((sum) => sum === sums[0]), combo.code);
    assert.equal(comboRegularCents(combo), sums[0], combo.code);
    assert.ok(comboRegularCents(combo) > combo.priceCents, combo.code);
  }
  // versões com somas diferentes: não há um preço riscado certo
  const mixed = { ...findCombo("BIO_COMBO_A"), versions: [findCombo("BIO_COMBO_A").versions[0], findCombo("BIO_COMBO_C").versions[0]] };
  assert.equal(comboRegularCents(mixed), null);
  assert.equal(comboAnchor("BIO_COMBO_A"), "bio-combo-a");
});

test("Combos Promocionais: destaque na página inicial depois dos cards de linhas, menus e nome novo (Luis, 02/12)", () => {
  const home = read("src/app/page.tsx");
  const highlight = read("src/components/combos/HomeCombos.tsx");
  // destaque só uma vez, depois do card Home Care (último da seção de linhas) e antes do CTA final
  assert.equal(home.split("<HomeCombos />").length, 2);
  assert.ok(home.indexOf('name="Home Care"') < home.indexOf("<HomeCombos />") && home.indexOf("<HomeCombos />") < home.indexOf("{/* CTA FINAL */}"));
  // celular: convite acima do quiz, dentro do bloco que só aparece no celular
  const convite = home.indexOf('data-testid="home-combos-convite"');
  const mobileGrid = home.indexOf('<div className="mt-4 grid gap-4 md:hidden">');
  assert.ok(mobileGrid > 0 && mobileGrid < convite && convite < home.indexOf("Descubra seu Bio Floral", mobileGrid));
  assert.ok(home.includes("Conheça também nossos Combos Promocionais"));
  assert.match(home, /\{combosActive\(\) && \(\s*<Link\s+href="\/combos"\s+data-testid="home-combos-convite"/);
  assert.ok(highlight.includes("if (!combosActive()) return null;") && highlight.includes("comboRegularCents(combo)") && highlight.includes("combo.priceCents"));
  assert.ok(!highlight.includes('"use client"') && !/R\$ ?\d/.test(highlight), "sem script e sem preço escrito à mão");
  assert.ok(!/\d+ ?%|frete|estoque|últim|\bcura\b|alivia|tratamento/i.test(highlight.replace(/className="[^"]*"/g, "")));
  // sr-only é absoluto: sem o "relative" no cartão, escapa da rolagem e a página fica mais larga que o celular
  assert.match(highlight, /className="relative flex w-full flex-col/);

  assert.match(home, /\{combosActive\(\) && \(\s*<Link href="\/combos"[^>]*min-\[1440px\]:block/);
  assert.match(read("src/components/layout/MobileLineBar.tsx"), /\{combosActive\(\) && \(\s*<Link\s+href="\/combos"/);

  const page = read("src/app/combos/page.tsx");
  assert.ok(page.includes('title: "Combos Promocionais | Bio Florais"') && page.includes(">Combos Promocionais</h1>") && page.includes('canonical: "/combos"'));
  assert.ok(page.includes("anchor={comboAnchor(combo.code)}") && read("src/components/combos/ComboCard.tsx").includes("<li id={anchor}"));

  // o rodapé é o mesmo em todo o site: B2B, admin e /parceiros continuam com "Combos"
  const label = read("src/components/combos/CombosFooterLabel.tsx");
  assert.ok(read("src/components/layout/SiteFooter.tsx").includes("<CombosFooterLabel />") && label.includes("(b2b|admin|parceiros)"));
});
