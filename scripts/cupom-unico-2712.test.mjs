// CUPOM ÚNICO POR PEDIDO (COM-026, 27/12): um cupom só, menor valor final, criadora preservada, total diferente recusado.
// Roda as rotas reais da cotação e do pedido, com banco em memória; a "tela" usa a mesma função do checkout.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decideSingleCouponForScreen, ONE_COUPON_HELP_TEXT, refuseDifferentTotal, singleCouponMessage, winnerTotals } from "@/lib/commerce/single-coupon";
import { CUPOM_UNICO_ON, cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";
import { criadoraGanhaQuandoLojaVence } from "@/lib/partners/combo-won";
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

test("dois cupons SEM combo: vale o maior desconto; o da loja que perde não é gasto", async () => {
  ligada(true);
  const antes = await loja.usos("GPT10");
  const { status, data, decision } = await comprar({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10", partnerCouponCode: "ANA20", paymentMethod: "pix" });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(decision.winner, "partner");
  assert.equal(data.order.partnerCouponDiscountCents, 1794);
  assert.equal(data.order.couponDiscountCents, 0);
  assert.equal(data.order.couponCode, null);
  assert.equal(await loja.usos("GPT10"), antes);

  const avisos = await loja.avisosDe(data.order.id);
  assert.equal(avisos.length, 1, "um aviso só");
  assert.ok(avisos[0].partner && !avisos[0].creatorWhenComboWins, "criadora aplicada = caminho normal");
});

test("empate entre os dois cupons: fica o da criadora", async () => {
  ligada(true);
  const { data, decision } = await comprar({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10", partnerCouponCode: "ANA10" });
  assert.equal(decision.winner, "partner");
  assert.equal(data.order.partnerCouponCode, "ANA10");
});

test("cupom da LOJA vence: a criadora fica no pedido e vai à Academia com 20% dos produtos pagos; dá para desligar só isso", async () => {
  ligada(true);
  const compra = { items: [{ productSlug: FM, qty: 3 }], couponCode: "LOJA25", partnerCouponCode: "ANA10", paymentMethod: "pix" };
  const { data, decision } = await comprar(compra);
  assert.equal(decision.winner, "commercial");
  assert.equal(data.order.partnerCouponDiscountCents, 0);

  const [aviso, ...outros] = await loja.avisosDe(data.order.id);
  const pagos = 8970 - data.order.couponDiscountCents;
  assert.equal(outros.length, 0);
  assert.equal(aviso.partner, undefined);
  assert.equal(aviso.creatorWhenComboWins.reason, "COMBO_MENOR_VALOR", "motivo aceito pela Academia");
  assert.equal(aviso.creatorWhenComboWins.paidProductsCents, pagos, "sem frete, depois do cupom da loja");
  const c = aviso.commercial;
  assert.equal(c.subtotalCents - c.promotionDiscountCents - c.commercialCouponDiscountCents, pagos, "a conta que a Academia confere");

  process.env.BIO_CRIADORA_LOJA_VENCE_OFF = "1";
  assert.equal(criadoraGanhaQuandoLojaVence(), false);
  const semPremio = await comprar(compra);
  const peloCombo = await comprar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode: "ANA5" });
  delete process.env.BIO_CRIADORA_LOJA_VENCE_OFF;
  assert.deepEqual(await loja.avisosDe(semPremio.data.order.id), []);
  assert.equal((await ajustes(semPremio.data.order.id)).comboVsCoupon.creatorIdentified.storeCouponWon, true, "continua registrada no pedido");
  assert.equal((await loja.avisosDe(peloCombo.data.order.id)).length, 1, "a premiação do combo não muda");
});

test("três lados: combo com frete grátis × criadora × loja; o combo vence e nenhum cupom entra", async () => {
  ligada(true);
  const { data, decision } = await comprar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], couponCode: "GPT10", partnerCouponCode: "ANA5" });
  assert.equal(decision.winner, "none");
  assert.equal(data.order.totalCents, 5681);
  assert.equal(data.order.shippingCents, 0);
  assert.equal(data.order.couponDiscountCents + data.order.partnerCouponDiscountCents, 0);
  assert.equal((await loja.avisosDe(data.order.id))[0].creatorWhenComboWins.paidProductsCents, 5681);
});

