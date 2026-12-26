// Premiação da criadora quando o combo vence o cupom (COM-2607, Mestre 26/12/2026): bloco creatorWhenComboWins no aviso
// "pedido criado", no formato da Academia (9573896), chave própria DESLIGADA.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BIO_PREMIACAO_COMBO_ON, premiacaoComboOn, creatorWhenComboWinsBlock, comboWonOrderCreatedPayload, comboWonFromOrderCreated, paidProductsCentsOf,
} from "@/lib/partners/combo-won";
import { creatorRecordWhenComboWins } from "@/lib/commerce/combo-vs-coupon";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ON = { BIO_PREMIACAO_COMBO_ON: "1" };
// O exemplo da Academia: produtos R$ 120,00, combo R$ 20,00, frete R$ 15,00 -> base R$ 100,00.
const commercial = { subtotalCents: 12000, promotionDiscountCents: 2000, commercialCouponDiscountCents: 0, shippingCents: 1500 };
const decision = { status: "decided", winner: "combo", differenceCents: 913 };
const partner = { code: "ANAFLOR", partnerId: "p-1", partnerCouponId: "c-1" };
const creator = creatorRecordWhenComboWins({ typedCode: " anaflôr ", partner, lookupFailed: false, decision, couponRefused: null });
const payload = (extra = {}) => comboWonOrderCreatedPayload({ orderId: "o1", creator, partnerApplied: false, commercial, orderCreatedAt: "2026-12-26T12:00:00Z", env: ON, ...extra });

test("chave DESLIGADA por padrão: nada sai", () => {
  assert.equal(BIO_PREMIACAO_COMBO_ON, false);
  assert.equal(premiacaoComboOn({}), false);
  assert.equal(payload({ env: {} }), null);
});

test("formato da Academia: sem partner, desconto da criadora zero, bloco completo e base = produtos pagos sem frete", () => {
  const p = payload();
  assert.equal(p.eventType, "order_created");
  assert.equal(p.eventId, "bio-florais:o1:order_created");
  assert.equal(p.partner, undefined);
  assert.equal(p.commercial.partnerDiscountCents, 0);
  assert.equal(p.commercial.totalCents, 11500);
  assert.deepEqual(p.creatorWhenComboWins, {
    typedCode: "anaflôr", reason: "COMBO_MENOR_VALOR", found: true, code: "ANAFLOR", partnerId: "p-1", partnerCouponId: "c-1",
    discountApplied: false, commissionPaid: false, paidProductsCents: 10000,
  });
  // A Academia confere: subtotal − promoção − cupom comercial (sem frete).
  const c = p.commercial;
  assert.equal(c.subtotalCents - c.promotionDiscountCents - c.commercialCouponDiscountCents, p.creatorWhenComboWins.paidProductsCents);
  assert.equal(paidProductsCentsOf({ ...commercial, commercialCouponDiscountCents: 500 }), 9500, "cupom comercial sai da base");
  assert.equal(paidProductsCentsOf({ ...commercial, shippingCents: 9900 }), 10000, "frete nunca entra");
});

test("um pedido, uma premiação: cupom aplicado vale o caminho normal; mesmo eventId e sem repetir na fila", () => {
  assert.equal(payload({ partnerApplied: true }), null);
  const route = read("src/app/api/orders/create/route.ts");
  const normal = route.indexOf("if (partnerCoupon) {\n") >= 0 ? route.indexOf("if (partnerCoupon) {\n") : route.indexOf("if (partnerCoupon) {\r\n");
  const combo = route.indexOf("comboWonOrderCreatedPayload({");
  assert.ok(normal > 0 && combo > normal, "o bloco do combo está no 'senão' do cupom aplicado");
  assert.ok(route.slice(normal, combo).includes("} else {"));
  assert.ok(route.slice(combo, combo + 1500).includes("onConflictDoNothing({ target: partnerEventOutbox.eventId })"));
  assert.ok(!route.slice(normal, combo).includes("creatorWhenComboWins"), "o aviso do cupom aplicado segue igual");
});

test("motivos: os 4 da Academia; código não achado (sem falha de consulta) não vira aviso", () => {
  for (const [d, refused, reason] of [
    [decision, null, "COMBO_MENOR_VALOR"],
    [{ ...decision, differenceCents: 0 }, null, "EMPATE_VALE_COMBO"],
    [{ status: "needs-shipping" }, null, "SEM_CEP_VALE_COMBO"],
    [null, "cupom recusado", "CUPOM_RECUSADO"],
  ]) {
    const record = creatorRecordWhenComboWins({ typedCode: "ANAFLOR", partner, lookupFailed: false, decision: d, couponRefused: refused });
    assert.equal(creatorWhenComboWinsBlock(record, commercial).reason, reason);
  }
  const notFound = creatorRecordWhenComboWins({ typedCode: "NAOEXISTE", partner: null, lookupFailed: false, decision, couponRefused: null });
  assert.equal(creatorWhenComboWinsBlock(notFound, commercial), null);
  const lookupFailed = creatorRecordWhenComboWins({ typedCode: "ANAFLOR", partner: null, lookupFailed: true, decision, couponRefused: null });
  assert.equal(creatorWhenComboWinsBlock(lookupFailed, commercial).found, false, "a Academia procura pelo código");
  assert.equal(creatorWhenComboWinsBlock(null, commercial), null, "sem código digitado: nada");
  assert.equal(creatorWhenComboWinsBlock(creator, { ...commercial, promotionDiscountCents: 12000 }), null, "sem produto pago: nada");
});

test("pago, cancelamento e devolução: o pedido do combo vencedor segue o caminho de hoje", () => {
  assert.deepEqual(comboWonFromOrderCreated(payload()), { partnerCouponId: "c-1" });
  assert.equal(comboWonFromOrderCreated({ partner: { partnerCouponId: "x" } }), null, "aviso normal: não confunde");
  assert.equal(comboWonFromOrderCreated(null), null);
  const paid = read("src/lib/partners/confirm-paid.ts");
  assert.equal((paid.match(/await comboWonPartner\(orderId\)/g) ?? []).length, 3, "pago, cancelado e devolvido");
  assert.ok(paid.includes("eq(partnerEventOutbox.eventId, `${BRAND}:${orderId}:order_created`)"));
});

test("comparação combo × cupom continua DESLIGADA", async () => {
  const { CUPOM_X_COMBO_ON, cupomXComboOn } = await import("@/lib/commerce/combo-vs-coupon");
  assert.equal(CUPOM_X_COMBO_ON, false);
  assert.equal(cupomXComboOn({}), false);
});
