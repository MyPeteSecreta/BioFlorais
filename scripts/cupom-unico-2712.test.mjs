// CUPOM ÚNICO POR PEDIDO (COM-2703, 27/12): um cupom, o que a cliente aplicou; o sistema não escolhe. Combo × cupom: menor valor.
// Roda as rotas reais da cotação e do pedido, com banco em memória; a "tela" usa a mesma função do checkout.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chooseCouponMessage, couponSwapMessage, decideSingleCouponForScreen, linkCouponAllowed, ONE_COUPON_HELP_TEXT, refuseDifferentTotal, refuseTwoCoupons, singleCouponMessage, winnerTotals } from "@/lib/commerce/single-coupon";
import { CUPOM_UNICO_ON, cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";
import { comboWonOrderCreatedPayload, CRIADORA_GANHA_QUANDO_LOJA_VENCE } from "@/lib/partners/combo-won";
import { splitStoreCredit } from "@/lib/checkout/store-credit-math";
import { ANS, DUPLA, FM, prepararPedidos } from "./apoio-pedido-memoria.mjs";

const ler = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const loja = await prepararPedidos();
const LOJA = {
  GPT10: { discountType: "percentage", discountValue: 10 },
  LOJA25: { discountType: "percentage", discountValue: 25 },
  FIXO8: { discountType: "fixed", discountValue: 800 },
  UMAVEZ: { discountType: "percentage", discountValue: 15 },
};
for (const [code, rule] of Object.entries(LOJA)) await loja.cupom(code, rule.discountType, rule.discountValue);
await loja.cupom("VENCIDO", "percentage", 50, { expires_at: "2020-01-01T00:00:00Z" });
Object.assign(loja.mundo.criadoras, { ANA5: 5, ANA10: 10, ANA20: 20 });

const ligada = (on) => {
  if (on) process.env.BIO_CUPOM_UNICO_ON = "1";
  else delete process.env.BIO_CUPOM_UNICO_ON;
};
const centavos = (price) => Math.round(price * 100);

/** O que o checkout mostra: a cotação do servidor + a mesma função da página. */
async function tela({ items, offers = [], couponCode = null, partnerCouponCode = null, paymentMethod = "card" }) {
  const quote = await loja.cotar(items, offers);
  const decision = decideSingleCouponForScreen({
    quote,
    commercial: couponCode ? LOJA[couponCode] : null,
    partnerPercent: partnerCouponCode ? loja.mundo.criadoras[partnerCouponCode] : null,
    shipping: { optionCostCents: centavos(loja.mundo.fretes[0]), cheapestCostCents: centavos(Math.min(...loja.mundo.fretes)), uf: "RJ" },
    paymentMethod,
  });
  return { quote, decision, total: decision ? winnerTotals(decision).totalCents : null };
}
const comprar = async (compra) => {
  const t = await tela(compra);
  const r = await loja.criar({ ...compra, expectedTotalCents: t.total });
  return { ...t, ...r };
};
const ajustes = async (id) => JSON.parse((await loja.pedido(id)).commercial_adjustments_json);

test("chave ÚNICA e DESLIGADA; as antigas não ligam nada; a cotação só marca com ela ligada", async () => {
  assert.equal(CUPOM_UNICO_ON, false);
  assert.equal(cupomUnicoOn({}), false);
  assert.equal(cupomUnicoOn({ BIO_CUPOM_X_COMBO_PREVIA: "1", BIO_PREMIACAO_COMBO_ON: "1" }), false);
  ligada(false);
  assert.equal("singleCoupon" in (await loja.cotar([{ productSlug: FM, qty: 1 }])), false);
  assert.equal(decideSingleCouponForScreen({ quote: await loja.cotar([{ productSlug: FM, qty: 1 }]), commercial: LOJA.GPT10, partnerPercent: 10, shipping: null, paymentMethod: "pix" }), null);
  ligada(true);
  assert.equal((await loja.cotar([{ productSlug: FM, qty: 1 }])).singleCoupon, true);
});

test("chave desligada: os dois cupons somam em cascata, como hoje, e o total da tela é ignorado", async () => {
  ligada(false);
  const { status, data } = await loja.criar({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10", partnerCouponCode: "ANA10", expectedTotalCents: 1 });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.order.couponDiscountCents, 897);
  assert.equal(data.order.partnerCouponDiscountCents, 807, "10% sobre 89,70 − 8,97");
  assert.equal(data.order.totalCents, 8970 - 897 - 807);
});

test("sem cupom: pedido normal, nenhum aviso à Academia", async () => {
  ligada(true);
  const { status, data } = await loja.criar({ items: [{ productSlug: FM, qty: 3 }], expectedTotalCents: 8970 });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.order.couponDiscountCents + data.order.partnerCouponDiscountCents, 0);
  assert.deepEqual(await loja.avisosDe(data.order.id), []);
});

test("só o cupom da LOJA: desconto dele e nenhuma comissão", async () => {
  ligada(true);
  const { status, data, decision } = await comprar({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10", paymentMethod: "pix" });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(decision.winner, "commercial");
  assert.equal(data.order.couponDiscountCents, 897);
  assert.equal(data.order.partnerCouponDiscountCents, 0);
  assert.deepEqual(await loja.avisosDe(data.order.id), []);
});

test("só o cupom da CRIADORA: um aviso, pelo caminho normal", async () => {
  ligada(true);
  const { status, data, decision } = await comprar({ items: [{ productSlug: FM, qty: 3 }], partnerCouponCode: "ANA20", paymentMethod: "pix" });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(decision.winner, "partner");
  assert.equal(data.order.partnerCouponDiscountCents, 1794);
  assert.equal(data.order.couponCode, null);
  const avisos = await loja.avisosDe(data.order.id);
  assert.equal(avisos.length, 1, "um aviso só");
  assert.ok(avisos[0].partner && !avisos[0].creatorWhenComboWins);
});

test("troca: vale o último aplicado, mesmo que dê desconto MENOR; loja no lugar da criadora = sem comissão, e o contrário = um aviso", async () => {
  ligada(true);
  const items = [{ productSlug: FM, qty: 3 }];

  // ANA20 (20%) trocada por GPT10 (10%): o sistema não volta para o melhor.
  const loja10 = await comprar({ items, couponCode: "GPT10" });
  assert.equal(loja10.data.order.couponCode, "GPT10");
  assert.equal(loja10.data.order.totalCents, loja10.total);
  assert.deepEqual(await loja.avisosDe(loja10.data.order.id), []);
  assert.equal(couponSwapMessage([null, "ANA20"], "GPT10"), "Trocamos o cupom ANA20 pelo GPT10. Vale um cupom por pedido.");

  // LOJA25 (25%) trocada por ANA5 (5%).
  const criadora = await comprar({ items, partnerCouponCode: "ANA5" });
  assert.equal(criadora.data.order.partnerCouponCode, "ANA5");
  const avisos = await loja.avisosDe(criadora.data.order.id);
  assert.equal(avisos.length, 1);
  assert.ok(avisos[0].partner);
  assert.equal(couponSwapMessage(["LOJA25", null], "ANA5"), "Trocamos o cupom LOJA25 pelo ANA5. Vale um cupom por pedido.");

  assert.equal(couponSwapMessage([null, null], "ANA5"), null, "primeiro cupom: nada a avisar");
  assert.equal(couponSwapMessage(["GPT10", null], "GPT10"), null, "o mesmo cupom de novo");
});

test("trava da comissão: registro marcado como 'a loja venceu' nunca vira aviso", () => {
  ligada(true);
  assert.equal(CRIADORA_GANHA_QUANDO_LOJA_VENCE, false);
  const creator = { typedCode: "ANA10", reason: "COMBO_MENOR_VALOR", found: true, code: "ANA10" };
  const base = { orderId: "x", partnerApplied: false, commercial: { subtotalCents: 1000, promotionDiscountCents: 0, commercialCouponDiscountCents: 0, shippingCents: 0 }, orderCreatedAt: "2026-12-27T12:00:00Z" };
  assert.ok(comboWonOrderCreatedPayload({ ...base, creator }));
  assert.equal(comboWonOrderCreatedPayload({ ...base, creator: { ...creator, storeCouponWon: true } }), null);
});

test("dois códigos juntos: o servidor recusa e NADA é gravado, com ou sem combo, com ou sem o total da tela", async () => {
  ligada(true);
  const contar = async () => [await loja.contar("orders"), await loja.contar("customers"), await loja.usos("GPT10")];
  const antes = await contar();
  const dois = { items: [{ productSlug: FM, qty: 2 }], couponCode: "GPT10", partnerCouponCode: "ANA20" };

  for (const compra of [dois, { ...dois, offers: [DUPLA] }, { ...dois, expectedTotalCents: 4784 }, { ...dois, couponCode: "NAOEXISTE" }]) {
    const { status, data } = await loja.criar(compra);
    assert.equal(status, 409, JSON.stringify(data));
    assert.equal(data.code, "ONE_COUPON");
    assert.match(data.error, /um cupom por pedido.*Remova um/i);
  }
  assert.deepEqual(await contar(), antes);
  assert.equal(refuseTwoCoupons("GPT10", "  "), null);
  assert.equal(refuseTwoCoupons(null, "ANA10"), null);
});

test("combo vence: com o cupom da criadora vai um aviso de premiação; com o cupom da loja, nenhum", async () => {
  ligada(true);
  const base = { items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA] };
  const criadora = await comprar({ ...base, partnerCouponCode: "ANA5" });
  assert.equal(criadora.decision.winner, "none");
  assert.equal(criadora.data.order.totalCents, 5681);
  assert.equal(criadora.data.order.shippingCents, 0);
  assert.equal(criadora.data.order.partnerCouponDiscountCents, 0);
  const avisos = await loja.avisosDe(criadora.data.order.id);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].partner, undefined);
  assert.equal(avisos[0].creatorWhenComboWins.paidProductsCents, 5681);
  assert.equal(avisos[0].creatorWhenComboWins.reason, "COMBO_MENOR_VALOR");

  const antes = await loja.usos("GPT10");
  const daLoja = await comprar({ ...base, couponCode: "GPT10" });
  assert.equal(daLoja.decision.winner, "none");
  assert.equal(daLoja.data.order.totalCents, 5681);
  assert.deepEqual(await loja.avisosDe(daLoja.data.order.id), []);
  assert.equal(await loja.usos("GPT10"), antes, "o cupom que não entrou não é gasto");
  assert.equal((await ajustes(daLoja.data.order.id)).comboVsCoupon.creatorIdentified, null);
});

test("cupom vence o combo: sai o desconto E o frete grátis do combo", async () => {
  ligada(true);
  const { data, decision } = await comprar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode: "ANA20" });
  assert.equal(decision.winner, "partner");
  assert.equal(data.order.offerDiscountCents, 0);
  assert.ok(data.order.shippingCents > 0);
  assert.equal(data.order.totalCents, 5980 - 1196 + data.order.shippingCents);
});