test("cupom vence o combo: sai o desconto E o frete grátis do combo", async () => {
  ligada(true);
  const { data, decision } = await comprar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], couponCode: "GPT10", partnerCouponCode: "ANA20" });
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
  assert.equal((await loja.criar({ items: compra.items, couponCode: "GPT10", partnerCouponCode: "ANA5" })).status, 409, "página antiga com dois cupons");
  assert.deepEqual([await loja.contar("orders"), await loja.contar("customers")], antes);

  assert.equal((await loja.criar({ ...compra, expectedTotalCents: menor.data.totalCents })).status, 200);
});

test("página antiga sem o que comparar e compra sem cupom seguem como hoje", async () => {
  ligada(true);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 1 }] })).status, 200);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 1 }], couponCode: "GPT10" })).status, 200);
  assert.equal((await loja.criar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA] })).status, 200);
});

test("cupom da loja recusado não derruba o da criadora; se ele valia na tela, o motivo volta no campo dele", async () => {
  ligada(true);
  const base = { items: [{ productSlug: FM, qty: 3 }], partnerCouponCode: "ANA10", couponCode: "VENCIDO" };
  const certo = await loja.criar({ ...base, expectedTotalCents: 8970 - 897 });
  assert.equal(certo.status, 200, JSON.stringify(certo.data));
  assert.equal(certo.data.order.partnerCouponCode, "ANA10");

  const outro = await loja.criar({ ...base, expectedTotalCents: 4485 });
  assert.equal(outro.status, 409);
  assert.equal(outro.data.code, "COUPON_REFUSED");
  assert.equal(outro.data.field, "coupon");
  assert.match(outro.data.error, /VENCIDO expirou/);
});

test("Academia fora do ar com a criadora vencendo na tela: pede para tentar de novo, sem tirar o cupom", async () => {
  ligada(true);
  loja.mundo.academiaForaDoAr = true;
  const r = await loja.criar({ items: [{ productSlug: FM, qty: 3 }], partnerCouponCode: "ANA20", couponCode: "GPT10", expectedTotalCents: 8970 - 1794 });
  loja.mundo.academiaForaDoAr = false;
  assert.equal(r.status, 409);
  assert.equal(r.data.code, "PARTNER_LOOKUP_FAILED");
});

test("saldo da Academia (CRED) tira os cupons, segue com o combo e confere o total", async () => {
  ligada(true);
  loja.mundo.creditoCents = 2000;
  const split = splitStoreCredit({ merchandiseCents: 5681, shippingCents: 0, creditValueCents: 2000, paymentMethod: "pix" });
  const compra = { items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], storeCreditCode: "CREDABCD1234", couponCode: "GPT10", paymentMethod: "pix" };
  assert.equal((await loja.criar({ ...compra, expectedTotalCents: split.totalCents - 1 })).status, 409);
  const { status, data } = await loja.criar({ ...compra, expectedTotalCents: split.totalCents });
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.order.totalCents, split.totalCents);
  assert.equal(data.order.couponDiscountCents, 0);
});

