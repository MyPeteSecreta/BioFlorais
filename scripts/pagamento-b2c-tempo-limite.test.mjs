/*
 * Pagamento B2C (Luis 07/12, pedido #C22E9091): aviso do cartão em 15 s, Pix com tempo-limite (tela 25 s, rota 20 s) e mensagem
 * clara, e forma de pagamento travada depois de criar o pedido (com "Prefiro pagar com ...").
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lib = await import("../src/lib/payments/checkout-timeouts.ts");
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("tempos e textos", () => {
  assert.equal(lib.CARD_FORM_TIMEOUT_MS, 15000);
  assert.equal(lib.PIX_SCREEN_TIMEOUT_MS, 25000);
  assert.ok(lib.PIX_PROVIDER_TIMEOUT_MS < lib.PIX_SCREEN_TIMEOUT_MS, "a rota responde antes da tela desistir");
  assert.equal(
    lib.CARD_FORM_TIMEOUT_MESSAGE,
    "O formulário do cartão não carregou neste navegador. Desative o bloqueador de anúncios ou tente outro navegador. Se preferir, pague com Pix."
  );
  assert.equal(lib.isTimeoutError(new DOMException("x", "TimeoutError")), true);
  assert.equal(lib.isTimeoutError(new DOMException("x", "AbortError")), true);
  assert.equal(lib.isTimeoutError(new Error("x")), false);
});

test("fetchWithTimeout: corta no tempo e lança TimeoutError; resposta rápida passa", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = (_url, init) =>
      new Promise((_resolve, reject) => init.signal.addEventListener("abort", () => reject(new DOMException("parou", "AbortError"))));
    await assert.rejects(lib.fetchWithTimeout("/x", {}, 30), (error) => error.name === "TimeoutError");

    globalThis.fetch = async () => new Response("{\"ok\":true}", { status: 200 });
    const response = await lib.fetchWithTimeout("/x", {}, 1000);
    assert.deepEqual(await lib.readJsonSafe(response), { ok: true });
    assert.equal(await lib.readJsonSafe(new Response("<html>erro</html>", { status: 502 })), null, "HTML não estoura");
  } finally {
    globalThis.fetch = original;
  }
});

test("fiação: cartão avisa sem onReady; Pix da tela e da rota com tempo-limite; forma travada após criar o pedido", () => {
  const card = read("src/components/payments/MercadoPagoCardPayment.tsx");
  assert.ok(card.includes("window.setTimeout(() => setFormTimedOut(true), CARD_FORM_TIMEOUT_MS)"));
  assert.ok(card.includes("setFormReady(true);"));
  assert.ok(card.includes("{CARD_FORM_TIMEOUT_MESSAGE}"));

  const page = read("src/app/checkout/page.tsx");
  assert.ok(page.includes("PIX_SCREEN_TIMEOUT_MS,\n          pixAbort.signal"));
  assert.ok(page.includes("isTimeoutError(error)\n            ? PIX_TIMEOUT_MESSAGE"));
  assert.ok(page.includes("pixAbort.abort();"));
  assert.ok(page.includes("const paymentLocked = Boolean(pendingOrderId);"));
  assert.ok(page.includes(`disabled={paymentLocked && paymentMethod !== "pix"}`));
  assert.ok(page.includes(`disabled={paymentLocked && paymentMethod !== "card"}`));
  assert.ok(page.includes(`window.sessionStorage.removeItem("bio-payment-pending");\n    } catch {\n      // sessionStorage indisponivel nao pode bloquear a troca.`));

  const route = read("src/app/api/payments/mercadopago/pix/route.ts");
  assert.ok(route.includes("signal: AbortSignal.timeout(PIX_PROVIDER_TIMEOUT_MS)"));
  assert.ok(route.includes("return NextResponse.json({ error: PIX_TIMEOUT_MESSAGE }, { status: 504 });"));
});