test("total mexido, página antiga ou frete mudado: 409 e NADA gravado; confirmar o valor certo libera", async () => {
  ligada(true);
  const compra = { items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode: "ANA5" };
  const antes = [await loja.contar("orders"), await loja.contar("customers")];

  const menor = await loja.criar({ ...compra, expectedTotalCents: 100 });
  assert.equal(menor.status, 409);
  assert.equal(menor.data.code, "TOTAL_CHANGED");
  assert.equal(menor.data.totalCents, 5681);
  assert.match(menor.data.error, /R\$ 56,81/);
  assert.equal((await loja.criar(compra)).status, 409, "página antiga com combo e cupom");
  assert.deepEqual([await loja.contar("orders"), await loja.contar("customers")], antes);

  assert.equal((await loja.criar({ ...compra, expectedTotalCents: menor.data.totalCents })).status, 200);
});

test("página antiga sem o que comparar e compra sem cupom seguem como hoje", async () => {
  ligada(true);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 1 }] })).status, 200);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 1 }], couponCode: "GPT10" })).status, 200);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA] })).status, 200);
});

test("com combo, cupom que valia na tela e foi recusado agora: o motivo volta no campo dele e nada é gravado", async () => {
  ligada(true);
  const antes = await loja.contar("orders");
  const r = await loja.criar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], couponCode: "VENCIDO", expectedTotalCents: 4035 });
  assert.equal(r.status, 409);
  assert.equal(r.data.code, "COUPON_REFUSED");
  assert.equal(r.data.field, "coupon");
  assert.match(r.data.error, /VENCIDO expirou/);
  assert.equal(await loja.contar("orders"), antes);
});

