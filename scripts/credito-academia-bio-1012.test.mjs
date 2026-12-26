/*
 * Crédito +25% da Academia no site da Bio (plano de 10/12): código CRED… vale 125% do saldo da criadora, paga produtos e
 * frete, NÃO junta com cupom (a promoção fica), pedido 100% pago com o crédito sai pago sem gateway, pago → baixa,
 * cancelado/abandonado → solta. Sem SQL na Bio.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

import { isStoreCreditCode, normalizeStoreCreditCode, splitStoreCredit } from "../src/lib/checkout/store-credit-math.ts";
import { signStoreCreditRequest } from "../src/lib/partners/store-credit-api.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("código CRED: formato da Academia (CRED + 6 a 12 letras/números)", () => {
  assert.equal(isStoreCreditCode("CREDAB12CD34"), true);
  assert.equal(isStoreCreditCode(" credab12cd34 "), true);
  assert.equal(normalizeStoreCreditCode(" credab12cd34 "), "CREDAB12CD34");
  assert.equal(isStoreCreditCode("CRED12"), false);
  assert.equal(isStoreCreditCode("GPT10"), false);
  assert.equal(isStoreCreditCode("CRED-AB12CD34"), false);
  assert.equal(isStoreCreditCode(null), false);
});

test("crédito cobre tudo (produtos + frete): total 0, sem Pix, usa só o necessário", () => {
  const split = splitStoreCredit({ merchandiseCents: 10_000, shippingCents: 990, creditValueCents: 12_500, paymentMethod: "pix" });

  assert.deepEqual(split, { creditCents: 10_990, paymentMethodDiscountCents: 0, totalCents: 0, coversAll: true });
});

test("crédito parcial no Pix: desconto Pix normal nos produtos, crédito abate o resto", () => {
  const split = splitStoreCredit({ merchandiseCents: 20_000, shippingCents: 0, creditValueCents: 12_500, paymentMethod: "pix" });

  // Pix 4% de 200,00 = 8,00; devido 192,00; crédito 125,00; paga 67,00
  assert.equal(split.paymentMethodDiscountCents, 800);
  assert.equal(split.creditCents, 12_500);
  assert.equal(split.totalCents, 6_700);
  assert.equal(split.coversAll, false);
});

test("crédito parcial no cartão: sem desconto, paga o resto", () => {
  const split = splitStoreCredit({ merchandiseCents: 20_000, shippingCents: 1_590, creditValueCents: 12_500, paymentMethod: "card" });

  assert.deepEqual(split, { creditCents: 12_500, paymentMethodDiscountCents: 0, totalCents: 9_090, coversAll: false });
});

test("Pix + crédito fecham o pedido: total 0 e o crédito usa só o que falta", () => {
  const split = splitStoreCredit({ merchandiseCents: 10_000, shippingCents: 0, creditValueCents: 9_800, paymentMethod: "pix" });

  assert.deepEqual(split, { creditCents: 9_600, paymentMethodDiscountCents: 400, totalCents: 0, coversAll: true });
});

test("assinatura HMAC igual à do pacote @angelblancdigital/partners (METHOD, path, timestamp, nonce, sha256 do corpo)", () => {
  const body = JSON.stringify({ brand: "bio-florais", action: "consultar", code: "CREDAB12CD34" });
  const canonical = ["POST", "/api/public/partners/store-credit", "1765000000000", "nonce-1", createHash("sha256").update(body).digest("hex")].join("\n");
  const expected = createHmac("sha256", "segredo-de-teste").update(canonical).digest("hex");

  assert.equal(signStoreCreditRequest("segredo-de-teste", "/api/public/partners/store-credit", body, "1765000000000", "nonce-1"), expected);

  const pkg = read("node_modules/@angelblancdigital/partners/dist/client.js");
  assert.match(pkg, /method\.toUpperCase\(\),\s*path,\s*timestamp,\s*nonce,\s*bodyHash,\s*\]\.join\("\\n"\)/);
});

test("pedido: crédito tira os cupons, segura o código ANTES de gravar e solta se a gravação falhar", () => {
  const route = read("src/app/api/orders/create/route.ts");

  assert.match(route, /if \(storeCreditCode\) \{\n\s*body\.couponCode = null;\n\s*body\.partnerCouponCode = null;/);
  assert.ok(route.indexOf('storeCreditRequest("segurar"') < route.indexOf(".insert(orders)"), "segurar vem antes do insert");
  assert.match(route, /id: newOrderId,/);
  assert.match(route, /if \(heldStoreCredit\) \{[\s\S]*storeCreditRequest\("soltar"/);
  assert.match(route, /heldStoreCredit = null;/);
});

test("pedido 100% pago com crédito: payments 'credito_academia' + finalização comum; forma de pagamento nula", () => {
  const route = read("src/app/api/orders/create/route.ts");

  assert.match(route, /'credito_academia', \$2, 'credito', 'paid'/);
  assert.match(route, /finalizeMercadoPagoPaid\(\{ orderId: order\.id, providerPaymentId: `credito:\$\{storeCreditCode\}`/);
  assert.match(route, /storeCreditCoversAll && paymentMethodDiscountCents === 0\n\s*\? null/);
  assert.match(route, /checkoutPaymentMethod === "card" && !storeCreditCoversAll/);
});

test("pago → baixar (antes do retorno sem cupom); cancelado → soltar; abandonado 3 dias → soltar no cron", () => {
  const paid = read("src/lib/partners/confirm-paid.ts");

  assert.ok(paid.indexOf('enqueueStoreCredit(orderId, "baixar")') < paid.indexOf("if (!order || (!order.partnerCouponId && !comboWon)) {\n    return {"));
  assert.match(paid, /enqueuePartnerCancelled[\s\S]*?enqueueStoreCredit\(orderId, "soltar"\)/);

  const cron = read("src/app/api/cron/remind-unpaid-orders/route.ts");
  assert.match(cron, /releaseAbandonedStoreCredits\(getAppSqlRunner\(\)\)/);

  const store = read("src/lib/partners/store-credit.ts");
  assert.match(store, /STORE_CREDIT_ABANDON_DAYS = 3/);
  assert.match(store, /status IN \('pending', 'checkout_pending'\)/);
});

test("fila: evento store_credit_* vai para a rota de crédito; recusa de negócio = dead_letter com o motivo", () => {
  const outbox = read("src/lib/partners/outbox.ts");

  assert.match(outbox, /event\.eventType\.startsWith\("store_credit_"\)/);
  assert.match(outbox, /refusal \? "dead_letter" : "delivered"/);

  const api = read("src/lib/partners/store-credit-api.ts");
  // baixa segura de novo antes (código solto por abandono e pedido pago depois volta para o pedido)
  assert.match(api, /if \(payload\.action === "baixar"\) \{\n\s*await storeCreditRequest\("segurar"/);
});

test("checkout: código CRED no campo de cupom, mesma conta do servidor e envio no pedido", () => {
  const page = read("src/app/checkout/page.tsx");

  assert.match(page, /if \(isStoreCreditCode\(code\)\) \{[\s\S]*?\/api\/store-credit\/validate/);
  assert.match(page, /splitStoreCredit\(\{/);
  assert.match(page, /storeCreditCode:\n\s*appliedStoreCredit\?\.code \?\?/);
  assert.match(page, /Finalizar com o saldo/);
  assert.match(page, /O saldo da Academia n\\u00e3o junta com cupom/);
});
