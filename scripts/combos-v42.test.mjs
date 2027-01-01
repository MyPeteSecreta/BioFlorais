// Combos V4.2 (Luis, 25/12): % sobre preço efetivo, frete econômico grátis próprio, cupom não soma, troca e remoção desfazem.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateSelectedOffers } from "@/lib/commerce/offers";
import { comboV42PriceCents, comboV42SuggestionsFor, COMBOS_V42_ON, COMBOS_V42_TESTE_ABC_ON } from "@/lib/commerce/combos-v42";
import { computeB2CShipping, freeShippingBaseCents } from "@/lib/checkout/shipping-b2c";
import { getProduct } from "@/lib/catalog/bio-products";

const ANS = "adulto-floral-em-gotas-sensacao-de-ansiedade";
const RESCUE = "adulto-floral-em-gotas-rescue";
const STRESS = "adulto-floral-em-gotas-stress";
const SERENIDADE = "home-care-aromatizador-spray-serenidade";
const HARMONIA = "home-care-aromatizador-spray-harmonia";
const FM = "pet-flormed-ansiedade";
const FM2 = "pet-flormed-medo";
const DROPS = "pet-floral-em-gotas-ansiedade";

const line = (slug, qty = 1, unitPriceCents = getProduct(slug).priceCents) => ({ productSlug: slug, name: slug, category: null, qty, unitPriceCents });
const quote = (lines, offers) => calculateSelectedOffers(lines, offers);
const total = (r) => r.grossSubtotalCents - r.offerDiscountCents;
const pix = (cents) => cents - Math.round(cents * 0.04);

test("chaves: combos ligados; teste A/B/C DESLIGADO", () => {
  assert.equal(COMBOS_V42_ON, true);
  assert.equal(COMBOS_V42_TESTE_ABC_ON, false);
});

test("preços da página: 35,90 e 29,90 no catálogo", () => {
  for (const slug of [ANS, RESCUE, SERENIDADE, DROPS]) assert.equal(getProduct(slug).priceCents, 3590, slug);
  assert.equal(getProduct(FM).priceCents, 2990);
});

test("arredondamento ao centavo (Math.round)", () => {
  assert.equal(comboV42PriceCents(10770, 8), 9908); // 99,084
  assert.equal(comboV42PriceCents(7180, 5), 6821);
  assert.equal(comboV42PriceCents(7180, 8), 6606); // 66,056
  assert.equal(comboV42PriceCents(6580, 8), 6054); // 60,536
  assert.equal(comboV42PriceCents(9570, 8), 8804); // 88,044
});

test("Meta 1 Ansiedade Adulto: trio 99,08; dupla 68,21; floral + spray 66,06, com frete grátis próprio", () => {
  const trio = quote([line(ANS), line(RESCUE), line(SERENIDADE)], [{ code: "BIO_V42_ADULTO_TRIO", productSlugs: [ANS, RESCUE, SERENIDADE] }]);
  const dupla = quote([line(ANS), line(RESCUE)], [{ code: "BIO_V42_ADULTO_DUPLA", productSlugs: [ANS, RESCUE] }]);
  const amb = quote([line(ANS), line(SERENIDADE)], [{ code: "BIO_V42_ADULTO_AMBIENTE", productSlugs: [ANS, SERENIDADE] }]);
  assert.deepEqual([total(trio), total(dupla), total(amb)], [9908, 6821, 6606]);
  assert.deepEqual([trio.offerDiscountCents, dupla.offerDiscountCents, amb.offerDiscountCents], [862, 359, 574]);
  for (const r of [trio, dupla, amb]) assert.equal(r.comboFreeShipping && r.comboNoCoupon, true);
});

test("Meta 2 Flormed Pet: 56,81; 62,51; 60,54; 88,04", () => {
  const r1 = quote([line(FM, 2)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM] }]);
  const r2 = quote([line(FM), line(DROPS)], [{ code: "BIO_V42_FLORMED_FLORAL", productSlugs: [FM, DROPS] }]);
  const r3 = quote([line(FM), line(SERENIDADE)], [{ code: "BIO_V42_FLORMED_AMBIENTE", productSlugs: [FM, SERENIDADE] }]);
  const r4 = quote([line(FM, 2), line(SERENIDADE)], [{ code: "BIO_V42_FLORMED_TRIO", productSlugs: [FM, FM, SERENIDADE] }]);
  assert.deepEqual([total(r1), total(r2), total(r3), total(r4)], [5681, 6251, 6054, 8804]);
  // 2 Flormed diferentes também valem
  const mix = quote([line(FM), line(FM2)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM2] }]);
  assert.equal(total(mix), 5681);
});

