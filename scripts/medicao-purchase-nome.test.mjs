// GA4 "purchase" com nome do produto (25/12): antes ia só item_id e o GA4 mostrava "(not set)" no nome.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { googleAdsConversionEvent, googlePurchaseEvent, metaPurchaseEvent } from "@/lib/measurement";
import { purchaseItemFromRow } from "@/lib/purchase-item";
import { loadPurchasePayload } from "@/lib/purchase-event-server";
import { feedItemId } from "@/lib/feeds/feed-id";
import { getProduct } from "@/lib/catalog/bio-products";

const ORDER_ID = "50b98660-9802-4541-9612-964c885ac3ca";
const HUMANO = "adulto-floral-em-gotas-sono";
const PET = "pet-floral-em-gotas-ansiedade";
const COSM_PET = "cosmeticos-pet-shampoo-adestramento";

/** Banco falso: 1ª consulta = pedido, 2ª = itens (como o loadPurchasePayload faz). */
function fakeRun(itemRows) {
  const calls = [];
  const run = async (sql, params) => {
    calls.push({ sql, params });
    if (/FROM orders o/.test(sql) && !/order_items/.test(sql)) return [{ id: ORDER_ID, total_cents: 10770, is_b2b: false }];
    if (/order_items/.test(sql)) return itemRows;
    return [];
  };
  return { run, calls };
}

test("item da compra: nome do produto, Humano/Pet pela linha e linha; nunca vazio", () => {
  const humano = purchaseItemFromRow({ slug: HUMANO, qty: 2, unit_price_cents: 3590, name: "Floral Sono", line_slug: "adulto" });
  assert.deepEqual(humano, { id: HUMANO, quantity: 2, priceCents: 3590, name: "Floral Sono", category: "Humano", line: "Adulto" });

  const pet = purchaseItemFromRow({ slug: PET, qty: 1, unit_price_cents: 3290, name: null, line_slug: null });
  assert.equal(pet.category, "Pet");
  assert.equal(pet.name, getProduct(PET)?.name ?? PET, "sem nome no banco: usa o do catálogo");
  assert.ok(pet.name.length > 0);

  assert.equal(purchaseItemFromRow({ slug: COSM_PET, qty: 1, unit_price_cents: 4990, name: "Shampoo", line_slug: "cosmeticos-pet" }).category, "Pet");
  assert.equal(purchaseItemFromRow({ slug: "cosmeticos-shampoo-x", qty: 1, unit_price_cents: 4990, name: "Shampoo", line_slug: "cosmeticos" }).category, "Humano");
  // produto que não está no catálogo (ex.: Flormed Pet novo): Pet pelo código, nome do banco
  const novo = purchaseItemFromRow({ slug: "pet-flormed-ansiedade", qty: 1, unit_price_cents: 2990, name: "Flormed Pet Ansiedade", line_slug: "pet" });
  assert.equal(novo.category, "Pet");
  assert.equal(novo.name, "Flormed Pet Ansiedade");
  // nome desconhecido em todo lugar: vai o código, nunca "(not set)"
  assert.equal(purchaseItemFromRow({ slug: "produto-x", qty: 1, unit_price_cents: 100 }).name, "produto-x");
});

test("purchase do GA4: item_id, item_name, item_category, price, quantity; valor, pedido e Google Ads iguais", async () => {
  const { run, calls } = fakeRun([
    { slug: HUMANO, name: "Floral Sono", line_slug: "adulto", qty: 2, unit_price_cents: 3590 },
    { slug: PET, name: "Floral Pet Ansiedade", line_slug: "pet", qty: 1, unit_price_cents: 3590 },
  ]);
  const order = await loadPurchasePayload(run, ORDER_ID);
  assert.ok(order);
  assert.match(calls.find((call) => /order_items/.test(call.sql)).sql, /p\.name/);
  assert.match(calls.find((call) => /order_items/.test(call.sql)).sql, /line_slug/);

  const event = googlePurchaseEvent(order);
  assert.equal(event.name, "purchase");
  assert.equal(event.params.transaction_id, ORDER_ID, "código do pedido não muda");
  assert.equal(event.params.value, 107.7, "valor não muda (total do pedido)");
  assert.equal(event.params.currency, "BRL");
  assert.deepEqual(event.params.items, [
    { item_id: feedItemId(HUMANO), item_name: "Floral Sono", item_category: "Humano", item_category2: "Adulto", quantity: 2, price: 35.9 },
    { item_id: feedItemId(PET), item_name: "Floral Pet Ansiedade", item_category: "Pet", item_category2: "Pet", quantity: 1, price: 35.9 },
  ]);
  for (const item of event.params.items) for (const key of ["item_id", "item_name", "item_category", "price", "quantity"]) assert.ok(item[key] !== undefined && item[key] !== "", key);

  // Google Ads: mesma conversão de antes (só send_to, valor, moeda, pedido)
  assert.deepEqual(googleAdsConversionEvent(order, "AW-1/abc").params, { send_to: "AW-1/abc", value: 107.7, currency: "BRL", transaction_id: ORDER_ID });

  // Meta: segue sem nome nem categoria
  const meta = JSON.stringify(metaPurchaseEvent(order));
  assert.ok(!/Floral|Humano|item_name|item_category|content_name|content_category/.test(meta), meta);

  // sem dado pessoal
  assert.ok(!/@|cpf|cnpj|email|phone|telefone|endere|cep/i.test(JSON.stringify(event)));
});

test("fiação: a compra sai uma vez só por pedido (marca de enviado) e a consulta não lê dado da pessoa", () => {
  const comp = readFileSync(new URL("../src/components/measurement/PurchaseMeasurement.tsx", import.meta.url), "utf8");
  assert.equal((comp.match(/googlePurchaseEvent\(/g) ?? []).length, 1);
  assert.match(comp, /wasSent\(purchaseSentKey\("google", orderId\)\)/);
  assert.match(comp, /markSent\(purchaseSentKey\("google", orderId\)\)/);
  const server = readFileSync(new URL("../src/lib/purchase-event-server.ts", import.meta.url), "utf8");
  assert.ok(!/customer|email|cpf|phone|address|shipping_/i.test(server.replace(/\/\*\*[\s\S]*?\*\//, "")), "sem dado pessoal na consulta");
});
