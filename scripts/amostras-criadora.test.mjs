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
  // ACA-3055: 1 unidade por versão (antes o teste pedia 2 do mesmo produto).
  const ok = await computeSampleQuote(run, state, { items: [{ productId: P1, qty: 1, priceCents: 1 }], cep: "01001-000", state: "SP" }, freight);
  assert.equal(ok.quote.subtotalCents, showcasePriceCents(4990, 15));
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
const { enqueueSamplePaid, enqueueSampleCancelled, loadLateSampleIds, verifySampleOrderAccess } = await import("../src/lib/samples/order-events.ts");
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

test("pago depois do prazo: entra como pago e só o atrasado recebe o aviso", async () => {
  const { db, run } = await dbWithOutbox();
  await db.exec("CREATE TABLE payments(order_id uuid, provider text, status text)");
  const id = await createSampleOrder(txOf(db), orderInput(0));
  await run("UPDATE creator_sample_orders SET created_at = '2026-12-11T15:00:00Z'");
  const paidAt = async (when) => {
    await db.exec("DELETE FROM partner_event_outbox");
    assert.equal(await enqueueSamplePaid(run, id, when), true);
    return (await loadLateSampleIds(run)).has(id);
  };
  assert.equal(await paidAt("2026-12-11T15:59:00.000Z"), false);
  assert.equal(await paidAt("2026-12-11T16:30:00.000Z"), true);
  // Baixa manual (hora fixa 12h): mesmo dia não acusa; dia seguinte acusa.
  await run("INSERT INTO payments VALUES ($1, 'manual', 'paid')", [id]);
  await run("UPDATE creator_sample_orders SET created_at = '2026-12-11T12:00:00Z'");
  assert.equal(await paidAt("2026-12-11T15:00:00.000Z"), false);
  assert.equal(await paidAt("2026-12-12T15:00:00.000Z"), true);
  assert.equal((await loadLateSampleIds(async () => { throw new Error("sem tabela"); })).size, 0);
});

// ---- Rotas (parte 3)
const { enterSamples, quoteSamples, orderSamples, loadPendingSampleOrder } = await import("../src/lib/samples/checkout.ts");
const { isPixelPath } = await import("../src/lib/ads-tag.ts");
const { sanitizeAnalyticsUrl } = await import("../src/lib/analytics-url.ts");

const pass = { ok: true, passId: "passe-1", partnerId: "parceira-1", salesRuleOk: true };
const cookieOf = (partnerId = "parceira-1") => createSampleSession({ passId: "passe-1", partnerId, salesRuleOk: true });
const orderBody = (extra = {}) => ({
  items: [{ productId: P1, qty: 1 }],
  buyer: { name: "Criadora Teste", email: "Teste@Exemplo.com", phone: "(21) 90000-0000", cpf: CPF },
  address: { cep: "20000-000", street: "Rua A", number: "1", district: "Centro", city: "Rio de Janeiro", state: "RJ" },
  shipping: { serviceName: "PAC" }, paymentMethod: "pix", ...extra,
});
const routeTx = (db) => (queries) => db.transaction(async (tx) => {
  const out = [];
  for (const [sql, params] of queries) out.push((await tx.query(sql, params)).rows);
  return out;
});

test("entrar: passe bom vira cookie; recusa e Academia fora do ar não dão acesso", async () => {
  const good = await enterSamples("abc", async () => pass);
  assert.equal(readSampleSession(good.session)?.partnerId, "parceira-1");
  const used = await enterSamples("abc", async () => ({ ok: false, reason: "passe_usado" }));
  assert.deepEqual([used.status, used.session, used.body.reason], [403, undefined, "passe_usado"]);
  const down = await enterSamples("abc", async () => { throw new Error("fora"); });
  assert.deepEqual([down.status, down.session], [503, undefined]);
  assert.equal((await enterSamples("", async () => assert.fail("não pode chamar"))).status, 400);
});

