/*
 * Item 40: antes de mover vários pedidos, o servidor confere (SQL real em PGlite) quem pode mudar e quantos e-mails saem;
 * o lote nunca mexe em pedido não pago, e a rota individual e o lote usam a mesma regra.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

const rules = await import("../src/lib/admin/order-stage-rules.ts");
const filters = await import("../src/lib/admin/order-filters.ts");
const { loadBatchStagePlan } = await import("../src/lib/admin/order-batch.ts");

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UUID = (n) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;
const [PAGO, PAGO_AVISADO, PENDENTE, BOLETO, CANCELADO, ENVIADO, NA_ETAPA, SEM_EMAIL, SUMIDO] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(UUID);
const order = (status, fulfillmentStatus, extra = {}) => ({ status, fulfillmentStatus, paymentMethod: "pix", b2bOfferId: null, ...extra });
const boleto = order("pending", "paid_to_prepare", { paymentMethod: "boleto", b2bOfferId: UUID(50) });

test("regra única: a troca individual continua igual (boleto liberado pode; não pago só cancela; enviado não volta)", () => {
  assert.equal(rules.stageChangeError(order("paid", "paid_to_prepare"), "separating"), null);
  assert.equal(rules.stageChangeError(boleto, "separating"), null);
  assert.equal(rules.stageChangeError(order("pending", "awaiting_payment"), "separating"), "Pedido ainda não está pago.");
  assert.equal(rules.stageChangeError(order("pending", "awaiting_payment"), "cancelled"), null);
  assert.match(rules.stageChangeError(order("paid", "shipped"), "separating"), /não pode voltar/);
});

test("lote: pago ou boleto a prazo liberado (Luis, 28/11); nunca outro não pago, cancelado, enviado ou já na etapa", () => {
  const skip = (o, target = "separating") => rules.batchSkipReason(o, target);
  assert.equal(skip(order("paid", "paid_to_prepare")), null);
  assert.equal(skip(order("approved", "ready_to_ship")), null);
  assert.equal(skip(order("pending", "awaiting_payment")), "não pago");
  assert.equal(skip(order("quote", null)), "não pago");
  assert.equal(skip(boleto), null, "boleto liberado e não pago entra");
  assert.equal(skip({ ...boleto, fulfillmentStatus: "awaiting_payment" }), "não pago", "boleto ainda não liberado");
  assert.equal(skip({ ...boleto, b2bOfferId: null }), "não pago", "boleto fora do B2B");
  assert.equal(skip({ ...boleto, paymentMethod: "pix" }), "não pago");
  assert.equal(skip({ ...boleto, fulfillmentStatus: "cancelled" }), "cancelado");
  assert.equal(skip(order("paid", "cancelled")), "cancelado");
  assert.equal(skip(order("cancelled", "paid_to_prepare")), "cancelado");
  assert.equal(skip(order("paid", "shipped")), "já enviado ou concluído");
  assert.equal(skip(order("paid", "separating")), "já nesta etapa");
  for (const target of ["cancelled", "shipped", "awaiting_payment"]) {
    assert.equal(skip(order("paid", "paid_to_prepare"), target), "etapa não permitida em lote");
  }
});

async function database() {
  const pg = new PGlite();
  await pg.exec(`
    CREATE TABLE customers (id uuid PRIMARY KEY, email text);
    CREATE TABLE orders (id uuid PRIMARY KEY, status text, fulfillment_status text, b2b_offer_id uuid, payment_method text, customer_id uuid);
    CREATE TABLE order_events (order_id uuid, event text);
    INSERT INTO customers VALUES ('${UUID(100)}', 'cliente@exemplo.com'), ('${UUID(101)}', '');
    INSERT INTO orders VALUES
      ('${PAGO}', 'paid', 'paid_to_prepare', NULL, 'pix', '${UUID(100)}'),
      ('${PAGO_AVISADO}', 'paid', 'paid_to_prepare', NULL, 'pix', '${UUID(100)}'),
      ('${PENDENTE}', 'pending', 'awaiting_payment', NULL, 'pix', '${UUID(100)}'),
      ('${BOLETO}', 'pending', 'paid_to_prepare', '${UUID(50)}', 'boleto', '${UUID(100)}'),
      ('${CANCELADO}', 'paid', 'cancelled', NULL, 'pix', '${UUID(100)}'),
      ('${ENVIADO}', 'paid', 'shipped', NULL, 'pix', '${UUID(100)}'),
      ('${NA_ETAPA}', 'paid', 'separating', NULL, 'pix', '${UUID(100)}'),
      ('${SEM_EMAIL}', 'approved', 'paid_to_prepare', NULL, 'pix', '${UUID(101)}');
    INSERT INTO order_events VALUES ('${PAGO_AVISADO}', 'email_separating'), ('${PAGO}', 'email_paid');
  `);

  return { pg, run: async (text, params = []) => (await pg.query(text, params)).rows };
}

test("conferência com SQL real: quem muda, quem fica e quantos e-mails (já avisado e sem e-mail não contam); só leitura", async () => {
  const { pg, run } = await database();
  const before = await run(`SELECT * FROM orders ORDER BY id`);
  const all = [PAGO, PAGO_AVISADO, PENDENTE, BOLETO, CANCELADO, ENVIADO, NA_ETAPA, SEM_EMAIL, SUMIDO];

  const plan = await loadBatchStagePlan(run, all, "separating", true);
  assert.deepEqual(plan.move, [PAGO, PAGO_AVISADO, BOLETO, SEM_EMAIL]);
  assert.equal(plan.boletos, 1);
  assert.deepEqual(plan.notices, ["pedido em separação"]);
  assert.equal(plan.emails, 2, "o PAGO e o boleto ainda não receberam o aviso de separação");
  assert.deepEqual(plan.skipped.map((item) => item.id), [PENDENTE, CANCELADO, ENVIADO, NA_ETAPA, SUMIDO]);
  assert.equal(plan.skipped.at(-1).reason, "não encontrado");

  assert.equal((await loadBatchStagePlan(run, all, "separating", false)).emails, 0);
  // voltar para "A preparar" dispara "pagamento confirmado" a quem nunca recebeu esse aviso nem um posterior
  assert.equal((await loadBatchStagePlan(run, [NA_ETAPA, PAGO], "paid_to_prepare", true)).emails, 1);
  assert.deepEqual(await run(`SELECT * FROM orders ORDER BY id`), before);
  assert.equal((await run(`SELECT count(*)::int AS n FROM order_events`))[0].n, 2);
  await pg.close();
});

test("confirmação: quantos pedidos, e-mail, Omie e o que fica de fora", () => {
  const stage = { key: "separating", label: "Em separação" };
  const skipped = [{ id: PENDENTE, reason: "não pago" }, { id: SUMIDO, reason: "não pago" }, { id: NA_ETAPA, reason: "já nesta etapa" }];
  const text = filters.batchConfirmText(stage, { move: [PAGO, SEM_EMAIL], emails: 1, mailConfigured: true, boletos: 0, notices: ["pedido em separação"], skipped });
  assert.ok(text.startsWith("Mover 2 pedidos para Em separação?"));
  assert.ok(text.includes('E-mail ao cliente: SIM, 1 cliente vai receber o aviso "pedido em separação".'));
  assert.ok(text.includes("Omie: nada é enviado por esta troca."));
  assert.ok(text.includes("Ficam como estão (3): 2: não pago; 1: já nesta etapa."));
  assert.ok(filters.batchConfirmText(stage, { move: [PAGO], emails: 0, mailConfigured: true, boletos: 0, notices: ["pedido em separação"], skipped: [] }).includes("E-mail ao cliente: nenhum."));
  assert.ok(filters.batchConfirmText(stage, { move: [PAGO], emails: 0, mailConfigured: false, boletos: 0, notices: [], skipped: [] }).includes("não está configurado"));
});

test("confirmação com boleto: avisa que segue para a Omie; avisos diferentes aparecem juntos", () => {
  const plan = { move: [PAGO, BOLETO], emails: 2, notices: ["pagamento confirmado", "pedido recebido"], boletos: 1, mailConfigured: true, skipped: [] };
  const text = filters.batchConfirmText({ key: "paid_to_prepare", label: "A preparar" }, plan);
  assert.ok(text.includes('2 e-mails vão sair, com o aviso "pagamento confirmado" e "pedido recebido".'), text);
  assert.ok(text.includes("Inclui 1 boleto a prazo ainda não pago: segue para a Omie normalmente, é faturado e pago no vencimento."));
  assert.ok(text.includes("Omie: nada é enviado por esta troca."));
});

test("a rota de conferência exige a sessão do admin e não grava; a troca de etapa não chama a Omie", () => {
  const preview = read("src/app/api/admin/orders/batch-preview/route.ts");
  assert.ok(preview.indexOf("isAdminRequest(request)") < preview.indexOf("request.json()"));
  assert.ok(!/\b(INSERT|UPDATE|DELETE)\b/.test(read("src/lib/admin/order-batch.ts")));
  assert.ok(!/omie/i.test(read("src/app/api/admin/orders/[id]/fulfillment/route.ts")));
});
