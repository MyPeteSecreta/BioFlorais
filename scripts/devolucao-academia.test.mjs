/*
 * Item 3 (08/12): devolução de pedido com cupom de criadora avisa a Academia (evento "refunded") e o rodapé não diz mais
 * "Sem álcool*" com "*exceto Dose Única" (Luis 08/12; antes o texto tinha saído). Base do prêmio que volta = produtos − descontos; frete e desconto do Pix fora.
 * Modelo: Secreta 4b2e9c9.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { partnerRefundBaseCents, partnerRefundOccurrenceId } from "../src/lib/partners/refund-base.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("base da devolução = produtos − descontos (frete nunca entra)", () => {
  // R$ 100 de produtos, R$ 10 de promoção, R$ 9 do cupom da criadora (10% em cascata), frete à parte
  assert.equal(partnerRefundBaseCents({ subtotalCents: 10000, promotionDiscountCents: 1000, partnerCouponDiscountCents: 900 }), 8100);
  // todos os descontos de mercadoria
  assert.equal(
    partnerRefundBaseCents({ subtotalCents: 20000, offerDiscountCents: 500, promotionDiscountCents: 1500, couponDiscountCents: 1000, partnerCouponDiscountCents: 1700 }),
    15300
  );
  // colunas vazias contam zero; nunca negativo
  assert.equal(partnerRefundBaseCents({ subtotalCents: 5000, offerDiscountCents: null }), 5000);
  assert.equal(partnerRefundBaseCents({ subtotalCents: 1000, promotionDiscountCents: 5000 }), 0);
});

test("occurrenceId limpo e curto; vazio não manda", () => {
  assert.equal(partnerRefundOccurrenceId("  mp:ORD123:refunded "), "mp:ORD123:refunded");
  assert.equal(partnerRefundOccurrenceId("x".repeat(200)).length, 120);
  assert.equal(partnerRefundOccurrenceId("   "), "");
});

test("enqueuePartnerRefunded: evento refunded, uma vez por ocorrência, com a base que voltou", () => {
  const confirm = read("src/lib/partners/confirm-paid.ts");
  const start = confirm.indexOf("export async function enqueuePartnerRefunded(");
  assert.ok(start > 0, "função existe");
  const body = confirm.slice(start, confirm.indexOf("export async function confirmPartnerPaid("));
  assert.ok(body.includes('eventType: "refunded"'));
  assert.ok(body.includes("`${BRAND}:${orderId}:refunded:${occurrenceId}`"), "eventId por ocorrência");
  assert.ok(body.includes("occurrenceId,"), "manda o occurrenceId");
  assert.ok(body.includes("commissionBaseReversalCents: partnerRefundBaseCents(order)"), "manda a base");
  assert.ok(body.includes("if (!order || (!order.partnerCouponId && !comboWon)) return { partner: false as const };"), "sem criadora (nem combo vencedor, COM-2607): nada");
  assert.ok(body.includes(".onConflictDoNothing({ target: partnerEventOutbox.eventId })"), "não duplica");
  assert.ok(body.includes("} catch (error) {"), "nunca lança");
  assert.ok(!/shipping/i.test(body), "frete não entra na base");
});

test("aviso do Mercado Pago: devolução total chama enqueuePartnerRefunded", () => {
  const webhook = read("src/app/api/webhooks/mercadopago/route.ts");
  assert.ok(webhook.includes('import { enqueuePartnerRefunded } from "@/lib/partners/confirm-paid";'));
  assert.ok(webhook.includes('if (remote.status === "refunded") {\n        await enqueuePartnerRefunded(localOrder.id, {\n          occurrenceId: `mp:${externalId}:refunded`,'));
});

test("rodapé: \"Sem álcool*\" com a ressalva \"*exceto Dose Única\" (Luis 08/12: só a Dose Única tem álcool)", () => {
  const footer = read("src/components/layout/SiteFooter.tsx");
  assert.ok(footer.includes("Sem álcool*"));
  assert.ok(footer.includes("*exceto Dose Única"));
  assert.ok(footer.includes("Flores frescas brasileiras"));
});