test("pedido: grava com preço do servidor, limite vale no segundo e o pendente volta à tela", async () => {
  const { db, run } = await makeDb();
  await open(db, 1);
  const deps = { check: async () => pass, quote: freight };
  const quoted = await quoteSamples(run, cookieOf(), { ...orderBody(), cep: "20000000", state: "RJ" }, freight);
  const totalCents = quoted.body.quote.options[0].totalCents;
  const send = (extra, d = deps, cookie = cookieOf()) => orderSamples(run, routeTx(db), cookie, orderBody({ totalCents, ...extra }), d);

  assert.equal((await send({})).status, 200);
  const [saved] = await run("SELECT origin, status, subtotal_cents, shipping_cents, total_cents FROM orders");
  assert.deepEqual(saved, { origin: "amostra_criadora", status: "pending", subtotal_cents: totalCents - 2387, shipping_cents: 2387, total_cents: totalCents });
  const pending = await loadPendingSampleOrder(run, "parceira-1");
  assert.equal(pending.totalCents, totalCents);
  assert.equal(pending.payerEmail, "teste@exemplo.com");
  assert.ok(Math.abs(new Date(pending.payUntil).getTime() - Date.now() - 3_600_000) < 60_000);
  assert.equal(await loadPendingSampleOrder(run, "outra"), null);

  assert.ok((await send({ items: [{ productId: P1, qty: 2 }] })).status >= 400, "limite de 2 já tem 1 reservado");
  await run("UPDATE creator_sample_orders SET created_at = now() - interval '61 minutes'");
  assert.equal(await loadPendingSampleOrder(run, "parceira-1"), null);
});

test("pedido recusado: sem cookie, Academia fora, outra parceira, CPF, total diferente, grupo fechado", async () => {
  const { db, run } = await makeDb();
  const good = { check: async () => pass, quote: freight };
  const send = (cookie, extra, deps = good) => orderSamples(run, routeTx(db), cookie, orderBody({ totalCents: 1, ...extra }), deps);
  assert.equal((await send("falso.abc")).status, 401);
  assert.equal((await send(cookieOf())).status, 403, "grupo fechado");
  await open(db, 1);
  assert.equal((await send(cookieOf())).status, 409, "total diferente do visto");
  assert.equal((await send(cookieOf(), {}, { ...good, check: async () => { throw new Error("fora"); } })).status, 503);
  assert.equal((await send(cookieOf(), {}, { ...good, check: async () => ({ ok: false, reason: "nao_aprovada" }) })).status, 403);
  assert.equal((await send(cookieOf("outra"))).status, 403);
  assert.equal((await send(cookieOf(), { buyer: { ...orderBody().buyer, cpf: "11111111111" } })).status, 400);
  assert.equal((await run("SELECT count(*)::int AS n FROM orders"))[0].n, 0);
});

test("passe fora das etiquetas de anúncio e do endereço das visitas", () => {
  assert.equal(isPixelPath("/amostras-criadora"), false);
  assert.equal(isPixelPath("/"), true);
  assert.equal(sanitizeAnalyticsUrl("https://x.com/amostras-criadora?passe=SEGREDO"), "https://x.com/amostras-criadora");
});

test("admin: Salvar criadoras mostra o aviso ao lado do botão (Luis, 16/12: \"nada acontece\")", () => {
  const tab = readFileSync("src/components/admin/b2b/ShowcaseTab.tsx", "utf8");
  const form = tab.slice(tab.indexOf("function CreatorForm"), tab.indexOf("export default function ShowcaseTab"));
  assert.ok(form.includes('data-testid="creator-status"') && form.includes("setStatus(await onSave(group, draft))"));
  assert.ok(form.includes("disabled={busy}") && form.includes("Salvando..."));
  assert.ok(form.includes("Sem resposta do servidor"));
  const save = tab.slice(tab.indexOf("async function saveCreator"), tab.indexOf("async function remove"));
  assert.ok(save.includes("return { ok, text }") && save.includes("status === 401"));
});

const { validateShowcaseCart } = await import("../src/lib/b2b/showcase.ts");
const { ONE_PER_VERSION, VERSION_ALREADY_BOUGHT } = await import("../src/lib/samples/state.ts");