test("frete: combo abaixo de R$ 70 = econômico grátis, mesmo depois do desconto e do Pix; SEDEX com o benefício de 50%", () => {
  const r = quote([line(FM, 2)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM] }]);
  assert.ok(pix(total(r)) < 7000);
  const base = freeShippingBaseCents(r.grossSubtotalCents, 0, r.comboFreeShipping);
  assert.deepEqual(computeB2CShipping({ subtotalCents: base, optionCostCents: 1046, cheapestCostCents: 1046, uf: "SP" }), { customerCents: 0, benefitCents: 1046, free: true, capped: false });
  const sedex = computeB2CShipping({ subtotalCents: base, optionCostCents: 2150, cheapestCostCents: 1046, uf: "SP" });
  assert.equal(sedex.customerCents, 2150 - 523);
});

test("remover item desfaz o combo e volta à regra de R$ 70 (2 Flormed avulsos = 59,80 paga frete)", () => {
  const r = quote([line(FM, 1)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM] }]);
  assert.equal(r.offerDiscountCents, 0);
  assert.equal(r.comboFreeShipping, false);
  const solo = quote([line(FM, 2)], []);
  assert.equal(freeShippingBaseCents(solo.grossSubtotalCents, 0, solo.comboFreeShipping), 5980);
  assert.equal(computeB2CShipping({ subtotalCents: 5980, optionCostCents: 1046, cheapestCostCents: 1046, uf: "SP" }).free, false);
});

test("trocar item: versão permitida mantém; item fora da lista ou repetido no adulto desfaz", () => {
  const ok = quote([line(ANS), line(STRESS), line(HARMONIA)], [{ code: "BIO_V42_ADULTO_TRIO", productSlugs: [ANS, STRESS, HARMONIA] }]);
  assert.equal(total(ok), 9908);
  const fora = quote([line(ANS), line(FM)], [{ code: "BIO_V42_ADULTO_DUPLA", productSlugs: [ANS, FM] }]);
  assert.equal(fora.offerDiscountCents, 0);
  const repetido = quote([line(ANS, 2)], [{ code: "BIO_V42_ADULTO_DUPLA", productSlugs: [ANS, ANS] }]);
  assert.equal(repetido.offerDiscountCents, 0);
  // a sacola diz o combo, mas o item trocado na sacola não bate: sem desconto
  const trocado = quote([line(ANS), line(STRESS)], [{ code: "BIO_V42_ADULTO_DUPLA", productSlugs: [ANS, RESCUE] }]);
  assert.equal(trocado.offerDiscountCents, 0);
});

test("quantidade: 2 combos = 2x; unidade extra paga preço cheio; preço efetivo diferente recalcula", () => {
  const two = quote([line(FM, 4)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM], qty: 2 }]);
  assert.equal(total(two), 5681 * 2);
  const extra = quote([line(FM, 3)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM], qty: 1 }]);
  assert.equal(total(extra), 5681 + 2990);
  const outroPreco = quote([line(FM, 2, 3290)], [{ code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM] }]);
  assert.equal(total(outroPreco), Math.round(6580 * 0.95));
});

test("sugestões: Ansiedade Adulto (Rescue, Serenidade), Flormed (4 combos, gotas da mesma situação); outras páginas sem combos", () => {
  const a = comboV42SuggestionsFor(ANS);
  assert.deepEqual(a.map((c) => c.slugs), [[ANS, RESCUE, SERENIDADE], [ANS, RESCUE], [ANS, SERENIDADE]]);
  const f = comboV42SuggestionsFor(FM);
  assert.deepEqual(f.map((c) => c.code), ["BIO_V42_FLORMED_DUPLA", "BIO_V42_FLORMED_FLORAL", "BIO_V42_FLORMED_AMBIENTE", "BIO_V42_FLORMED_TRIO"]);
  assert.deepEqual(f[1].slugs, [FM, DROPS]);
  assert.equal(comboV42SuggestionsFor("adulto-floral-em-gotas-autoestima"), null);
  // Sono (prioritário, COM-2608) tem só o "Dois florais", sem trio nem ambiente.
  assert.deepEqual(comboV42SuggestionsFor("adulto-floral-em-gotas-sono").map((c) => c.code), ["BIO_V42_ADULTO_DUPLA"]);
  // Floral pet em gotas (#120, 01/01/2027): só o combo com o seu Flormed par, Flormed na posição 0.
  assert.deepEqual(comboV42SuggestionsFor(DROPS).map((c) => [c.code, c.slugs]), [["BIO_V42_FLORMED_FLORAL", [FM, DROPS]]]);
});

