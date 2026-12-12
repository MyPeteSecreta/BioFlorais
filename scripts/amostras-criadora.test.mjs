import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

process.env.ADMIN_SESSION_SECRET = "segredo-de-teste";
process.env.DATABASE_URL = "postgresql://u:p@banco.invalid/x"; // nunca usado: o banco dos testes é o PGlite
process.env.ACADEMIA_PARTNER_API_URL = "https://academia.test";
process.env.ACADEMIA_PARTNER_CLIENT_ID = "bio";
process.env.ACADEMIA_PARTNER_CLIENT_SECRET = "s";

const { createSampleSession, readSampleSession } = await import("../src/lib/samples/session.ts");
const { buildSampleCatalog, loadSampleState } = await import("../src/lib/samples/state.ts");
const { computeSampleQuote } = await import("../src/lib/samples/quote.ts");
const { showcasePriceCents, buildShowcaseCatalog } = await import("../src/lib/b2b/showcase.ts");
const { useSamplePass, runSampleOutboxEvent } = await import("../src/lib/partners/samples-api.ts");
const { createB2BResponsibleSession } = await import("../src/lib/b2b/responsible-session.ts");

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const CPF = "52998224725";
const sql63b = readFileSync(new URL("../sql/b2b/63b_amostras_criadora.sql", import.meta.url), "utf8");