test("ACA-3055: só 1 unidade de cada versão; versões diferentes podem; o mostruário do vendedor não muda", async () => {
  const { db, run } = await makeDb();
  await open(db, 1); // P1 em "Florais" (limite 2)
  await open(db, 2); // P2 em "Tudo da linha" (limite 5)
  const state = await loadSampleState(run, who);
  const quote = (items, s = state) => computeSampleQuote(run, s, { items, cep: "01001000", state: "SP" }, freight);

  const both = await quote([{ productId: P1, qty: 1 }, { productId: P2, qty: 1 }]);
  assert.equal(both.ok, true, `versões diferentes podem: ${both.error}`);
  for (const items of [[{ productId: P1, qty: 2 }], [{ productId: P1, qty: 1 }, { productId: P1, qty: 1 }]]) {
    const refused = await quote(items);
    assert.deepEqual([refused.status, refused.error], [409, ONE_PER_VERSION]);
  }
  // A conta compartilhada com o vendedor continua aceitando 2 da mesma versão dentro do limite do grupo.
  assert.equal(validateShowcaseCart([{ productId: P1, qty: 2 }], state.catalog, state.quotas, state.lineQuotas).ok, true);
  assert.equal(readFileSync("src/lib/b2b/showcase.ts", "utf8").includes("qty > 99"), true, "limite 1 a 99 do vendedor intocado");
});

test("ACA-3055: a mesma versão não entra de novo no prazo (criadora ou CPF), na cotação e no pedido; cancelada libera", async () => {
  const { db, run } = await makeDb();
  await open(db, 1);
  await open(db, 2);
  const deps = { check: async () => pass, quote: freight };
  const quoteOf = (items, cookie = cookieOf(), cpf = CPF) => quoteSamples(run, cookie, { items, cpf, cep: "20000000", state: "RJ" }, freight);
  const first = await quoteOf([{ productId: P1, qty: 1 }]);
  const totalCents = first.body.quote.options[0].totalCents;
  assert.equal((await orderSamples(run, routeTx(db), cookieOf(), orderBody({ totalCents }), deps)).status, 200);

  const again = await quoteOf([{ productId: P1, qty: 1 }]);
  assert.deepEqual([again.status, again.body.error], [409, VERSION_ALREADY_BOUGHT]);
  assert.equal((await quoteOf([{ productId: P2, qty: 1 }])).status, 200, "outra versão pode");
  assert.equal((await quoteOf([{ productId: P1, qty: 1 }], cookieOf("outra"))).status, 409, "mesmo CPF com outra criadora");
  assert.equal((await quoteOf([{ productId: P1, qty: 1 }], cookieOf("outra"), "11144477735")).status, 200, "outra criadora e outro CPF");
  const order = await orderSamples(run, routeTx(db), cookieOf(), orderBody({ totalCents }), deps);
  assert.deepEqual([order.status, order.body.error], [409, VERSION_ALREADY_BOUGHT], "o pedido também recusa");

  // Pago segura; devolvido segura; cancelado libera; pendente vencido libera.
  await run("UPDATE orders SET status = 'paid'");
  assert.equal((await quoteOf([{ productId: P1, qty: 1 }])).status, 409);
  await run("UPDATE orders SET status = 'pending'");
  await run("UPDATE creator_sample_orders SET created_at = now() - interval '61 minutes'");
  assert.equal((await quoteOf([{ productId: P1, qty: 1 }])).status, 200, "pendente fora do prazo de pagar libera");
  await run("UPDATE creator_sample_orders SET created_at = now(), cancelled_at = now()");
  assert.equal((await quoteOf([{ productId: P1, qty: 1 }])).status, 200, "cancelada libera");
  assert.equal((await run("SELECT count(*)::int AS n FROM orders"))[0].n, 1);
});

test("ACA-3055: tela para o + no 1, marca a versão já comprada e avisa a regra", () => {
  const store = readFileSync("src/components/samples/SampleStore.tsx", "utf8");
  assert.ok(store.includes("disabled={chosen >= 1 || already || left(section, product) < 1}"));
  assert.ok(store.includes('data-testid="sample-bought"') && store.includes("Só 1 unidade de cada versão."));
  assert.ok(readFileSync("src/app/amostras-criadora/page.tsx", "utf8").includes("bought: [...state.bought]"));
});

test("ACA-3054: texto do reembolso por produto (frase do Luis) no lugar de 'primeira venda devolve tudo'", () => {
  const store = readFileSync("src/components/samples/SampleStore.tsx", "utf8");
  assert.ok(store.includes("À medida que seus clientes compram os produtos divulgados com o seu cupom, você recebe de volta o valor pago pela amostra de cada produto vendido, junto com a sua premiação."));
  assert.equal(/primeira venda/i.test(store), false);
  assert.ok(store.includes("<strong>não volta</strong>"), "o frete continua não voltando");
});
