// Aviso à Academia só em falha REAL de consulta (27/12): código inexistente ou vencido não vira aviso; Academia fora do ar vira.
// Roda a rota real do pedido, com banco em memória e Academia simulada.
import test from "node:test";
import assert from "node:assert/strict";
import { lookupPartnerCoupon, partnerCodeHasValidLength, PartnerCouponInvalidError } from "@/lib/partners/coupon-lookup";
import { prepararPedidos, DUPLA, FM } from "./apoio-pedido-memoria.mjs";

// As chaves antigas e a única: o teste vale antes e depois do cupom único.
for (const key of ["BIO_CUPOM_X_COMBO_PREVIA", "BIO_PREMIACAO_COMBO_ON", "BIO_CUPOM_UNICO_ON"]) process.env[key] = "1";

const loja = await prepararPedidos();
loja.mundo.criadoras.ANA = 5;

// Dupla Flormed no cartão: 59,80 − 5% = 56,81, frete do combo grátis. O cupom de 5% perde para o combo.
const comprar = (partnerCouponCode) =>
  loja.criar({ items: [{ productSlug: FM, qty: 2 }], offers: [DUPLA], partnerCouponCode, expectedTotalCents: 5681 });

test("código inexistente: pedido sai com o combo e NENHUM aviso vai para a fila", async () => {
  const { status, data } = await comprar("NAOEXISTE");
  assert.equal(status, 200, JSON.stringify(data));
  assert.equal(data.order.totalCents, 5681);
  assert.deepEqual(await loja.avisosDe(data.order.id), []);

  const creator = JSON.parse((await loja.pedido(data.order.id)).commercial_adjustments_json).comboVsCoupon.creatorIdentified;
  assert.equal(creator.found, false);
  assert.equal(creator.lookupFailed, false);
  assert.equal(creator.typedCode, "NAOEXISTE", "o código digitado continua guardado no pedido");
});

test("Academia fora do ar: o pedido sai com o combo e o aviso VAI, para ela procurar pelo código", async () => {
  loja.mundo.academiaForaDoAr = true;
  const { status, data } = await comprar("ANA");
  loja.mundo.academiaForaDoAr = false;

  assert.equal(status, 200, JSON.stringify(data));
  const [aviso, ...outros] = await loja.avisosDe(data.order.id);
  assert.equal(outros.length, 0, "um aviso só");
  assert.equal(aviso.creatorWhenComboWins.typedCode, "ANA");
  assert.equal(aviso.creatorWhenComboWins.found, false);
});

test("código válido que perde para o combo: aviso com a criadora achada", async () => {
  const { data } = await comprar("ANA");
  const [aviso] = await loja.avisosDe(data.order.id);
  assert.equal(aviso.creatorWhenComboWins.found, true);
  assert.equal(aviso.creatorWhenComboWins.paidProductsCents, 5681);
});

test("código de 1 letra nem consulta a Academia (ela responderia erro 400)", async () => {
  const antes = loja.mundo.consultas.length;
  const { data } = await comprar("A");
  assert.equal(loja.mundo.consultas.length, antes);
  assert.deepEqual(await loja.avisosDe(data.order.id), []);
  assert.equal(partnerCodeHasValidLength("AB"), true);
  assert.equal(partnerCodeHasValidLength("A".repeat(61)), false);
});

test("a regra: só o cupom inválido deixa de ser falha", async () => {
  const invalid = await lookupPartnerCoupon(async () => { throw new PartnerCouponInvalidError("não vale"); });
  assert.deepEqual(invalid, { partner: null, lookupFailed: false, refused: "não vale" });
  const down = await lookupPartnerCoupon(async () => { throw new Error("rede caiu"); });
  assert.equal(down.lookupFailed, true);
});