test("Academia fora do ar com a criadora vencendo o combo na tela: pede para tentar de novo, sem tirar o cupom", async () => {
  ligada(true);
  const compra = { items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode: "ANA20" };
  const { total } = await tela(compra);
  loja.mundo.academiaForaDoAr = true;
  const r = await loja.criar({ ...compra, expectedTotalCents: total });
  loja.mundo.academiaForaDoAr = false;
  assert.equal(r.status, 409);
  assert.equal(r.data.code, "PARTNER_LOOKUP_FAILED");
});

test("saldo da Academia (CRED) tira os cupons, segue com o combo e confere o total", async () => {
  ligada(true);
  loja.mundo.creditoCents = 2000;
  const split = splitStoreCredit({ merchandiseCents: 5681, shippingCents: 0, creditValueCents: 2000, paymentMethod: "pix" });
  const compra = { items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], storeCreditCode: "CREDABCD1234", couponCode: "GPT10", partnerCouponCode: "ANA10", paymentMethod: "pix" };
  assert.equal((await loja.criar({ ...compra, expectedTotalCents: split.totalCents - 1 })).status, 409);
  const { status, data } = await loja.criar({ ...compra, expectedTotalCents: split.totalCents });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.order.totalCents, split.totalCents);
  assert.equal(data.order.couponDiscountCents, 0);
});

