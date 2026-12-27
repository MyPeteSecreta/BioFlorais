/*
 * Cartão B2C (Luis, 27/12, TEC-2701): o formulário do Mercado Pago não pode ser recriado enquanto a cliente digita (apagava os dados),
 * erro leve não pode dizer que "não carregou", e cada etapa sai sem nenhum dado do cartão ou pessoal. TEC-2703: parcelas só no formulário.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { cardFormCause } from "../src/lib/payments/card-form-errors.ts";
import { openCardScreen } from "./apoio-cartao-tela.mjs";

process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON = "1";
const ORDER = "50b98660-9802-4541-9612-964c885ac3ca";
const FILE = "src/components/payments/MercadoPagoCardPayment.tsx";
const refused = async () => Response.json({ error: "Algum dado do cartão não confere." }, { status: 402 });

test("tela: um formulário só, tela no primeiro campo e no aviso de recusa; erro leve e recusa não apagam o que foi digitado; nada do cartão sai nas etapas", async () => {
  const screen = await openCardScreen({ file: FILE, props: { orderId: ORDER, amountCents: 10770, payerEmail: "cliente@exemplo.test" }, fetchImpl: refused });
  const { brick, calls, settle, act } = screen;
  assert.equal(brick.created, 1, "carregar não recria o formulário");
  brick.typed = "4111";

  assert.equal(screen.hasButton(), false, "nenhum botão de parcela fora do formulário");
  assert.ok(screen.text().includes("Em até 2x. Você escolhe as parcelas no formulário abaixo."));
  assert.equal(brick.settings.customization.paymentMethods.maxInstallments, 2);
  assert.deepEqual(screen.scrolls, ["formulario-cartao"], "vai ao formulário quando ele fica pronto");

  const callbacks = brick.settings.callbacks;
  await act(async () => callbacks.onError({ type: "non_critical", cause: "get_card_bin_payment_methods_failed", message: "bin 41111111" }));
  await settle();
  assert.deepEqual([brick.created, brick.typed], [1, "4111"], "erro leve");
  assert.ok(!screen.text().includes("Não foi possível carregar"), "erro leve não diz que não carregou");

  await act(async () => { await assert.rejects(callbacks.onSubmit({ token: "tok_secreto", payment_method_id: "visa", installments: 2 })); });
  await settle();
  assert.deepEqual([brick.created, brick.typed], [1, "4111"], "recusa");
  assert.ok(screen.text().includes("Algum dado do cartão não confere."));
  assert.equal(screen.scrolls.at(-1), "alert", "a tela vai ao aviso de recusa");

  await act(async () => callbacks.onError({ type: "critical", cause: "fields_setup_failed" }));
  assert.ok(screen.text().includes("Não foi possível carregar o formulário do cartão"));

  const sent = calls.filter((call) => call.url.endsWith("/etapa"));
  assert.deepEqual(sent.map((call) => [call.body.etapa, call.body.codigo]), [
    ["cartao_aberto", null], ["cartao_pronto", null], ["erro_tecnico", "get_card_bin_payment_methods_failed"], ["cartao_enviado", null],
    ["cartao_recusado", "outro"], ["erro_tecnico", "fields_setup_failed"],
  ]);
  for (const { body } of sent) {
    assert.deepEqual(Object.keys(body).filter((key) => !["etapa", "codigo", "tela", "visita", "pedidoId"].includes(key)), []);
    assert.ok(!/4111|4222|tok_|visa|@|cliente/.test(JSON.stringify({ ...body, pedidoId: "", visita: "" })), JSON.stringify(body));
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

test("causa do erro do formulário: só código; texto livre vira 'outro'", () => {
  assert.equal(cardFormCause({ cause: "fields_setup_failed" }), "fields_setup_failed");
  assert.equal(cardFormCause({ cause: "maria@exemplo.test" }), "outro");
  assert.equal(cardFormCause(null), "outro");
});