async function makeDb({ with63b = true } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE customers(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), person_type text, name text, email text, phone text, cpf text);
    CREATE TABLE addresses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_id uuid REFERENCES customers(id), cep text, street text, number text, complement text, district text, city text, state text);
    CREATE TABLE orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_id uuid REFERENCES customers(id), shipping_address_id uuid REFERENCES addresses(id),
      shipping_service_name text, status text, fulfillment_status text, subtotal_cents int, discount_cents int, shipping_cents int, shipping_cost_cents int, total_cents int,
      payment_method text, payment_method_discount_cents int, commercial_adjustments_json text, origin text, partner_coupon_id uuid, created_at timestamp DEFAULT now());
    CREATE TABLE order_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid REFERENCES orders(id), product_id uuid, qty int, unit_price_cents int, paid_qty int, bonus_qty int, physical_qty int, product_name_snapshot text);
    CREATE TABLE products(id uuid PRIMARY KEY, slug text, name text, category text, line_slug text, price_cents int, active boolean, weight_grams int, length_cm int, width_cm int, height_cm int);
    INSERT INTO products VALUES ('${P1}','teste-a','Teste A','Florais','virtudes-divinas',4990,true,100,10,10,10),('${P2}','teste-b','Teste B','Sprays','virtudes-divinas',3000,true,100,10,10,10);
    CREATE TABLE b2b_settings(key text, value text);
    CREATE TABLE b2b_showcase_line_caps(line_slug text, cap_qty int);
    CREATE TABLE b2b_showcase_groups(id int, name text, line_slugs text[], categories text[], name_includes text[], name_excludes text[], limit_qty int, per_line boolean, lowest_volume_only boolean, active boolean, sort_order int);
    INSERT INTO b2b_showcase_groups VALUES (1,'Florais','{}','{Florais}','{}','{}',2,false,false,true,1),(2,'Tudo da linha','{virtudes-divinas}','{}','{}','{}',5,false,false,true,2);`);
  if (with63b) await db.exec(sql63b);
  const run = async (text, params = []) => (await db.query(text, params)).rows;
  return { db, run };
}
const open = (db, id) => db.exec(`UPDATE b2b_showcase_groups SET creator_enabled = true WHERE id = ${id}`);
const who = { partnerId: "parceira-1", salesRuleOk: true, cpf: CPF };
const freight = { verifyCep: async (_cep, uf) => ({ verified: true, matches: true, resolvedUf: uf }), calculate: async () => [{ serviceName: "PAC", priceCents: 2387, etaDays: 6 }, { serviceName: "SEDEX", priceCents: 4111, etaDays: 2 }] };

test("cookie: vale 24 h, recusa alterado, vencido e cookie de vendedor", () => {
  const session = { passId: "a", partnerId: "p", salesRuleOk: true };
  const cookie = createSampleSession(session);
  assert.deepEqual(readSampleSession(cookie), session);
  assert.equal(readSampleSession(`x${cookie}`), null);
  assert.equal(readSampleSession(undefined), null);
  assert.equal(readSampleSession(cookie, Date.now() + 24 * 60 * 60 * 1000 + 1), null);
  assert.equal(readSampleSession(createB2BResponsibleSession(P1)), null);
});

test("sem o SQL 63b ou sem grupo aberto: fechado", async () => {
  assert.equal(await loadSampleState((await makeDb({ with63b: false })).run, who), null);
  assert.equal(await loadSampleState((await makeDb()).run, who), null);
});

test("preço igual ao do vendedor, limite vazio = o dele, grupo fechado não cai em outro", async () => {
  const { db, run } = await makeDb();
  await open(db, 2); // "Tudo da linha" aceitaria o P1, mas ele pertence ao grupo 1 (fechado)
  let state = await loadSampleState(run, who);
  assert.deepEqual([...state.catalog.keys()], [P2]);
  assert.equal(state.catalog.get(P2).priceCents, showcasePriceCents(3000, 15));
  assert.equal([...state.quotas.values()][0].limit, 5);
  await db.exec("UPDATE b2b_showcase_groups SET creator_limit_qty = 1, creator_requires_sale = true WHERE id = 2");
  state = await loadSampleState(run, who);
  assert.equal([...state.quotas.values()][0].limit, 1);
  assert.equal(buildShowcaseCatalog(state.config.groups, [], 15).size, 0);
  assert.equal(await loadSampleState(run, { ...who, salesRuleOk: false }), null);
  assert.equal(buildSampleCatalog(state.config, [], true).size, 0);
});

test("cotação: frete real do Melhor Envio, todas as opções, e limite respeitado", async () => {
  const { db, run } = await makeDb();
  await open(db, 1);
  const state = await loadSampleState(run, who);
  const ok = await computeSampleQuote(run, state, { items: [{ productId: P1, qty: 2, priceCents: 1 }], cep: "01001-000", state: "SP" }, freight);
  assert.equal(ok.quote.subtotalCents, 2 * showcasePriceCents(4990, 15));
  assert.deepEqual(ok.quote.options.map((option) => option.priceCents), [2387, 4111]);
  assert.equal((await computeSampleQuote(run, state, { items: [{ productId: P1, qty: 3 }], cep: "01001000", state: "SP" }, freight)).status, 409);
  assert.equal((await computeSampleQuote(run, state, { items: [{ productId: P2, qty: 1 }], cep: "01001000", state: "SP" }, freight)).status, 400);
});

test("falha ao ler o uso bloqueia (nunca vira 'nada usado')", async () => {
  const { db, run } = await makeDb();
  await open(db, 1);
  await assert.rejects(loadSampleState(async (text, params) => {
    if (text.includes("JOIN order_items")) throw new Error("banco fora");
    return run(text, params);
  }, who));
});

test("Academia: recusa volta com motivo; 404 repete, 409 para", async (t) => {
  const reply = (status, body) => t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(body), { status }));
  reply(200, { ok: false, reason: "passe_usado" });
  assert.deepEqual(await useSamplePass("X"), { ok: false, reason: "passe_usado" });
  reply(500, {});
  await assert.rejects(useSamplePass("X"));
  reply(409, {});
  assert.equal(await runSampleOutboxEvent({ action: "cancelado", externalOrderId: "o" }), "conflito_409");
  reply(404, { retryable: true });
  await assert.rejects(runSampleOutboxEvent({ action: "cancelado", externalOrderId: "o" }));
});

const { createSampleOrder } = await import("../src/lib/samples/create-order.ts");
const { enqueueSamplePaid, enqueueSampleCancelled, verifySampleOrderAccess } = await import("../src/lib/samples/order-events.ts");
const { SAMPLE_ORIGIN } = await import("../src/lib/samples/state.ts");
const txOf = (db) => (queries) => db.transaction(async (t) => {
  const out = [];
  for (const [text, params] of queries) out.push((await t.query(text, params)).rows);
  return out;
});
const orderInput = (seenOrders, extra = {}) => ({
  passId: "passe-1", partnerId: "parceira-1", seenOrders, buyer: { name: "Teste", email: "t@exemplo.com", phone: "11999999999", cpf: CPF },
  address: { cep: "01001000", street: "Rua", number: "1", complement: null, district: "Centro", city: "São Paulo", state: "SP" },
  lines: [{ productId: P1, qty: 2, unitPriceCents: 790, name: "Teste A" }], subtotalCents: 1580, shipping: { serviceName: "PAC", priceCents: 2387 },
  paymentMethod: "pix", installments: 1, ...extra,
});
async function dbWithOutbox() {
  const { db, run } = await makeDb();
  await db.exec(`CREATE TABLE partner_event_outbox(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id text UNIQUE, event_type text, brand text, external_order_id text, partner_coupon_id text, payload jsonb, status text)`);
  await open(db, 1);
  return { db, run };
}

test("pedido: grava tudo junto, sem desconto; dois ao mesmo tempo, só um entra; cota por criadora e por CPF", async () => {
  const { db, run } = await dbWithOutbox();
  const state = await loadSampleState(run, who);
  const ids = await Promise.all([createSampleOrder(txOf(db), orderInput(state.seenOrders)), createSampleOrder(txOf(db), orderInput(state.seenOrders))]);
  assert.equal(ids.filter(Boolean).length, 1);
  const [order] = await run("SELECT o.*, (SELECT count(*)::int FROM customers) AS clientes, (SELECT count(*)::int FROM order_items) AS itens FROM orders o");
  assert.deepEqual([order.origin, order.discount_cents, order.total_cents, order.partner_coupon_id, order.clientes, order.itens], [SAMPLE_ORIGIN, 0, 3967, null, 1, 1]);
  for (const other of [{ partnerId: "outra", cpf: CPF }, { partnerId: "parceira-1", cpf: "11144477735" }]) {
    const after = await loadSampleState(run, { ...other, salesRuleOk: true });
    assert.equal([...after.quotas.values()][0].remaining, 0);
  }
  // Item inválido no meio desfaz tudo.
  const now = await loadSampleState(run, who);
  await assert.rejects(createSampleOrder(txOf(db), orderInput(now.seenOrders, { lines: [{ productId: "x", qty: 1, unitPriceCents: 1, name: "" }] })));
  assert.equal((await run("SELECT count(*)::int AS n FROM customers"))[0].n, 1);
});

test("avisos: um pago sem frete; cancelado só depois do pago; cancelar libera a cota e devolver não", async () => {
  const { db, run } = await dbWithOutbox();
  const id = await createSampleOrder(txOf(db), orderInput(0));
  assert.equal(await enqueueSampleCancelled(run, id, false), false);
  await enqueueSamplePaid(run, id, "2026-12-11T00:00:00Z");
  await enqueueSamplePaid(run, id, "2026-12-11T00:05:00Z");
  await run("UPDATE orders SET status = 'paid'");
  assert.equal(await enqueueSampleCancelled(run, id, false), true);
  const events = await run("SELECT event_type, payload FROM partner_event_outbox ORDER BY event_type");
  assert.deepEqual(events.map((event) => event.event_type), ["creator_sample_cancelado", "creator_sample_pago"]);
  assert.equal(events[1].payload.paidCents, 1580);
  assert.equal([...(await loadSampleState(run, who)).quotas.values()][0].remaining, 0);
  await enqueueSampleCancelled(run, id, true);
  assert.equal([...(await loadSampleState(run, who)).quotas.values()][0].remaining, 2);
  const [common] = await run("INSERT INTO orders (status, subtotal_cents) VALUES ('paid', 100) RETURNING id");
  assert.equal(await enqueueSamplePaid(run, common.id, "x"), false);
});

test("pagamento: só a dona do pedido, com cookie válido e dentro do prazo", async () => {
  const { db, run } = await dbWithOutbox();
  const id = await createSampleOrder(txOf(db), orderInput(0));
  const cookie = (partnerId) => createSampleSession({ passId: "passe-1", partnerId, salesRuleOk: true });
  assert.equal((await verifySampleOrderAccess(run, id, cookie("parceira-1"))).ok, true);
  assert.equal((await verifySampleOrderAccess(run, id, cookie("outra"))).status, 403);
  assert.equal((await verifySampleOrderAccess(run, id, undefined)).status, 401);
  await run("UPDATE creator_sample_orders SET created_at = now() - interval '2 hours'");
  assert.equal((await verifySampleOrderAccess(run, id, cookie("parceira-1"))).status, 409);
  const [common] = await run("INSERT INTO orders (status, origin) VALUES ('pending', 'mostruario') RETURNING id");
  assert.equal(await verifySampleOrderAccess(run, common.id, undefined), null);
});
