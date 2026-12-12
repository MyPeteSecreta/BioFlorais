/*
 * Checkout no celular (12/12): o Pix e o erro aparecem na tela, "Você paga" usa a conta do total, e criar o pedido ou cotar o frete
 * tem tempo-limite com frase clara. Provado antes na tela de 375 px com respostas simuladas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lib = await import("../src/lib/payments/checkout-timeouts.ts");
const page = readFileSync(new URL("../src/app/checkout/page.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("falha de rede, tempo-limite e erro da loja viram a frase certa", () => {
  const msg = lib.ORDER_NO_ANSWER_MESSAGE;

  assert.equal(lib.requestErrorMessage(new DOMException("x", "TimeoutError"), msg), msg);
  assert.equal(lib.requestErrorMessage(new TypeError("Failed to fetch"), msg), msg);
  assert.equal(lib.requestErrorMessage(new Error("Sem estoque."), msg), "Sem estoque.");
  assert.equal(lib.requestErrorMessage("x", msg), msg);
  assert.ok(msg.includes("Nada foi cobrado") && msg.includes("(21) 3955-3713"));
});

test("a tela desce até o Pix depois de criar o pedido", () => {
  assert.ok(page.includes('const pixWaiting = Boolean(pendingOrderId) && paymentMethod === "pix" && pendingOrderStatus !== "paid";'));
  assert.ok(page.includes('document.getElementById("bio-payment-pending-state")?.scrollIntoView('));
});

test("o erro aparece junto do botão fixo e some quando a cliente corrige", () => {
  assert.ok(page.includes('const fixedBarAlert = pendingOrderId ? "" : orderError || shippingError'));
  assert.ok(page.includes('data-testid="erro-barra-fixa"'));
  assert.ok(page.includes('onChange={() => {\n              setOrderError("");'));
});

test("pedido e frete com tempo-limite e leitura segura", () => {
  assert.match(page, /fetchWithTimeout\(\s*"\/api\/orders\/create"/);
  assert.match(page, /fetchWithTimeout\(\s*"\/api\/shipping\/quote"/);
  assert.ok(page.includes("ORDER_SCREEN_TIMEOUT_MS\n") && page.includes("SHIPPING_SCREEN_TIMEOUT_MS\n"));
});

test("a opção de frete usa a conta do total, e o campo Número não empurra a página", () => {
  assert.equal(page.split("computeB2CShipping({").length - 1, 2);
  assert.ok(!/option\.priceCents \*\s*0\.25/.test(page));
  assert.ok(!page.includes("window.scrollBy("));
});