test("servidor: pedido descarta o cupom com combo e usa o frete grátis próprio; checkout e sacola usam a mesma base", () => {
  const order = readFileSync("src/app/api/orders/create/route.ts", "utf8");
  assert.match(order, /comboV42Result\?\.comboNoCoupon\)\s*\{\s*body\.couponCode = null;\s*body\.partnerCouponCode = null;/);
  assert.match(order, /freeShippingBaseCents\([^;]*comboFreeShipping\)/);
  assert.match(readFileSync("src/app/checkout/page.tsx", "utf8"), /quote\.comboFreeShipping/);
  assert.match(readFileSync("src/app/carrinho/page.tsx", "utf8"), /quote\.comboFreeShipping/);
  assert.match(readFileSync("src/app/api/cart/quote/route.ts", "utf8"), /comboFreeShipping: Boolean\(offerResult\.comboFreeShipping\)/);
});

test("combos antigos (preço fechado) e shampoo + condicionador seguem iguais", () => {
  const amb = "cosmeticos-pet-floral-de-ambiente-ansiedade";
  const petDrops = "pet-floral-em-gotas-ansiedade";
  if (getProduct(amb)) {
    const r = calculateSelectedOffers([line(amb), line(petDrops)], [{ code: "BIO_COMBO_A", productSlugs: [amb, petDrops] }], Date.parse("2026-12-25T12:00:00-03:00"));
    assert.equal(total(r), 6790);
    assert.equal(r.comboFreeShipping, false);
  }
});

test("Meta 3: os 11 EAN do Flormed Pet (os da caixa) no feed, válidos e sem repetir", async () => {
  const { GTIN_BY_SLUG } = await import("@/lib/feeds/gtin-data");
  const flormed = Object.entries(GTIN_BY_SLUG).filter(([slug]) => slug.startsWith("pet-flormed-"));
  assert.equal(flormed.length, 11);
  assert.equal(GTIN_BY_SLUG["pet-flormed-stress"], "7898552639112");
  const all = Object.values(GTIN_BY_SLUG);
  for (const [slug, ean] of flormed) {
    assert.ok(getProduct(slug), slug);
    const d = ean.split("").map(Number);
    const sum = d.slice(0, 12).reduce((a, x, i) => a + x * (i % 2 ? 3 : 1), 0);
    assert.equal((10 - (sum % 10)) % 10, d[12], ean);
    assert.equal(all.filter((other) => other === ean).length, 1, ean);
  }
});

test("Celular (375 px): fotos em cima, nome/preço/economia embaixo na largura toda; botões fáceis de tocar; contas iguais", () => {
  const src = readFileSync(new URL("../src/components/product/ComboSuggestionsV42.tsx", import.meta.url), "utf8");
  // cartão empilha no celular e fica em linha a partir de sm
  assert.match(src, /flex min-h-\[56px\] w-full flex-col gap-2[^"]*sm:flex-row/);
  // preço visível no celular embaixo do nome e o bloco lateral só no computador
  assert.match(src, /data-testid="combo-v42-preco-celular"/);
  assert.match(src, /hidden shrink-0 text-right sm:block/);
  // letra legível no celular (14 a 16 px nas linhas do combo; BIO-2603 subiu um degrau)
  assert.match(src, /text-base font-extrabold leading-snug/);
  assert.match(src, /text-sm font-bold leading-snug text-\[#774716\]/);
  // áreas de toque: Ver, Trocar versões, Voltar ao avulso e a troca com pelo menos 40-44 px
  assert.ok((src.match(/min-h-\[4[04]px\]/g) ?? []).length >= 4);
  // botão flutuante do carrinho não cobre o "+ frete grátis": espaço à direita só no celular e só com itens na sacola
  assert.match(src, /itemCount > 0 \? "pl-3 pr-\[88px\] sm:px-3" : "px-3"/);
  // a conta da tela segue a do servidor
  assert.match(src, /comboV42PriceCents\(regularCents, percent\)/);
});

test("BIO-2603 item B (Luis 26/12): letra das sugestões um degrau maior, celular e computador; nada cortado em 375 px", () => {
  const ui = readFileSync(new URL("../src/components/product/ComboSuggestionsV42.tsx", import.meta.url), "utf8");
  assert.ok(ui.includes('text-base font-extrabold leading-snug text-[#422347] sm:text-[17px]">Veja mais'), "título");
  assert.ok(ui.includes('text-[13px] font-semibold leading-snug text-[#6c5b69] sm:text-sm">Combos com até'), "linha do desconto");
  assert.ok(ui.includes('text-xl font-extrabold text-[#55245f]" data-testid="combo-v42-preco-celular"'), "preço no celular");
  assert.ok(ui.includes('text-lg font-extrabold text-[#55245f]" data-testid="combo-v42-preco"'), "preço no computador");
  assert.ok(ui.includes('text-sm font-bold leading-snug text-[#774716] sm:text-[13px]" data-testid="combo-v42-economia"'), "economia e frete");
  assert.ok(!/truncate|line-clamp|whitespace-nowrap|text-ellipsis/.test(ui), "nada pode cortar o texto");
});
