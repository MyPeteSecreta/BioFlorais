/*
 * Cartão B2C (Luis, 27/12, TEC-2701): o formulário do Mercado Pago não pode ser recriado enquanto a cliente digita (apagava os dados),
 * erro leve não pode dizer que "não carregou", e cada passo fica anotado no pedido sem nenhum dado do cartão ou pessoal.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { cardFormCause, isCardScreenStep, recordCardStep, safeCardCode, serverCardErrorCode } from "../src/lib/payments/card-steps.ts";
import { openCardScreen } from "./apoio-cartao-tela.mjs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const ORDER = "50b98660-9802-4541-9612-964c885ac3ca";
const FILE = "src/components/payments/MercadoPagoCardPayment.tsx";
const refused = async () => Response.json({ error: "Algum dado do cartão não confere." }, { status: 402 });

test("tela: um formulário só; parcela, erro leve e recusa não apagam o que foi digitado; nada do cartão sai nos passos", async () => {
  const screen = await openCardScreen({ file: FILE, props: { orderId: ORDER, amountCents: 10770, payerEmail: "cliente@exemplo.test" }, fetchImpl: refused });
  const { brick, calls, settle, act } = screen;
  assert.equal(brick.created, 1, "carregar não recria o formulário");
  brick.typed = "4111";

  await screen.clickInstallment(2);
  await settle();
  assert.deepEqual([brick.created, brick.typed], [1, "4111"], "tocar na parcela");

  const callbacks = brick.settings.callbacks;
  await act(async () => { callbacks.onBinChange("41111111"); callbacks.onBinChange("42222222"); });
  await act(async () => callbacks.onError({ type: "non_critical", cause: "get_card_bin_payment_methods_failed", message: "bin 41111111" }));
  await settle();
  assert.deepEqual([brick.created, brick.typed], [1, "4111"], "erro leve");
  assert.ok(!screen.text().includes("Não foi possível carregar"), "erro leve não diz que não carregou");

  await act(async () => { await assert.rejects(callbacks.onSubmit({ token: "tok_secreto", payment_method_id: "visa", installments: 2 })); });
  await settle();
  assert.deepEqual([brick.created, brick.typed], [1, "4111"], "recusa");
  assert.ok(screen.text().includes("Algum dado do cartão não confere."));

  await act(async () => callbacks.onError({ type: "critical", cause: "fields_setup_failed" }));
  assert.ok(screen.text().includes("Não foi possível carregar o formulário do cartão"));

  const sent = calls.filter((call) => call.url.endsWith("/step"));
  assert.deepEqual(sent.map((call) => call.body.step), ["opened", "ready", "typing", "form_error", "submitted", "form_error"]);
  for (const { body } of sent) {
    assert.deepEqual(Object.keys(body).filter((key) => !["orderId", "step", "code", "device"].includes(key)), []);
    assert.ok(!/4111|4222|tok_|visa|@|cliente/.test(JSON.stringify({ ...body, orderId: "" })), JSON.stringify(body));
  }
  await screen.close();
});

test("lojista (B2B): recusa também não recria o formulário", async () => {
  const screen = await openCardScreen({ file: "src/components/payments/B2BMercadoPagoCardPayment.tsx", props: { orderId: ORDER, b2bToken: "x", amountCents: 60000, payerEmail: "loja@exemplo.test", onStatusChange() {} }, fetchImpl: refused });
  await screen.act(async () => { await assert.rejects(screen.brick.settings.callbacks.onSubmit({ token: "t", payment_method_id: "visa", installments: 1 })); });
  await screen.settle();
  assert.equal(screen.brick.created, 1);
  await screen.close();
});

test("códigos: só os da lista; texto livre vira 'outro'; falha do servidor sai só com a categoria", () => {
  assert.equal(safeCardCode("card_token_creation_failed"), "card_token_creation_failed");
  assert.equal(safeCardCode("4111 1111 1111 1111"), "outro");
  assert.equal(safeCardCode({ a: 1 }), "outro");
  assert.equal(safeCardCode(""), null);
  assert.equal(cardFormCause({ cause: "maria@exemplo.test" }), "outro");
  assert.equal(serverCardErrorCode(new TypeError("fetch failed")), "mp_sem_resposta");
  assert.equal(serverCardErrorCode(new Error("Mercado Pago did not return an order id.")), "mp_resposta_invalida");
  assert.equal(serverCardErrorCode(new Error("cpf 123")), "erro_interno");
  assert.ok(isCardScreenStep("ready") && !isCardScreenStep("server_error") && !isCardScreenStep("shipped"));
});

test("gravação: só pedido de cartão B2C aberto e recente, uma vez; falha do banco não atrapalha o pagamento", async () => {
  const seen = [];
  assert.equal(await recordCardStep(async (text, params) => { seen.push({ text, params }); return [{ id: 1 }]; }, { orderId: ORDER, step: "form_error", code: "4111", device: "iPhone da Maria" }), true);
  assert.deepEqual(seen[0].params, [ORDER, "card_step_form_error", "outro"]);
  for (const rule of ["payment_method = 'card'", "IN ('pending', 'checkout_pending')", "b2b_client_id IS NULL", "interval '24 hours'", "NOT EXISTS"]) assert.ok(seen[0].text.includes(rule), rule);
  assert.equal(await recordCardStep(async () => { throw new Error("sem tabela"); }, { orderId: ORDER, step: "ready" }), false);
});

test("fiação: a cliente não vê os passos no acompanhamento; a falha técnica no servidor fica anotada", () => {
  assert.ok(read("src/lib/order-tracking.ts").includes("event NOT LIKE 'card\\\\_step\\\\_%'"));
  assert.ok(read("src/app/api/payments/mercadopago/card/route.ts").includes('step: "server_error", code: serverCardErrorCode(paymentError)'));
});
