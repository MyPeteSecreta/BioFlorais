/*
 * Item 40 (13/11): /admin/pedidos com filtro Todos / Só pagos / Só não pagos, etapa nos pagos, e "Mover para etapa X" em lote pela MESMA
 * rota da tela de cada pedido (PATCH /api/admin/orders/<id>/fulfillment), com confirmação e relatório de falhas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lib = await import("../src/lib/admin/order-filters.ts");
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const rows = [
  { id: "pago-preparar", status: "paid", fulfillmentStatus: "paid_to_prepare" },
  { id: "pago-separando", status: "approved", fulfillmentStatus: "separating" },
  { id: "pago-enviado", status: "paid", fulfillmentStatus: "shipped" },
  { id: "boleto-liberado", status: "pending", fulfillmentStatus: "paid_to_prepare", paymentMethod: "boleto", b2bOfferId: "oferta-1" },
  { id: "boleto-parado", status: "pending", fulfillmentStatus: "awaiting_payment", paymentMethod: "boleto", b2bOfferId: "oferta-2" },
  { id: "boleto-quitado", status: "paid", fulfillmentStatus: "shipped", paymentMethod: "boleto", b2bOfferId: "oferta-3" },
  { id: "pendente", status: "pending", fulfillmentStatus: "awaiting_payment" },
  { id: "orcamento", status: "quote", fulfillmentStatus: null },
  { id: "cancelado", status: "cancelled", fulfillmentStatus: "cancelled" },
  { id: "boleto-cancelado", status: "cancelled", fulfillmentStatus: "cancelled", paymentMethod: "boleto", b2bOfferId: "oferta-4" },
];
const ids = (list) => list.map((row) => row.id);

test("item 103: Só pagos = só status pago/aprovado; boleto a prazo em filtro próprio (a receber) e em não pagos; cancelado só em Todos", () => {
  assert.deepEqual(ids(lib.filterOrders(rows, "todos", null)), ids(rows));
  assert.deepEqual(ids(lib.filterOrders(rows, "pagos", null)), ["pago-preparar", "pago-separando", "pago-enviado", "boleto-quitado"]);
  assert.deepEqual(ids(lib.filterOrders(rows, "a-receber", null)), ["boleto-liberado", "boleto-parado"]);
  assert.deepEqual(ids(lib.filterOrders(rows, "nao-pagos", null)), ["boleto-liberado", "boleto-parado", "pendente", "orcamento"]);
  assert.deepEqual(ids(lib.filterOrders(rows, "pagos", "paid_to_prepare")), ["pago-preparar"], "boleto liberado NÃO entra em pagos + A preparar");
  assert.deepEqual(ids(lib.filterOrders(rows, "a-receber", "paid_to_prepare")), ["boleto-liberado"]);
  assert.deepEqual(ids(lib.filterOrders(rows, "pagos", "shipped")), ["pago-enviado", "boleto-quitado"]);
  assert.deepEqual(ids(lib.filterOrders(rows, "nao-pagos", "shipped")), ["boleto-liberado", "boleto-parado", "pendente", "orcamento"], "etapa não vale em não pagos");
  assert.equal(lib.isBoletoReceivable(rows[3]), true);
  assert.equal(lib.isBoletoReceivable(rows[5]), false, "boleto quitado não é a receber");
  assert.equal(lib.isBoletoReceivable(rows[6]), false, "Pix/cartão pendente não é boleto");
  assert.equal(lib.isBoletoReceivable(rows[9]), false, "cancelado não é a receber");
  assert.deepEqual(lib.PAYMENT_FILTERS.map((filter) => filter.label), ["Todos", "Só pagos", "Boleto a prazo (a receber)", "Só não pagos", "Cartão não concluído"]);
});

test("08/12 (#C22E9091): cartão não concluído só no filtro próprio; fora de Todos, pagos e não pagos", () => {
  const withCard = [...rows, { id: "cartao-parado", status: "checkout_pending", fulfillmentStatus: "awaiting_payment", paymentMethod: "card" }];
  assert.deepEqual(ids(lib.filterOrders(withCard, "cartao-pendente", null)), ["cartao-parado"]);
  for (const filter of ["todos", "pagos", "a-receber", "nao-pagos"]) assert.ok(!ids(lib.filterOrders(withCard, filter, null)).includes("cartao-parado"), filter);
  assert.equal(lib.parsePaymentFilter("cartao-pendente"), "cartao-pendente");
  assert.equal(lib.ordersFilterHref({ payment: "cartao-pendente" }), "/admin/pedidos?pagamento=cartao-pendente");
  assert.equal(lib.ordersBackHref("pagamento=cartao-pendente"), "/admin/pedidos?pagamento=cartao-pendente");
  const page = read("src/app/admin/(protected)/pedidos/page.tsx");
  assert.ok(page.includes(`paymentFilter === "cartao-pendente"
          ? eq(orders.status, "checkout_pending")`));
});

test("item 102: Ver pedido leva a lista em ?de=; o Voltar volta para ela e só aceita filtros conhecidos", () => {
  const list = lib.ordersFilterHref({ payment: "pagos", stage: "paid_to_prepare", cliente: "a@b.com" });
  const detail = lib.orderDetailHref("abc-123", list);
  assert.equal(detail, "/admin/pedidos/abc-123?de=cliente%3Da%2540b.com%26pagamento%3Dpagos%26etapa%3Dpaid_to_prepare");
  const de = new URL(detail, "https://x.test").searchParams.get("de");
  assert.equal(lib.ordersBackHref(de), list, "volta exatamente para a mesma lista");
  assert.equal(lib.orderDetailHref("abc-123", "/admin/pedidos"), "/admin/pedidos/abc-123", "sem filtro, link limpo");
  assert.equal(lib.ordersBackHref(undefined), "/admin/pedidos");
  assert.equal(lib.ordersBackHref("pagamento=a-receber&etapa=separating"), "/admin/pedidos?pagamento=a-receber&etapa=separating");
  assert.equal(lib.ordersBackHref("pagamento=nao-pagos&etapa=separating"), "/admin/pedidos?pagamento=nao-pagos");
  assert.equal(lib.ordersBackHref("https://mal.example/x"), "/admin/pedidos", "endereço de fora vira a lista");
  assert.equal(lib.ordersBackHref("pagamento=x&etapa=drop&outra=1"), "/admin/pedidos");

  const page = read("src/app/admin/(protected)/pedidos/page.tsx");
  assert.ok(page.includes("href={orderDetailHref(order.id, listHref)}") && page.includes('data-testid="etiqueta-a-receber"'));
  const detailPage = read("src/app/admin/(protected)/pedidos/[id]/page.tsx");
  assert.ok(detailPage.includes("ordersBackHref((await searchParams).de)") && detailPage.includes("href={backHref}"));
  assert.ok(detailPage.includes('data-testid="etiqueta-a-receber"'));
});

test("parâmetros da URL: valores estranhos voltam ao padrão; o link mantém o cliente e só leva a etapa nos pagos e boletos", () => {
  assert.equal(lib.parsePaymentFilter("pagos"), "pagos");
  assert.equal(lib.parsePaymentFilter("a-receber"), "a-receber");
  assert.equal(lib.parseClienteFilter(["  A@B.com "]), "a@b.com");
  assert.equal(lib.parsePaymentFilter(["nao-pagos"]), "nao-pagos");
  assert.equal(lib.parsePaymentFilter("x"), "todos");
  assert.equal(lib.parseStageFilter("separating"), "separating");
  assert.equal(lib.parseStageFilter("drop table"), null);
  assert.equal(lib.ordersFilterHref({ payment: "todos" }), "/admin/pedidos");
  assert.equal(lib.ordersFilterHref({ payment: "pagos", stage: "separating", cliente: "a@b.com" }), "/admin/pedidos?cliente=a%40b.com&pagamento=pagos&etapa=separating");
  assert.equal(lib.ordersFilterHref({ payment: "nao-pagos", stage: "separating" }), "/admin/pedidos?pagamento=nao-pagos");
});

test("lote: só as etapas que a rota individual muda (sem Enviado, que pede rastreio, e sem Cancelado); relatório com as falhas", () => {
  assert.deepEqual(lib.BATCH_STAGES.map((stage) => stage.key), ["paid_to_prepare", "separating", "ready_to_ship"]);
  assert.equal(lib.batchReport("Em separação", 5, []), "5 de 5 pedidos movidos para Em separação.");
  assert.equal(
    lib.batchReport("Em separação", 3, [{ number: "AB12CD34", error: "Pedido ainda não está pago." }]),
    "2 de 3 pedidos movidos para Em separação. Não foram: #AB12CD34 (Pedido ainda não está pago.)."
  );

  // as etapas do lote são aceitas pela rota individual (mesmas travas: pago/liberado, não volta de enviado)
  const route = read("src/app/api/admin/orders/[id]/fulfillment/route.ts");
  for (const stage of lib.BATCH_STAGES) assert.ok(route.includes(`"${stage.key}"`), stage.key);
  assert.ok(route.includes("scheduleOrderEmail(id)") && route.includes("stageChangeError(order, status)"));
  assert.ok(route.includes("body?.batch === true ? batchSkipReason(order, status) : null"), "lote: travas a mais na mesma rota");
});

test("tela: filtros na /admin/pedidos; lote chama a rota individual um por vez, com confirmação; selecionar todos da página", () => {
  const page = read("src/app/admin/(protected)/pedidos/page.tsx");
  assert.ok(page.includes("filterOrders(allOrderRows, paymentFilter, stageFilter)") && page.includes('data-testid="filtros-pedidos"'));
  const batch = read("src/components/admin/OrderBatchSelection.tsx");
  assert.ok(batch.includes("/api/admin/orders/${encodeURIComponent(id)}/fulfillment") && batch.includes('method: "PATCH"'));
  assert.ok(batch.indexOf("/api/admin/orders/batch-preview") < batch.indexOf("window.confirm(batchConfirmText(stage, plan))"), "confere antes de perguntar");
  assert.ok(batch.indexOf("window.confirm(batchConfirmText(stage, plan))") < batch.indexOf('method: "PATCH"'), "pergunta antes de mudar");
  assert.ok(batch.includes("for (const id of plan.move)") && batch.includes("batch: true"), "um por vez, só os que podem");
  assert.ok(batch.includes("Selecionar todos da página"));
  assert.ok(read("src/app/admin/(protected)/layout.tsx").includes('href="/admin/recuperacao"'), "menu do admin com Recuperação");
});