test("60 sacolas sorteadas: tela = servidor = menor dos três valores, no Pix e no cartão, com um aviso no máximo", async () => {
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
      couponCode: [null, "GPT10", "LOJA25", "FIXO8"][sorte(4)],
      partnerCouponCode: [null, "ANA5", "ANA10", "ANA20"][sorte(4)],
      paymentMethod: sorte(2) ? "pix" : "card",
    };
    if (!compra.couponCode && !compra.partnerCouponCode) compra.couponCode = "GPT10";

    const { decision, total, status, data } = await comprar(compra);
    const rotulo = JSON.stringify({ compra, fretes: loja.mundo.fretes, data });
    assert.equal(status, 200, rotulo);
    assert.equal(data.order.totalCents, total, rotulo);
    const lados = [combo ? decision.none : null, decision.partner, decision.commercial].filter(Boolean).map((side) => side.totalCents);
    assert.equal(total, Math.min(...lados), rotulo);
    assert.ok(!(data.order.couponDiscountCents && data.order.partnerCouponDiscountCents), "nunca dois cupons");
    assert.equal((await loja.avisosDe(data.order.id)).length, compra.partnerCouponCode ? 1 : 0, rotulo);
    venceu[decision.winner] += 1;
  }
  loja.mundo.fretes = [10.45, 21.9];
  assert.ok(venceu.none && venceu.partner && venceu.commercial, `os três lados precisam aparecer: ${JSON.stringify(venceu)}`);
});

test("sem CEP: com combo fica o combo; dois cupons sem combo já mostram o melhor", async () => {
  ligada(true);
  const semCep = async (items, offers) =>
    decideSingleCouponForScreen({ quote: await loja.cotar(items, offers), commercial: LOJA.LOJA25, partnerPercent: 10, shipping: null, paymentMethod: "pix" });
  const comCombo = await semCep([{ productSlug: FM, qty: 2 }], [DUPLA]);
  assert.equal(comCombo.winner, "none");
  assert.equal(comCombo.versusCombo.status, "needs-shipping");
  assert.equal((await semCep([{ productSlug: FM, qty: 2 }], [])).winner, "commercial");
});

test("explicação: qual cupom ficou, por quê, e que a indicação continua registrada", async () => {
  ligada(true);
  const codes = { partner: "ANA10", commercial: "LOJA25" };
  const { decision } = await tela({ items: [{ productSlug: FM, qty: 3 }], couponCode: "LOJA25", partnerCouponCode: "ANA10" });
  assert.deepEqual(singleCouponMessage(decision, codes, { percents: [], freeShipping: false }), {
    title: "Aplicamos o melhor cupom para você!",
    lines: ["Vale um cupom por pedido. Usamos o LOJA25, que deixa a sua compra com o menor valor.", "A indicação ANA10 continua registrada no seu pedido."],
  });
  const um = await tela({ items: [{ productSlug: FM, qty: 3 }], couponCode: "GPT10" });
  assert.equal(singleCouponMessage(um.decision, codes, { percents: [], freeShipping: false }), null, "um cupom só, sem combo: nada a explicar");
});

test("tela: segue a marca da cotação, manda o total, mostra o cupom não usado e o texto certo; sacola explica", () => {
  const checkout = ler("src/app/checkout/page.tsx");
  const sacola = ler("src/app/carrinho/page.tsx");
  assert.ok(!/BIO_CUPOM_UNICO|cupomUnicoOn/.test(checkout + sacola), "a tela não lê a chave");
  assert.ok(checkout.includes("decideSingleCouponForScreen({"));
  assert.ok(checkout.includes("...(quote?.singleCoupon\n                          ? { expectedTotalCents:"), "o total só vai com a chave ligada");
  assert.ok(checkout.includes("? ONE_COUPON_HELP_TEXT\n"));
  assert.ok(checkout.includes("não usado: vale um cupom por pedido"));
  assert.ok(sacola.includes("{quote?.singleCoupon ? (") && sacola.includes("ONE_COUPON_HELP_TEXT"));
  assert.match(ONE_COUPON_HELP_TEXT, /menor valor/);

  const pedido = ler("src/app/api/orders/create/route.ts");
  assert.ok(pedido.indexOf("refuseDifferentTotal({") < pedido.indexOf(".insert(customers)"), "recusa antes de gravar");
  assert.equal(refuseDifferentTotal({ totalCents: 10, expectedTotalCents: 10, choice: null }), null);
});