test("60 sacolas sorteadas com UM cupom: tela = servidor = menor entre combo e o cupom aplicado; aviso só com a criadora", async () => {
  ligada(true);
  let seed = 2712;
  const sorte = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const venceu = { none: 0, partner: 0, commercial: 0 };

  for (let i = 0; i < 60; i += 1) {
    loja.mundo.fretes = [8 + sorte(30), 45];
    const combo = sorte(3) > 0;
    const items = [{ productSlug: FM, qty: combo ? 2 + sorte(2) : 1 + sorte(4) }, ...(sorte(2) ? [{ productSlug: ANS, qty: 1 + sorte(2) }] : [])];
    const compra = {
      items,
      offers: combo ? [DUPLA] : [],
      ...(sorte(2) ? { couponCode: ["GPT10", "LOJA25", "FIXO8"][sorte(3)] } : { partnerCouponCode: ["ANA5", "ANA10", "ANA20"][sorte(3)] }),
      paymentMethod: sorte(2) ? "pix" : "card",
    };

    const { decision, total, status, data } = await comprar(compra);
    const rotulo = JSON.stringify({ compra, fretes: loja.mundo.fretes, data });
    assert.equal(status, 200, rotulo);
    assert.equal(data.order.totalCents, total, rotulo);
    const lados = [combo ? decision.none : null, decision.coupon].filter(Boolean).map((side) => side.totalCents);
    assert.equal(total, Math.min(...lados), rotulo);
    assert.ok(!(data.order.couponDiscountCents && data.order.partnerCouponDiscountCents), "nunca dois cupons");
    assert.equal((await loja.avisosDe(data.order.id)).length, compra.partnerCouponCode ? 1 : 0, rotulo);
    venceu[decision.winner] += 1;
  }
  loja.mundo.fretes = [10.45, 21.9];
  assert.ok(venceu.none && venceu.partner && venceu.commercial, `os três lados precisam aparecer: ${JSON.stringify(venceu)}`);
});

test("sem CEP: com combo fica o combo; sem combo já vale o cupom aplicado", async () => {
  ligada(true);
  const semCep = async (offers) =>
    decideSingleCouponForScreen({ quote: await loja.cotar([{ productSlug: FM, qty: 2 }], offers), commercial: LOJA.LOJA25, partnerPercent: null, shipping: null, paymentMethod: "pix" });
  const comCombo = await semCep([DUPLA]);
  assert.equal(comCombo.winner, "none");
  assert.equal(comCombo.versusCombo.status, "needs-shipping");
  assert.equal((await semCep([])).winner, "commercial");
});

test("rascunho antigo com dois cupons: nenhum entra na conta e a cliente escolhe", async () => {
  ligada(true);
  const { decision, total, quote } = await tela({ items: [{ productSlug: FM, qty: 3 }], couponCode: "LOJA25", partnerCouponCode: "ANA10" });
  assert.equal(decision.winner, "none");
  assert.equal(decision.side, null);
  assert.equal(total, quote.totalCents);
  assert.equal(chooseCouponMessage("LOJA25", "ANA10"), "Vale um cupom por pedido. Escolha qual você quer usar: LOJA25 ou ANA10.");
});

test("cupom de link só entra com a sacola sem cupom, sem código digitado e sem saldo; dois links: o último aberto", () => {
  const livre = { mine: "2026-12-27T10:00:00.000Z", other: null, applied: false, typed: false, storeCredit: false };
  assert.equal(linkCouponAllowed(livre), true);
  for (const campo of ["applied", "typed", "storeCredit"]) assert.equal(linkCouponAllowed({ ...livre, [campo]: true }), false, campo);
  assert.equal(linkCouponAllowed({ ...livre, other: "2026-12-27T11:00:00.000Z" }), false);
  assert.equal(linkCouponAllowed({ ...livre, other: "2026-12-27T09:00:00.000Z" }), true);
});

