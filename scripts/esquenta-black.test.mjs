/*
 * Esquenta Black (10% de 04/11 a 26/11) e Black Friday (25% de 27/11 a 30/11) no B2C da Bio: datas em São Paulo, preço sobre o
 * preço do site, cupom comercial soma e cupom da criadora vale o maior (com comissão), Pix sobre o valor com desconto, frete pela base do preço do site, sacola/servidor/
 * checkout com a mesma conta, sale_price nos feeds e B2B intocado.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import {
  CAMPAIGN_PHASES,
  activeCampaign,
  campaignUnitPriceCents,
  couponDiscountOn,
  decideCampaignCoupons,
  partnerDiscountOn,
  feedCampaignPhase,
  isCampaignPath,
  saleEffectiveDate,
} from "../src/lib/campaign/esquenta-black.ts";
import { buildFeedItem, renderGoogleFeedXml, renderMetaFeedCsv, META_CSV_COLUMNS } from "../src/lib/feeds/products.ts";
import { bioProducts } from "../src/lib/catalog/bio-products.ts";
import { pixDiscountCents } from "../src/lib/checkout/benefits.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const at = (iso) => Date.parse(iso);
const esquenta = CAMPAIGN_PHASES.find((phase) => phase.key === "esquenta");
const black = CAMPAIGN_PHASES.find((phase) => phase.key === "black");

test("datas em São Paulo: Esquenta de 04/11 00:00 a 26/11 23:59; Black de 27/11 00:00 a 30/11 23:59; fora disso, nada", () => {
  assert.equal(activeCampaign(at("2026-11-03T23:59:59-03:00")), null);
  assert.equal(activeCampaign(at("2026-11-04T00:00:00-03:00"))?.key, "esquenta");
  assert.equal(activeCampaign(at("2026-11-04T02:59:59Z")), null, "03/11 23:59 em SP");
  assert.equal(activeCampaign(at("2026-11-26T23:59:59-03:00"))?.key, "esquenta");
  assert.equal(activeCampaign(at("2026-11-27T00:00:00-03:00"))?.key, "black");
  assert.equal(activeCampaign(at("2026-11-30T23:59:59-03:00"))?.key, "black");
  assert.equal(activeCampaign(at("2026-12-01T00:00:00-03:00")), null);

  assert.equal(esquenta.percent, 10);
  assert.equal(black.percent, 25);
  assert.equal(esquenta.priceLabel, "Preço Esquenta Black");
  assert.equal(black.priceLabel, "Preço Black");
  assert.equal(esquenta.strip, "Esquenta Black em tudo até 26/11 · Frete grátis a partir de R$ 70");
  assert.equal(black.strip, "Black Friday em tudo até 30/11 · Frete grátis a partir de R$ 70");
  // a faixa não destaca o percentual (07/11); o desconto continua no preço
  for (const phase of CAMPAIGN_PHASES) assert.ok(!/%/.test(phase.strip), phase.key);
  assert.deepEqual(CAMPAIGN_PHASES.map((phase) => phase.percent), [10, 25]);
});

test("preço: percentual sobre o preço do site, ao centavo; Pix (4%) sobre o valor já com desconto", () => {
  assert.equal(campaignUnitPriceCents(3590, null), 3590);
  assert.equal(campaignUnitPriceCents(3590, esquenta), 3231);
  assert.equal(campaignUnitPriceCents(3590, black), 2693);
  assert.equal(pixDiscountCents(3231), pixDiscountCents(campaignUnitPriceCents(3590, esquenta)));
  assert.ok(pixDiscountCents(3231) < pixDiscountCents(3590), "Pix sobre o valor com desconto");
});

test("cupom x campanha (regra do Luis 05/11): comercial soma sobre o preço com desconto; criadora vale o maior e mantém a comissão", () => {
  const gpt10 = { discountType: "percentage", discountValue: 10 };
  const floresce20 = { discountType: "percentage", discountValue: 20 };
  const fixed = { discountType: "fixed", discountValue: 1000 };
  // 2 florais de R$ 35,90: site R$ 71,80; Esquenta R$ 64,62; Black R$ 53,86
  const esq = { siteSubtotalCents: 7180, siteOfferDiscountCents: 0, campaignSubtotalCents: 6462, campaignOfferDiscountCents: 0 };
  const blk = { ...esq, campaignSubtotalCents: 5386 };
  const none = { ...esq, campaignSubtotalCents: null, campaignOfferDiscountCents: null };

  assert.equal(couponDiscountOn(gpt10, 6462), 646);
  assert.equal(couponDiscountOn(fixed, 600), 600, "fixo nunca passa da base");
  assert.equal(partnerDiscountOn(15, 7180), 1077);
  assert.equal(partnerDiscountOn(null, 7180), 0);

  // só o Esquenta
  let d = decideCampaignCoupons({ ...esq, commercial: null, partnerDiscountPercent: null });
  assert.deepEqual([d.campaignApplied, d.promotionDiscountCents, d.merchandiseCents], [true, 718, 6462]);

  // GPT10 SOMA: 10% sobre R$ 64,62 = R$ 6,46 -> R$ 58,16
  d = decideCampaignCoupons({ ...esq, commercial: gpt10, partnerDiscountPercent: null });
  assert.deepEqual([d.campaignApplied, d.promotionDiscountCents, d.commercialBaseCents, d.commercialCouponCents, d.merchandiseCents], [true, 718, 6462, 646, 5816]);
  // FLORESCE20 soma: 20% sobre R$ 64,62 = R$ 12,92 -> R$ 51,70; na Black: 20% sobre R$ 53,86 = R$ 10,77 -> R$ 43,09
  assert.equal(decideCampaignCoupons({ ...esq, commercial: floresce20, partnerDiscountPercent: null }).merchandiseCents, 5170);
  assert.equal(decideCampaignCoupons({ ...blk, commercial: floresce20, partnerDiscountPercent: null }).merchandiseCents, 4309);

  // Cupom da criadora (Academia) SOMA com a campanha (Luis, 23/11), sobre o preço já promocional; nunca "overridden".
  // criadora 15% no Esquenta: 15% de R$ 64,62 = R$ 9,69 -> R$ 54,93
  d = decideCampaignCoupons({ ...esq, commercial: null, partnerDiscountPercent: 15 });
  assert.deepEqual([d.campaignApplied, d.promotionDiscountCents, d.partnerBaseCents, d.partnerCouponCents, d.partnerDiscountOverridden, d.merchandiseCents], [true, 718, 6462, 969, false, 5493]);

  // criadora 10% no Esquenta: 10% de R$ 64,62 = R$ 6,46 -> R$ 58,16 (antes empatava e não dava nada)
  d = decideCampaignCoupons({ ...esq, commercial: null, partnerDiscountPercent: 10 });
  assert.deepEqual([d.campaignApplied, d.partnerCouponCents, d.partnerDiscountOverridden, d.partnerBaseCents, d.merchandiseCents], [true, 646, false, 6462, 5816]);

  // criadora 10% na Black: 10% de R$ 53,86 = R$ 5,39 -> R$ 48,47
  d = decideCampaignCoupons({ ...blk, commercial: null, partnerDiscountPercent: 10 });
  assert.deepEqual([d.campaignApplied, d.partnerCouponCents, d.partnerDiscountOverridden, d.partnerBaseCents, d.merchandiseCents], [true, 539, false, 5386, 4847]);

  // GPT10 + criadora 10% no Esquenta: comercial R$ 6,46 -> R$ 58,16; criadora 10% de R$ 58,16 = R$ 5,82 -> R$ 52,34
  d = decideCampaignCoupons({ ...esq, commercial: gpt10, partnerDiscountPercent: 10 });
  assert.deepEqual([d.campaignApplied, d.commercialCouponCents, d.partnerBaseCents, d.partnerCouponCents, d.partnerDiscountOverridden, d.merchandiseCents], [true, 646, 5816, 582, false, 5234]);

  // sem campanha: a regra antiga (comercial e depois criadora, sobre o preço do site)
  d = decideCampaignCoupons({ ...none, commercial: gpt10, partnerDiscountPercent: 15 });
  assert.deepEqual([d.campaignApplied, d.commercialCouponCents, d.partnerCouponCents, d.partnerDiscountOverridden, d.merchandiseCents], [false, 718, 969, false, 5493]);
});

test("cotação da sacola (servidor): no Esquenta, item com riscado, promoção = 10%, total com desconto; base do frete e do cupom = preço do site", async () => {
  const { POST } = await import("../src/app/api/cart/quote/route.ts");
  const realNow = Date.now;
  const sono = bioProducts.find((p) => p.slug === "adulto-floral-em-gotas-sono");
  const quote = async () => (await POST(new Request("http://x/api/cart/quote", { method: "POST", body: JSON.stringify({ items: [{ productSlug: sono.slug, qty: 2 }] }) }))).json();

  try {
    Date.now = () => at("2026-11-10T12:00:00-03:00");
    const q = await quote();
    assert.equal(q.campaign.key, "esquenta");
    assert.equal(q.items[0].sitePriceCents, sono.priceCents);
    assert.equal(q.items[0].unitPriceCents, campaignUnitPriceCents(sono.priceCents, esquenta));
    assert.equal(q.grossSubtotalCents, 2 * sono.priceCents);
    assert.equal(q.promotionDiscountCents, 2 * sono.priceCents - 2 * campaignUnitPriceCents(sono.priceCents, esquenta));
    assert.equal(q.totalCents, 2 * campaignUnitPriceCents(sono.priceCents, esquenta));
    assert.equal(q.siteTotalCents, 2 * sono.priceCents, "base do frete grátis e dos cupons");

    Date.now = () => at("2026-11-03T12:00:00-03:00");
    const before = await quote();
    assert.equal(before.campaign, null);
    assert.equal(before.promotionDiscountCents, 0);
    assert.equal(before.totalCents, before.siteTotalCents);
  } finally {
    Date.now = realNow;
  }
});

test("pedido (servidor) e checkout: a mesma função (decideCampaignCoupons); comercial sobre a base com a campanha; criadora registrada com comissão; frete pelo preço praticado (22/11)", () => {
  const order = read("src/app/api/orders/create/route.ts");
  assert.ok(order.includes("activeCampaign(Date.now())") && order.includes("decideCampaignCoupons({"));
  assert.ok(!order.includes("decideCampaign({") && !order.includes("commercialCoupon = null;") && !order.includes("partnerCoupon = null;"), "nenhum cupom é descartado pela campanha");
  assert.ok(/resolveCoupon\(\s*body\.couponCode,\s*campaignCouponBaseCents,/.test(order), "comercial validado sobre o valor com a campanha");
  assert.ok(order.includes("creatorCouponBaseCents(campaignCouponBaseCents, commercialCoupon)"), "criadora validada sobre o preço promocional depois do comercial (item 23)");
  assert.ok(order.includes("partnerDiscountOverridden ? 0 : partnerCoupon.discountPercent"), "evento da parceira (campo legado, sempre false desde 23/11)");
  assert.ok(order.includes("String(partnerDiscountOverridden ? 0 : partnerCoupon.discountPercent)"), "pedido: percentual de desconto da criadora 0");
  assert.ok(/const partnerCommissionCents =\s*partnerCoupon &&/.test(order), "comissão continua quando há cupom da criadora");
  assert.ok(order.includes("campaign: campaignApplied && campaign ?"), "registro no pedido");
  // Luis, 22/11: o frete grátis (R$ 70) olha o preço PRATICADO (com a campanha), antes de cupons e Pix
  assert.ok(order.includes("subtotalCents: freeShippingBaseCents(campaign && campaignOfferResult ? campaignOfferResult.grossSubtotalCents : subtotalCents, 0, comboFreeShipping),"));
  // Pix sobre o valor com desconto
  assert.ok(order.includes("subtotalCents - offerDiscountCents - promotionDiscountCents - couponDiscountCents - partnerCouponDiscountCents"));

  const checkout = read("src/app/checkout/page.tsx");
  assert.ok(checkout.includes("decideCampaignCoupons({") && !checkout.includes("couponBeatsCampaign"));
  assert.ok(checkout.includes("const couponBaseOf = (quote: Quote) => quote.siteTotalCents ?? quote.totalCents;"));
  assert.ok(checkout.includes("const commercialBaseOf = (quote: Quote) => (quote.singleCoupon && quote.couponScenario ? quote.couponScenario.totalCents : quote.totalCents);"));
  assert.equal((checkout.match(/validateCommercialCoupon\([^)]*commercialBaseOf\(quote\)/g) ?? []).length, 3, "GPT10, revalidação e aplicar: base com a campanha");
  assert.ok(!/validateCommercialCoupon\([^)]*couponBaseOf\(quote\)/.test(checkout));
  assert.ok(!checkout.includes("Cupom da parceira registrado") && !checkout.includes("partnerCouponOverridden"), "sem aviso de 'vale o maior' (item 23)");
  assert.ok(!checkout.includes("O cupom não soma com o"));
  assert.equal((checkout.match(/data-testid="desconto-campanha"/g) ?? []).length, 1, "uma linha só no resumo");
});

test("tela: faixa no topo só no B2C; preço com riscado na página do produto, barra fixa, kit, sacola, sugestões, /para e quiz", () => {
  assert.equal(isCampaignPath("/produto/x"), true);
  for (const p of ["/parceiros", "/parceiros/x", "/b2b/oferta/x", "/admin/b2b"]) assert.equal(isCampaignPath(p), false, p);
  assert.ok(read("src/app/layout.tsx").includes("<CampaignStrip />"));

  const page = read("src/app/produto/[slug]/page.tsx");
  assert.ok(page.includes("<CampaignPrice") && page.includes("withPix") && !page.includes("formatBRL("), "todos os preços da página pela campanha");
  assert.ok(read("src/components/product/ProductPurchaseActions.tsx").includes("campaignUnitPriceCents(priceCents, phase, product.productSlug)"));
  assert.ok(read("src/app/carrinho/page.tsx").includes('data-testid="desconto-campanha"'));
  for (const file of ["src/components/cart/CartShippingSuggestions.tsx", "src/app/para/[slug]/page.tsx", "src/app/quiz/BioQuizClient.tsx"]) assert.ok(read(file).includes("<CampaignPriceInline"), file);
});

test("feeds: sale_price e vigência da fase atual ou da próxima; nada depois do fim; Google e Meta", () => {
  const sono = bioProducts.find((p) => p.slug === "adulto-floral-em-gotas-sono");
  const img = () => "/p.jpg";

  assert.equal(saleEffectiveDate(esquenta), "2026-11-04T00:00-0300/2026-11-26T23:59-0300");
  assert.equal(saleEffectiveDate(black), "2026-11-27T00:00-0300/2026-11-30T23:59-0300");
  assert.equal(feedCampaignPhase(at("2026-11-03T10:00:00-03:00"))?.key, "esquenta", "antes: já publica a próxima");
  assert.equal(feedCampaignPhase(at("2026-11-28T10:00:00-03:00"))?.key, "black");
  assert.equal(feedCampaignPhase(at("2026-12-01T10:00:00-03:00")), null);

  const now = buildFeedItem(sono, "https://www.bioflorais.com.br", img, at("2026-11-03T10:00:00-03:00"));
  assert.equal(now.price, "35.90 BRL");
  assert.equal(now.salePrice, "32.31 BRL");
  assert.equal(now.salePriceEffectiveDate, "2026-11-04T00:00-0300/2026-11-26T23:59-0300");
  const xml = renderGoogleFeedXml([now], "https://www.bioflorais.com.br");
  assert.ok(xml.includes("<g:sale_price>32.31 BRL</g:sale_price>") && xml.includes("<g:sale_price_effective_date>2026-11-04T00:00-0300/2026-11-26T23:59-0300</g:sale_price_effective_date>"));
  assert.ok(META_CSV_COLUMNS.includes("sale_price") && META_CSV_COLUMNS.includes("sale_price_effective_date"));
  assert.ok(renderMetaFeedCsv([now]).trim().endsWith(",32.31 BRL,2026-11-04T00:00-0300/2026-11-26T23:59-0300"));

  const after = buildFeedItem(sono, "https://www.bioflorais.com.br", img, at("2026-12-01T10:00:00-03:00"));
  assert.equal(after.salePrice, null);
  assert.ok(!renderGoogleFeedXml([after], "https://x").includes("sale_price"));
});

test("B2B intocado: nada do B2B importa a campanha", () => {
  const walk = (dir) => readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
  const root = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  const b2b = ["src/lib/b2b", "src/app/b2b", "src/app/api/b2b", "src/app/parceiros"].flatMap((d) => walk(path.join(root, d))).filter((f) => /\.(ts|tsx)$/.test(f));
  assert.ok(b2b.length > 20);
  for (const file of b2b) assert.ok(!readFileSync(file, "utf8").includes("campaign/esquenta-black"), file);
});

test("Omie: a Central calcula o desconto por subtotal + frete − total; o pedido grava subtotal pelo preço do site e todos os descontos em discount_cents", async () => {
  const { calculateSelectedOffers } = await import("../src/lib/commerce/offers.ts");
  const omieDiscount = (order) => order.subtotalCents + order.shippingCents - order.totalCents; // omie-order-source.ts (Central)

  // a mesma conta de /api/orders/create (offerLines, decideCampaignCoupons, Pix sobre os produtos, frete à parte)
  const orderMoney = ({ qty, phase, commercial = null, partnerPercent = null, commissionPercent = 10, pix = false, shippingCents = 0 }) => {
    const site = 3590;
    const line = (unit) => [{ productSlug: "adulto-floral-em-gotas-sono", name: "Sono", category: "Floral em gotas", qty, unitPriceCents: unit }];
    const siteOffers = calculateSelectedOffers(line(site), []);
    const campaignOffers = phase ? calculateSelectedOffers(line(campaignUnitPriceCents(site, phase)), []) : null;
    const d = decideCampaignCoupons({
      siteSubtotalCents: siteOffers.grossSubtotalCents,
      siteOfferDiscountCents: siteOffers.offerDiscountCents,
      campaignSubtotalCents: campaignOffers ? campaignOffers.grossSubtotalCents : null,
      campaignOfferDiscountCents: campaignOffers ? campaignOffers.offerDiscountCents : null,
      commercial,
      partnerDiscountPercent: partnerPercent,
    });
    const subtotalCents = siteOffers.grossSubtotalCents;
    const coupons = d.commercialCouponCents + d.partnerCouponCents;
    const merchandise = subtotalCents - d.offerDiscountCents - d.promotionDiscountCents - coupons;
    const pixCents = pix ? pixDiscountCents(merchandise) : 0;
    const commissionCents = partnerPercent === null ? 0 : Math.round((d.partnerBaseCents - d.partnerCouponCents) * (commissionPercent / 100));
    return { subtotalCents, shippingCents, discountCents: d.offerDiscountCents + d.promotionDiscountCents + coupons + pixCents, totalCents: merchandise - pixCents + shippingCents, pixCents, commissionCents, d };
  };
  const gpt10 = { discountType: "percentage", discountValue: 10 };

  const card = orderMoney({ qty: 2, phase: esquenta });
  assert.deepEqual([card.subtotalCents, card.totalCents, omieDiscount(card)], [7180, 6462, 718]);

  const pix = orderMoney({ qty: 2, phase: esquenta, pix: true });
  assert.equal(pix.pixCents, pixDiscountCents(6462));
  assert.equal(omieDiscount(pix), 718 + pix.pixCents, "Esquenta + Pix");
  assert.equal(omieDiscount(pix), pix.discountCents, "a identidade bate com discount_cents");

  // cupom: chega ao Omie pela mesma identidade
  assert.equal(omieDiscount(orderMoney({ qty: 2, phase: null, commercial: gpt10 })), 718, "GPT10 sem campanha");
  const gptEsq = orderMoney({ qty: 2, phase: esquenta, commercial: gpt10, pix: true });
  assert.equal(gptEsq.totalCents, 5816 - pixDiscountCents(5816), "Esquenta + GPT10 + Pix");
  assert.equal(omieDiscount(gptEsq), 718 + 646 + pixDiscountCents(5816));
  assert.equal(omieDiscount(gptEsq), gptEsq.discountCents);
  // criadora 15% SOMA com o Esquenta (23/11): 718 + 15% de R$ 64,62 (969) = 1687; comissão 10% de R$ 54,93
  const creator = orderMoney({ qty: 2, phase: esquenta, partnerPercent: 15 });
  assert.deepEqual([omieDiscount(creator), creator.commissionCents], [1687, 549]);
  // criadora 10% também soma: 718 + 646 = 1364; comissão 10% de R$ 58,16
  const tie = orderMoney({ qty: 2, phase: esquenta, partnerPercent: 10 });
  assert.deepEqual([omieDiscount(tie), tie.d.partnerCouponCents, tie.commissionCents], [1364, 646, 582]);
  // frete cobrado não entra no desconto
  const withShipping = orderMoney({ qty: 1, phase: esquenta, shippingCents: 990 });
  assert.equal(omieDiscount(withShipping), 359);

  // a rota grava exatamente esses campos (um insert só para Pix e cartão)
  const route = read("src/app/api/orders/create/route.ts");
  // cupom × combo (25/12): offerResult virou let (o cupom vencedor troca pela sacola sem combo; o subtotal bruto é o mesmo)
  assert.ok(/(const|let) offerResult =\n      calculateSelectedOffers\(\n        offerLines\(false\),/.test(route), "subtotal pelo preço do site");
  assert.ok(/const subtotalCents =\s*offerResult\s*\.grossSubtotalCents;/.test(route));
  assert.ok(/const discountCents =\s*offerDiscountCents \+\s*promotionDiscountCents \+\s*couponDiscountCents \+\s*partnerCouponDiscountCents \+\s*creditCents \+\s*paymentMethodDiscountCents;/.test(route));
  // sem crédito: produtos − descontos − Pix + frete; com o crédito +25% da Academia (10/12) o total vem de splitStoreCredit
  // (crédito entra em discount_cents, então subtotal + frete − total = desconto continua valendo para o Omie)
  assert.ok(route.includes("let totalCents = Math.max(0, merchandiseAfterDiscountsCents - paymentMethodDiscountCents + shippingCents);"));
  assert.ok(route.includes("totalCents = split.totalCents;"));
  assert.equal((route.match(/\.insert\(orders\)/g) ?? []).length, 1);
  assert.ok(/\.insert\(orders\)[\s\S]*?subtotalCents,\s*discountCents,/.test(route));
});

test("Black por produto (Luis, 15/11): 25% em tudo, Virtudes Divinas 35%, Flormed 30%; Esquenta 10% em tudo; preço riscado sem % no texto", async () => {
  const { campaignPercentFor, offerBeatsCampaign } = await import("../src/lib/campaign/esquenta-black.ts");
  const { campaignSelectedOffers } = await import("../src/lib/campaign/campaign-offers.ts");
  const virtudes = bioProducts.find((p) => p.lineSlug === "virtudes-divinas");
  const adulto = bioProducts.find((p) => p.slug === "adulto-floral-em-gotas-sono");

  assert.equal(campaignPercentFor(black, virtudes.slug), 35);
  assert.equal(campaignPercentFor(black, adulto.slug), 25);
  assert.equal(campaignPercentFor(black, "flormed-exemplo-30ml"), 30, "regra pronta para Flormed (hoje sem produto na Bio)");
  assert.equal(campaignPercentFor(black, null), 25);
  assert.equal(campaignPercentFor(esquenta, virtudes.slug), 10, "Esquenta: 10% em tudo, sem exceção");
  assert.equal(campaignUnitPriceCents(virtudes.priceCents, black, virtudes.slug), Math.round((virtudes.priceCents * 65) / 100));
  assert.equal(campaignUnitPriceCents(3590, black, adulto.slug), 2693);
  for (const p of bioProducts.filter((p) => p.lineSlug === "virtudes-divinas")) assert.equal(campaignPercentFor(black, p.slug), 35, p.slug);
  const flormed = bioProducts.filter((p) => /(^|-)flormed(-|$)/.test(p.slug));
  assert.equal(flormed.length, 17, "Flormed Adulto (3) e Baby (3) no catálogo (15/11) + Flormed Pet (11, 24/12)");
  for (const p of flormed) assert.equal(campaignPercentFor(black, p.slug), 30, p.slug);
  assert.equal(campaignUnitPriceCents(3290, black, "adulto-flormed-sono"), 2303);
  assert.equal(bioProducts.filter((p) => p.lineSlug !== "virtudes-divinas" && !flormed.includes(p) && campaignPercentFor(black, p.slug) !== 25).length, 0, "o resto: 25%");

  // combo × campanha: vale o maior, nunca os dois (combo de 10% não soma na campanha; empate fica com a campanha)
  assert.equal(offerBeatsCampaign(10, esquenta, ["cosmeticos-shampoo-x"]), false);
  assert.equal(offerBeatsCampaign(10, black, ["cosmeticos-shampoo-x"]), false);
  assert.equal(offerBeatsCampaign(30, black, ["cosmeticos-shampoo-x"]), true);
  assert.equal(offerBeatsCampaign(30, black, [virtudes.slug]), false, "35% da Virtudes vence 30%");
  assert.equal(offerBeatsCampaign(10, null), true, "fora da campanha o combo vale");
  const combo = [{ code: "BIO_SHAMPOO_CONDICIONADOR_10", qty: 1, productSlugs: ["a", "b"] }];
  assert.deepEqual(campaignSelectedOffers(combo, esquenta), []);
  assert.deepEqual(campaignSelectedOffers(combo, null), combo);

  // nenhum % de Black/Esquenta em texto do site
  for (const phase of CAMPAIGN_PHASES) for (const text of [phase.strip, phase.priceLabel]) assert.ok(!/%/.test(text), text);
  const price = read("src/components/campaign/CampaignPrice.tsx");
  assert.ok(!/phase\.percent|campaignPercentFor/.test(price), "a tela não mostra o percentual da campanha");

  // servidor, sacola, telas e feeds usam o percentual do produto
  assert.ok(read("src/app/api/orders/create/route.ts").includes("campaignUnitPriceCents(product.priceCents, campaign, product.slug)"));
  assert.ok(read("src/app/api/orders/create/route.ts").includes("campaignSelectedOffers(selectedOffers, campaign)"));
  assert.ok(read("src/app/api/cart/quote/route.ts").includes("campaignUnitPriceCents(product.priceCents, campaign, product.slug)"));
  assert.ok(read("src/app/api/cart/quote/route.ts").includes("campaignSelectedOffers(requestedOffers, campaign)"));
  assert.ok(read("src/lib/feeds/products.ts").includes("campaignUnitPriceCents(product.priceCents as number, phase, product.slug)"));
  assert.ok(read("src/app/produto/[slug]/page.tsx").includes("<CampaignKitPriceInline"));
});

test("feeds (21/11): o preço troca na virada de 27/11 00:00 e volta ao normal em 01/12 00:00; nenhum % no feed", () => {
  const sono = bioProducts.find((p) => p.slug === "adulto-floral-em-gotas-sono");
  const virtudes = bioProducts.find((p) => /^virtudes-divinas-/.test(p.slug));
  const flormed = bioProducts.find((p) => /(^|-)flormed(-|$)/.test(p.slug));
  const img = () => "/p.jpg";
  const url = "https://www.bioflorais.com.br";
  const item = (p, iso) => buildFeedItem(p, url, img, at(iso));

  // Esquenta (10%) até 26/11 23:59:59; a vigência já termina nesse instante.
  const e = item(sono, "2026-11-26T23:59:59-03:00");
  assert.equal(e.salePrice, "32.31 BRL");
  assert.equal(e.salePriceEffectiveDate, "2026-11-04T00:00-0300/2026-11-26T23:59-0300");

  // 27/11 00:00: Black (25%; Virtudes 35%; Flormed 30%) e vigência da Black.
  const b = item(sono, "2026-11-27T00:00:00-03:00");
  assert.equal(b.price, "35.90 BRL", "o preço de lista não muda");
  assert.equal(b.salePrice, "26.93 BRL");
  assert.equal(b.salePriceEffectiveDate, "2026-11-27T00:00-0300/2026-11-30T23:59-0300");
  if (virtudes) assert.equal(item(virtudes, "2026-11-28T12:00:00-03:00").salePrice, feedPrice35(virtudes));
  if (flormed) assert.equal(item(flormed, "2026-11-28T12:00:00-03:00").salePrice, `${(Math.round(flormed.priceCents * 0.7) / 100).toFixed(2)} BRL`);

  // 30/11 23:59:59 ainda Black; 01/12 00:00 sem preço promocional nos dois feeds.
  assert.equal(item(sono, "2026-11-30T23:59:59-03:00").salePrice, "26.93 BRL");
  const depois = item(sono, "2026-12-01T00:00:00-03:00");
  assert.equal(depois.salePrice, null);
  assert.equal(depois.salePriceEffectiveDate, null);
  assert.ok(!renderGoogleFeedXml([depois], url).includes("sale_price"));
  assert.ok(renderMetaFeedCsv([depois]).trim().endsWith(",,"), "Meta: colunas de promoção vazias");

  // Sem percentual de campanha nos campos de preço/vigência/rótulo dos feeds.
  for (const iso of ["2026-11-10T10:00:00-03:00", "2026-11-28T10:00:00-03:00"]) {
    const it = item(sono, iso);
    for (const v of [it.price, it.salePrice, it.salePriceEffectiveDate, it.adLabel]) assert.ok(!/%/.test(String(v)), String(v));
  }
});

function feedPrice35(p) {
  return `${(Math.round(p.priceCents * 0.65) / 100).toFixed(2)} BRL`;
}
