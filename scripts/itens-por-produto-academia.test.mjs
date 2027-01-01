/*
 * Contrato ACA-3054 (30/12): a Bio manda à Academia os produtos de cada venda com cupom ("paid"), da amostra paga
 * (productKey + unitPaidCents) e das devoluções parciais. DESLIGADO sem ACADEMIA_ITENS_POR_PRODUTO=1 (contrato 9.6): aí tudo
 * sai igual a antes. Banco em memória (PGlite); nada vai à Academia de verdade.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

process.env.ADMIN_SESSION_SECRET = "segredo-de-teste";
process.env.DATABASE_URL = "postgresql://u:p@banco.invalid/x"; // nunca usado: o banco dos testes é o PGlite

const { paidProductLines, parseReturnedLines, samplePaidLines, ORDER_ITEM_ROWS_SQL, itemsByProductOn } = await import("../src/lib/partners/order-items.ts");
const { enqueueSamplePaid, enqueueSampleCancelled, enqueueSamplePartialReturn } = await import("../src/lib/samples/order-events.ts");

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const P3 = "33333333-3333-4333-8333-333333333333";
const ORDER = "44444444-4444-4444-8444-444444444444";

async function withKey(on, fn) {
  const before = process.env.ACADEMIA_ITENS_POR_PRODUTO;
  if (on) process.env.ACADEMIA_ITENS_POR_PRODUTO = "1";
  else delete process.env.ACADEMIA_ITENS_POR_PRODUTO;
  try {
    return await fn();
  } finally {
    if (before === undefined) delete process.env.ACADEMIA_ITENS_POR_PRODUTO;
    else process.env.ACADEMIA_ITENS_POR_PRODUTO = before;
  }
}

/** Pedido de amostra pago: 2 florais de versões diferentes (1 unidade cada), um sem SKU no cadastro. */
async function makeDb({ skuColumn = true } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE products(id uuid PRIMARY KEY, slug text, name text${skuColumn ? ", sku text" : ""});
    INSERT INTO products (id, slug, name${skuColumn ? ", sku" : ""}) VALUES
      ('${P1}', 'floral-a', 'Floral A'${skuColumn ? ", ' BIO-A31 '" : ""}),
      ('${P2}', 'floral-b', 'Floral B'${skuColumn ? ", 'BIO-B31'" : ""}),
      ('${P3}', 'floral-c', 'Floral C'${skuColumn ? ", ''" : ""});
    CREATE TABLE orders(id uuid PRIMARY KEY, status text, subtotal_cents int, origin text);
    CREATE TABLE order_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid, product_id uuid, qty int, unit_price_cents int, paid_qty int, product_name_snapshot text);
    CREATE TABLE partner_event_outbox(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id text UNIQUE, event_type text, brand text, external_order_id text, partner_coupon_id text, payload jsonb, status text);
    INSERT INTO orders VALUES ('${ORDER}', 'paid', 4741, 'amostra_criadora');
    INSERT INTO order_items (order_id, product_id, qty, unit_price_cents, paid_qty, product_name_snapshot) VALUES
      ('${ORDER}', '${P2}', 1, 1990, 1, 'Floral B 31 ml'),
      ('${ORDER}', '${P1}', 1, 1795, 1, 'Floral A 31 ml'),
      ('${ORDER}', '${P3}', 1, 956, 1, NULL);`);
  // Mesma tabela do SQL 63b (só ela: o resto do 63b exige o banco inteiro da Bio).
  await db.exec(`CREATE TABLE creator_sample_orders (order_id uuid PRIMARY KEY REFERENCES orders(id), pass_id text NOT NULL, partner_id text NOT NULL,
    cpf text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), cancelled_at timestamptz)`);
  await db.exec(`INSERT INTO creator_sample_orders (order_id, pass_id, partner_id, cpf) VALUES ('${ORDER}', 'passe-1', 'parceira-1', '52998224725')`);
  const run = async (text, params = []) => (await db.query(text, params)).rows;
  return { db, run };
}
const events = (run) => run("SELECT event_id, event_type, payload FROM partner_event_outbox ORDER BY event_id");

test("chave: só '1' liga; vazio ou outro valor = desligada", async () => {
  await withKey(false, async () => assert.equal(itemsByProductOn(), false));
  await withKey(true, async () => assert.equal(itemsByProductOn(), true));
  process.env.ACADEMIA_ITENS_POR_PRODUTO = "sim";
  assert.equal(itemsByProductOn(), false);
  delete process.env.ACADEMIA_ITENS_POR_PRODUTO;
});

test("produtos pagos: um por SKU (sem espaço nas pontas), quantidade paga (brinde fora), ordem fixa; sem SKU vai sem productKey", () => {
  const rows = [
    { sku: "B", name: "b", qty: 1 }, { sku: "A", name: "a", qty: 1 }, { sku: "a ", name: "a", qty: 2 },
    { sku: null, name: "z", qty: 1 }, { sku: "", name: "y", qty: 1 }, { sku: "C", name: "c", qty: 3, paidQty: 0 }, { sku: "D", name: "d", qty: 2, paidQty: 1 },
  ];
  assert.deepEqual(paidProductLines(rows), [
    { productKey: "A", name: "a", quantity: 3 }, { productKey: "B", name: "b", quantity: 1 }, { productKey: "D", name: "d", quantity: 1 },
    { name: "y", quantity: 1 }, { name: "z", quantity: 1 },
  ]);
  assert.deepEqual(paidProductLines([...rows].reverse()), paidProductLines(rows), "mesmo corpo em qualquer ordem de leitura");
});

test("amostra paga: unidade sem frete, brinde fora, soma igual ao pago; o centavo vai para uma linha de 1 unidade", () => {
  const rows = [{ sku: "BIO-B31", name: "B", qty: 1, unitCents: 1995 }, { sku: "BIO-A31", name: "A", qty: 1, unitCents: 1990 }, { sku: "X", name: "Brinde", qty: 1, unitCents: 0 }];
  assert.deepEqual(samplePaidLines(rows, 3985), [
    { productKey: "BIO-A31", name: "A", quantity: 1, unitPaidCents: 1990 },
    { productKey: "BIO-B31", name: "B", quantity: 1, unitPaidCents: 1995 },
  ]);
  assert.equal(samplePaidLines(rows, 3986).reduce((sum, line) => sum + line.quantity * line.unitPaidCents, 0), 3986);
});

test("devolução parcial: produto precisa estar no pedido e não passar do pago", () => {
  const sold = paidProductLines([{ sku: "A", name: "a", qty: 2 }, { sku: "B", name: "b", qty: 1 }]);
  assert.deepEqual(parseReturnedLines(undefined, sold), { ok: true, items: [] });
  assert.deepEqual(parseReturnedLines([{ productKey: "b", quantity: 1 }, { productKey: "A", quantity: 1 }], sold), { ok: true, items: [{ productKey: "A", quantity: 1 }, { productKey: "B", quantity: 1 }] });
  for (const bad of [[{ productKey: "A", quantity: 3 }], [{ productKey: "Z", quantity: 1 }], [{ productKey: "A", quantity: 0 }], "A"]) assert.equal(parseReturnedLines(bad, sold).ok, false);
});

test("itens do pedido com o SKU do cadastro; sem a coluna sku a leitura não quebra (linhas sem productKey)", async () => {
  const { run } = await makeDb();
  assert.deepEqual(paidProductLines(await run(ORDER_ITEM_ROWS_SQL, [ORDER])), [
    { productKey: "BIO-A31", name: "Floral A 31 ml", quantity: 1 },
    { productKey: "BIO-B31", name: "Floral B 31 ml", quantity: 1 },
    { name: "Floral C", quantity: 1 },
  ]);
  const old = await makeDb({ skuColumn: false });
  assert.ok(paidProductLines(await old.run(ORDER_ITEM_ROWS_SQL, [ORDER])).every((line) => !("productKey" in line)));
});

test("chave DESLIGADA: 'pago' da amostra igual a 11/12 (nome e quantidade); devolução parcial não gera aviso", async () => {
  await withKey(false, async () => {
    const { run } = await makeDb();
    assert.equal(await enqueueSamplePaid(run, ORDER, "2026-12-31T10:00:00Z"), true);
    assert.equal(await enqueueSamplePartialReturn(run, ORDER, "dev-1", [{ productKey: "BIO-A31", quantity: 1 }]), false);
    const [paid] = await events(run);
    assert.deepEqual(paid.payload.items, [{ name: "Floral A 31 ml", quantity: 1 }, { name: "Floral B 31 ml", quantity: 1 }, { name: "Produto", quantity: 1 }]);
    assert.deepEqual(Object.keys(paid.payload).sort(), ["action", "externalOrderId", "items", "paidAt", "paidCents", "passId"]);
    assert.equal((await events(run)).length, 1);
  });
});

test("chave LIGADA: 'pago' da amostra com productKey e unitPaidCents, soma = paidCents; parcial com occurrenceId, uma vez", async () => {
  await withKey(true, async () => {
    const { run } = await makeDb();
    assert.equal(await enqueueSamplePartialReturn(run, ORDER, "dev-1", [{ productKey: "BIO-A31", quantity: 1 }]), false, "antes do pago, nada");
    await enqueueSamplePaid(run, ORDER, "2026-12-31T10:00:00Z");
    const [paid] = await events(run);
    assert.deepEqual(paid.payload.items, [
      { productKey: "BIO-A31", name: "Floral A 31 ml", quantity: 1, unitPaidCents: 1795 },
      { productKey: "BIO-B31", name: "Floral B 31 ml", quantity: 1, unitPaidCents: 1990 },
      { name: "Floral C", quantity: 1, unitPaidCents: 956 },
    ]);
    assert.equal(paid.payload.items.reduce((sum, line) => sum + line.quantity * line.unitPaidCents, 0), paid.payload.paidCents);

    for (let i = 0; i < 2; i++) assert.equal(await enqueueSamplePartialReturn(run, ORDER, "dev-1", [{ productKey: "BIO-A31", quantity: 1 }]), true);
    await enqueueSamplePartialReturn(run, ORDER, "dev-2", [{ productKey: "BIO-B31", quantity: 1 }]);
    const partial = (await events(run)).filter((event) => event.payload.action === "cancelado");
    assert.equal(partial.length, 2, "uma por devolução; o reenvio não dobra");
    assert.deepEqual(partial[0].payload, { action: "cancelado", externalOrderId: ORDER, occurrenceId: "dev-1", items: [{ productKey: "BIO-A31", quantity: 1 }] });
    // Cancelamento total continua sem items e com o eventId de sempre.
    assert.equal(await enqueueSampleCancelled(run, ORDER, false), true);
    const total = (await events(run)).find((event) => event.event_id.endsWith(":creator_sample_cancelado"));
    assert.deepEqual(total.payload, { action: "cancelado", externalOrderId: ORDER });
  });
});

test("venda 'paid' e 'refunded': items só com a chave, montados antes de gravar na fila (o reenvio manda o mesmo corpo)", () => {
  const source = readFileSync("src/lib/partners/confirm-paid.ts", "utf8").replace(/\r\n/g, "\n");
  const paid = source.slice(source.indexOf("export async function confirmPartnerPaid("));
  assert.ok(paid.includes("const items = itemsByProductOn() ? paidProductLines(await getAppSqlRunner()(ORDER_ITEM_ROWS_SQL, [orderId])) : null;"));
  assert.ok(paid.indexOf("...(items ? { items } : {}),") < paid.indexOf(".insert(partnerEventOutbox)"));
  const refunded = source.slice(source.indexOf("export async function enqueuePartnerRefunded("), source.indexOf("export async function confirmPartnerPaid("));
  assert.ok(refunded.includes("const returned = refund.partial && itemsByProductOn() && refund.items?.length ? refund.items : null;"));
  assert.ok(refunded.includes("...(returned ? { items: returned.map(({ productKey, quantity }) => ({ productKey, quantity })) } : {}),"));
  // Devolução total segue como antes: base do prêmio, sem items.
  assert.ok(refunded.includes("commissionBaseReversalCents: partnerRefundBaseCents(order)"));
});