test("explicação: só combo × cupom; nenhum texto diz que o sistema escolheu o melhor cupom", async () => {
  ligada(true);
  const um = await tela({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10" });
  assert.equal(singleCouponMessage(um.decision, { partner: null, commercial: "GPT10" }, { percents: [], freeShipping: false }), null, "sem combo: nada a explicar");

  const combo = { percents: [5], freeShipping: true };
  const criadora = await tela({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode: "ANA5" });
  const texto = singleCouponMessage(criadora.decision, { partner: "ANA5", commercial: null }, combo);
  assert.ok(texto.lines.includes("A indicação ANA5 continua registrada no seu pedido."));
  const daLoja = await tela({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], couponCode: "GPT10" });
  assert.ok(!singleCouponMessage(daLoja.decision, { partner: null, commercial: "GPT10" }, combo).lines.some((line) => line.includes("indicação")));

  const fontes = ler("src/lib/commerce/single-coupon.ts") + ler("src/app/checkout/page.tsx") + ler("src/app/carrinho/page.tsx");
  assert.ok(!/melhor cupom|usamos o que deixa/i.test(fontes));
});

test("tela: a troca valida ANTES de tirar o anterior, avisa e não deixa o cupom do link voltar; envio travado com dois", () => {
  const checkout = ler("src/app/checkout/page.tsx");
  const trecho = (ini, fim) => checkout.slice(checkout.indexOf(ini), checkout.indexOf(fim, checkout.indexOf(ini)));
  const daLoja = trecho("async function handleApplyCommercialCoupon", "async function handleApplyPartnerCoupon");
  const daCriadora = trecho("async function handleApplyPartnerCoupon", "function removeCommercialCoupon");
  for (const [fonte, valida, lado] of [[daLoja, "await validateCommercialCoupon(", "commercial"], [daCriadora, "await validatePartnerCouponUi(", "partner"]]) {
    const troca = fonte.indexOf(`replaceOtherCoupons("${lado}", validation.code)`);
    assert.ok(troca > 0 && fonte.indexOf(valida) < troca, `${lado}: cupom inválido mantém o anterior`);
  }
  const troca = trecho("function replaceOtherCoupons", "async function handleApplyCommercialCoupon");
  for (const parte of ["removeGpt10(", "markCreatorLinkRemoved(", "couponSwapMessage("]) assert.ok(troca.includes(parte), parte);
  assert.equal(checkout.split('if (quote.singleCoupon && !linkCouponMayEnter("gpt10")) return;').length, 3, "antes e depois de validar");
  assert.equal(checkout.split('linkCouponMayEnter("creator")) return;').length, 3, "antes e depois de validar");
  assert.ok(checkout.indexOf("setOrderError(couponChoiceText)") < checkout.indexOf('"/api/orders/create"'), "não envia com dois cupons");
  assert.ok(checkout.includes('data-testid="cupom-trocado"') && checkout.includes('data-testid="cupom-escolha"'));
});

test("tela: segue a marca da cotação, manda o total, mostra o cupom não usado e o texto certo; sacola explica", () => {
  const checkout = ler("src/app/checkout/page.tsx");
  const sacola = ler("src/app/carrinho/page.tsx");
  assert.ok(!/BIO_CUPOM_UNICO|cupomUnicoOn/.test(checkout + sacola), "a tela não lê a chave");
  assert.ok(checkout.includes("decideSingleCouponForScreen({"));
  assert.ok(checkout.includes("...(quote?.singleCoupon\n                          ? { expectedTotalCents:"), "o total só vai com a chave ligada");
  assert.ok(checkout.includes("? ONE_COUPON_HELP_TEXT\n"));
  assert.ok(checkout.includes("não usado: ficou o combo"));
  assert.ok(sacola.includes("{quote?.singleCoupon ? (") && sacola.includes("ONE_COUPON_HELP_TEXT"));
  assert.equal(ONE_COUPON_HELP_TEXT, "Vale um cupom por pedido. Se você aplicar outro, ele entra no lugar do anterior.");

  const pedido = ler("src/app/api/orders/create/route.ts");
  assert.ok(pedido.indexOf("refuseDifferentTotal({") < pedido.indexOf(".insert(customers)"), "recusa antes de gravar");
  assert.ok(pedido.indexOf("body.partnerCouponCode = null;") < pedido.indexOf("refuseTwoCoupons(body"), "o saldo (CRED) tira os cupons antes");
  assert.equal(refuseDifferentTotal({ totalCents: 10, expectedTotalCents: 10, choice: null }), null);
});
