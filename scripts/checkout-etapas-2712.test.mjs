/*
 * Compra no celular (TEC-2702, Luis, 27/12): etapas da compra sem dado pessoal, selo do Pix, trava do toque duplo. O SQL roda aqui num
 * Postgres em memória (PGlite). As mesmas regras valem na My Pet e na Secreta.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

import * as etapas from "../src/lib/checkout/etapas.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const page = read("src/app/checkout/page.tsx");

test("fiação: selo do Pix só com Pix, um pedido por toque, 'pago' só pelo servidor", () => {
  assert.ok(page.includes('paymentDiscountPercent: { pix: paymentMethod === "pix" ? B2C_PIX_DISCOUNT_PERCENT / 100 : 0 }'));
  assert.ok(page.indexOf("if (creatingOrderNow.current || pendingOrderId) return;") < page.indexOf("creatingOrderNow.current = true;"));
  assert.ok(!page.includes('marcarEtapa("pago"'));
  assert.ok(read("src/lib/payments/finalize-mercadopago-paid.ts").includes("if (checkoutEtapasOn()) await recordPaidStep("));
});

test("códigos: só da lista; texto livre vira 'outro'; recusa separada de falha técnica", () => {
  assert.equal(etapas.cleanStepCode("dados_ok", "maria@example.com"), null);
  assert.equal(etapas.cleanStepCode("cartao_recusado", "texto livre 4111"), "outro");
  assert.equal(etapas.cleanStepCode("forma_escolhida", "pix"), "pix");
  assert.deepEqual([374, 375, 430, 768].map(etapas.screenRange), ["ate_374", "375_429", "430_767", "768_mais"]);
  assert.deepEqual(etapas.cardFailure(402, { details: { transactions: { payments: [{ status_detail: "insufficient_amount" }] } } }), { step: "cartao_recusado", code: "insufficient_amount" });
  assert.deepEqual(etapas.cardFailure(200, { success: false, statusDetail: "high_risk" }), { step: "cartao_recusado", code: "high_risk" });
  assert.deepEqual(etapas.cardFailure(500, { error: "x" }), { step: "erro_tecnico", code: "cartao_falhou" });
  assert.deepEqual(etapas.cardFailure(502, null), { step: "erro_tecnico", code: "mp_resposta_invalida" });
});

const ORDER = "11111111-1111-4111-8111-111111111111";
const B2B = "22222222-2222-4222-8222-222222222222";
const OLD = "33333333-3333-4333-8333-333333333333";
const VISIT = "55555555-5555-4555-8555-555555555555";
const LOST = "44444444-4444-4444-8444-444444444444";

test("banco: SQL aditivo e repetível; grava só o permitido; 'pago' só pelo servidor; sem a tabela não quebra", async () => {
  const pg = new PGlite();
  const run = async (text, params = []) => (await pg.query(text, params)).rows;
  await pg.exec(`CREATE TABLE orders (id uuid PRIMARY KEY, status text, b2b_client_id uuid, b2b_offer_id uuid, created_at timestamp DEFAULT now());
    INSERT INTO orders (id, status, b2b_client_id, created_at) VALUES ('${ORDER}','pending',NULL,now()),('${B2B}','pending','${B2B}',now()),('${OLD}','paid',NULL,now() - interval '3 days');`);

  assert.equal(await etapas.recordScreenStep(run, { etapa: "checkout_aberto" }), false);
  assert.equal(await etapas.recordPaidStep(run, ORDER), false);

  const sql = read("sql/checkout_etapas.sql");
  assert.doesNotMatch(sql, /\b(DROP|DELETE|TRUNCATE|UPDATE|ALTER)\b/i);
  await pg.exec(sql);
  await pg.exec(sql);

  assert.equal(await etapas.recordScreenStep(run, { etapa: "checkout_aberto", tela: "375_429", visita: "maria@example.com" }), true);
  assert.equal(await etapas.recordScreenStep(run, { etapa: "checkout_aberto", tela: "375_429" }), true); // outra visita
  assert.equal(await etapas.recordScreenStep(run, { etapa: "pago", pedidoId: ORDER }), false);
  assert.equal(await etapas.recordScreenStep(run, { etapa: "inventada" }), false);
  assert.equal(await etapas.recordScreenStep(run, { etapa: "pix_gerado", pedidoId: "x' OR 1=1" }), false);
  for (const pedidoId of [B2B, OLD, LOST]) assert.equal(await etapas.recordScreenStep(run, { etapa: "pedido_criado", pedidoId }), false);

  await pg.exec(`UPDATE orders SET status='paid' WHERE id='${ORDER}'`);
  assert.equal(await etapas.recordPaidStep(run, ORDER), false); // não acompanhado desde a criação
  await pg.exec(`UPDATE orders SET status='pending' WHERE id='${ORDER}'`);
  assert.equal(await etapas.recordScreenStep(run, { etapa: "pedido_criado", pedidoId: ORDER, tela: "lixo", visita: VISIT }), true);
  assert.equal(await etapas.recordScreenStep(run, { etapa: "pedido_criado", pedidoId: ORDER }), false); // uma vez
  assert.equal(await etapas.recordPaidStep(run, ORDER), false); // ainda não pago
  await pg.exec(`UPDATE orders SET status='paid' WHERE id='${ORDER}'`);
  assert.equal(await etapas.recordPaidStep(run, ORDER), true);
  assert.equal(await etapas.recordPaidStep(run, ORDER), false);

  await etapas.recordScreenStep(run, { etapa: "erro_tecnico", codigo: "Maria 529.982.247-25", nome: "Maria" });
  const rows = await run("SELECT * FROM checkout_etapas");
  assert.deepEqual(Object.keys(rows[0]).sort(), ["codigo", "criado_em", "etapa", "id", "loja", "pedido_id", "tela", "visita"]);
  assert.doesNotMatch(JSON.stringify(rows), /Maria|529/i);
  // só número aleatório entra; o "pago" do servidor herda a visita do pedido
  assert.equal(rows[0].visita, null);
  assert.deepEqual(rows.filter((row) => row.visita).map((row) => [row.etapa, row.visita]), [["pedido_criado", VISIT], ["pago", VISIT]]);
});

test("rota: sempre 204, desligada por padrão", async () => {
  const { POST } = await import("../src/app/api/checkout/etapa/route.ts");
  delete process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON;
  assert.equal(etapas.checkoutEtapasOn(), false);
  for (const body of ['{"etapa":"pago"}', "lixo", ""]) assert.equal((await POST(new Request("http://localhost/api/checkout/etapa", { method: "POST", body }))).status, 204);

});

test("visita: um número por sessão do navegador, igual em todas as etapas; desligada, nada é criado", async () => {
  const { marcarEtapa } = await import("../src/lib/checkout/marcar-etapa.ts");
  const memory = () => {
    const data = new Map();
    return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, String(value)), size: () => data.size };
  };
  const saved = { window: globalThis.window, fetch: globalThis.fetch };
  const sent = [];
  globalThis.fetch = async (_url, init) => (sent.push(JSON.parse(init.body)), new Response(null, { status: 204 }));

  try {
    globalThis.window = { localStorage: memory(), sessionStorage: memory(), innerWidth: 360 };
    delete process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON;
    marcarEtapa("checkout_aberto");
    assert.equal(sent.length, 0);
    assert.equal(window.sessionStorage.size(), 0);

    process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON = "1";
    marcarEtapa("checkout_aberto");
    marcarEtapa("checkout_aberto");
    marcarEtapa("dados_ok");
    globalThis.window.sessionStorage = memory();
    marcarEtapa("checkout_aberto");
    assert.equal(sent.length, 3);
    assert.match(sent[0].visita, /^[0-9a-f-]{36}$/);
    assert.equal(sent[1].visita, sent[0].visita);
    assert.notEqual(sent[2].visita, sent[0].visita);
    assert.equal(window.localStorage.size(), 0);
  } finally {
    delete process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON;
    globalThis.window = saved.window;
    globalThis.fetch = saved.fetch;
  }
});
