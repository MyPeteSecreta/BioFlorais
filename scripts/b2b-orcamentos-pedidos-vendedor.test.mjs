/*
 * Itens 34 e 35 (25/12): "Meus orçamentos" e "Meus pedidos" do vendedor, contra Postgres real em memória (PGlite).
 * Um vendedor nunca vê o do outro; orçamento e pedido não se misturam; arquivado e mostruário ficam de fora.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

import { resetArchiveCache } from "../src/lib/b2b/archive.ts";
import { listSellerOrders, listSellerQuotes, sellerOrderStatusLabel } from "../src/lib/b2b/seller-orders.ts";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const A = id(1);
const B = id(2);
const [C1, C2, MOVED] = [id(11), id(12), id(13)];
const OFFER = id(21);

async function seed({ optionalColumns = true } = {}) {
  const pg = new PGlite();
  await pg.exec(`
    CREATE TABLE b2b_clients (id uuid PRIMARY KEY, display_name text NOT NULL, phone text${optionalColumns ? ", archived_at timestamptz" : ""});
    CREATE TABLE b2b_client_relationships (client_id uuid, responsible_id uuid, active boolean, unlinked_at timestamptz);
    CREATE TABLE orders (id uuid PRIMARY KEY, status text, fulfillment_status text DEFAULT 'awaiting_payment', payment_method text, total_cents int,
      b2b_client_id uuid, b2b_responsible_id uuid, b2b_offer_id uuid, origin text, created_at timestamp DEFAULT '2026-12-20 12:00:00'
      ${optionalColumns ? ", archived_at timestamptz, quote_expires_at timestamptz" : ""});
    INSERT INTO b2b_clients (id, display_name, phone) VALUES ('${C1}', 'Loja Um', '11900000001'), ('${C2}', 'Loja Dois', NULL), ('${MOVED}', 'Loja Mudou', NULL);
    INSERT INTO b2b_client_relationships VALUES ('${C1}', '${A}', true, NULL), ('${C2}', '${B}', true, NULL),
      ('${MOVED}', '${A}', false, now()), ('${MOVED}', '${B}', true, NULL);`);
  const run = async (text, params = []) => (await pg.query(text, params)).rows;
  const order = async (n, client, vendor, status, extra = {}) => {
    const row = { id: id(n), b2b_client_id: client, b2b_responsible_id: vendor, status, b2b_offer_id: OFFER, total_cents: n * 100, ...extra };
    const keys = Object.keys(row);
    await run(`INSERT INTO orders (${keys.join(", ")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
  };
  resetArchiveCache();

  return { run, order };
}

test("Meus orçamentos: só os pendentes deste vendedor, de cliente ainda dele, do mais novo ao mais antigo", async () => {
  const { run, order } = await seed();
  await order(101, C1, A, "quote", { quote_expires_at: "2099-01-01T00:00:00Z" });
  await order(102, C1, A, "quote", { quote_expires_at: "2020-01-01T00:00:00Z", created_at: "2026-12-21 12:00:00" });
  await order(103, C1, A, "quote_converted");
  await order(104, C1, A, "quote_replaced");
  await order(105, C1, A, "pending");
  await order(106, C2, B, "quote");
  await order(107, MOVED, A, "quote");
  await order(108, C1, A, "quote", { archived_at: "2026-12-22T00:00:00Z" });

  const quotes = await listSellerQuotes(run, A);
  assert.deepEqual(quotes.map((quote) => quote.orderId), [id(102), id(101)]);
  assert.deepEqual(quotes.map((quote) => quote.expired), [true, false]);
  assert.equal(quotes[1].expiresAt, "2099-01-01T00:00:00Z");
  assert.equal(quotes[1].clientName, "Loja Um");
  assert.equal(quotes[1].clientPhone, "11900000001");
  assert.equal(quotes[1].createdAt, "2026-12-20T12:00:00Z");
  assert.equal(quotes[1].totalCents, 10100);
  assert.deepEqual((await listSellerQuotes(run, B)).map((quote) => quote.orderId), [id(106)]);
});

test("Meus pedidos: os deste vendedor, mesmo de cliente que mudou; sem orçamento, arquivado, mostruário nem B2C", async () => {
  const { run, order } = await seed();
  await order(201, C1, A, "paid", { payment_method: "pix", origin: "vendedor" });
  await order(202, MOVED, A, "pending", { payment_method: "card", created_at: "2026-12-19 12:00:00" });
  await order(203, C1, A, "quote");
  await order(204, C1, A, "quote_converted");
  await order(205, C2, B, "paid");
  await order(206, C1, A, "paid", { archived_at: "2026-12-22T00:00:00Z" });
  await order(207, null, A, "paid", { b2b_offer_id: null, origin: "mostruario" });
  await order(208, null, null, "paid", { b2b_offer_id: null });

  const orders = await listSellerOrders(run, A);
  assert.deepEqual(orders.map((item) => item.orderId), [id(201), id(202)]);
  assert.deepEqual(orders.map((item) => item.launched), [true, false]);
  assert.deepEqual(orders.map((item) => item.paymentLabel), ["Pix", "Cartão"]);
  assert.deepEqual(orders.map((item) => item.statusLabel), ["Pago · aguardando separação", "Aguardando pagamento"]);
  assert.deepEqual((await listSellerOrders(run, B)).map((item) => item.orderId), [id(205)]);
});

test("antes dos SQLs opcionais (validade e arquivado) as listas funcionam; vendedor inválido não vê nada", async () => {
  const { run, order } = await seed({ optionalColumns: false });
  await order(301, C1, A, "quote");
  await order(302, C1, A, "paid");
  const [quote] = await listSellerQuotes(run, A);
  assert.equal(quote.expiresAt, null);
  assert.equal(quote.expired, false);
  assert.equal((await listSellerOrders(run, A)).length, 1);
  assert.deepEqual(await listSellerQuotes(run, "x"), []);
  assert.deepEqual(await listSellerOrders(run, "x"), []);
});

test("falha do banco aparece (não vira lista vazia)", async () => {
  const broken = async (text) => {
    if (text.includes("information_schema")) return [];
    throw new Error("banco fora");
  };
  resetArchiveCache();
  await assert.rejects(listSellerQuotes(broken, A), /banco fora/);
  await assert.rejects(listSellerOrders(broken, A), /banco fora/);
});

test("situação: boleto a prazo mostra a etapa e que o boleto está em aberto", () => {
  const label = (status, fulfillmentStatus, paymentMethod) => sellerOrderStatusLabel({ status, fulfillmentStatus, paymentMethod });
  assert.equal(label("pending", "awaiting_payment", "boleto"), "Aguardando pagamento");
  assert.equal(label("pending", "paid_to_prepare", "boleto"), "Liberado para separação · boleto em aberto");
  assert.equal(label("pending", "shipped", "boleto"), "Enviado · boleto em aberto");
  assert.equal(label("pending", "cancelled", "boleto"), "Cancelado");
  assert.equal(label("paid", "shipped", "boleto"), "Enviado");
  assert.equal(label("paid", "completed", "pix"), "Entregue");
  assert.equal(label("expired", "awaiting_payment", "pix"), "Cancelado");
});

test("telas: exigem a sessão do vendedor, usam o id dela e ficam fora da demonstração; menu e painel levam até elas", () => {
  const read = (rel) => readFileSync(new URL(`../src/app/b2b/painel/${rel}`, import.meta.url), "utf8");
  for (const [page, call] of [
    ["orcamentos/page.tsx", "listSellerQuotes(run, responsible.id)"],
    ["pedidos/page.tsx", "listSellerOrders(run, responsible.id)"],
  ]) {
    const source = read(page);
    assert.ok(source.includes("await requireResponsiblePage()") && source.includes(call) && source.includes("isDemo) redirect"), page);
  }
  for (const file of ["layout.tsx", "page.tsx"]) {
    assert.ok(read(file).includes('href="/b2b/painel/orcamentos"') && read(file).includes('href="/b2b/painel/pedidos"'), file);
  }
});
