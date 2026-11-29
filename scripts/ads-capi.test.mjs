/*
 * ChatGPT Ads pelo servidor, com o SQL real (PGlite): só pedido pago com o código do anúncio; uma vez; sem dado
 * pessoal; recusa devolve a reserva; sem chave ou sem o SQL 61b nada é enviado.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

const { sendAdsServerPurchase, ADS_CAPI_ENDPOINT } = await import("../src/lib/ads-capi.ts");

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UUID = (n) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;
const [PAGO, SEM_CODIGO, PENDENTE, BOLETO, VENDEDOR] = [1, 2, 3, 4, 5].map(UUID);
const ENV = { OPENAI_CONVERSIONS_API_KEY: "chave-de-teste" };
const NOW = new Date("2026-11-29T15:00:00Z");

async function database({ withColumn = true } = {}) {
  const pg = new PGlite();
  await pg.exec(`
    CREATE TABLE orders (id uuid PRIMARY KEY, status text, payment_method text, total_cents int, origin text, created_at timestamp DEFAULT now(),
      oppref text, ads_event_id uuid, ads_tag_sent_at timestamptz);
    INSERT INTO orders (id, status, payment_method, total_cents, origin, oppref) VALUES
      ('${PAGO}', 'paid', 'pix', 7590, NULL, 'codigo-do-anuncio'),
      ('${SEM_CODIGO}', 'paid', 'pix', 5000, NULL, NULL),
      ('${PENDENTE}', 'pending', 'pix', 5000, NULL, 'x'),
      ('${BOLETO}', 'paid', 'boleto', 5000, NULL, 'x'),
      ('${VENDEDOR}', 'paid', 'pix', 5000, 'vendedor', 'x');
  `);
  if (withColumn) await pg.exec(read("sql/b2b/61b_ads_servidor.sql"));

  return { pg, run: async (text, params = []) => (await pg.query(text, params)).rows };
}

const fake = (status = 200) => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });

    return { ok: status < 300, status };
  };

  return { calls, fetchImpl };
};

test("pago com código: envia uma vez, com o formato oficial e sem dado pessoal", async () => {
  const { pg, run } = await database();
  const { calls, fetchImpl } = fake();
  const options = { env: ENV, fetchImpl, now: NOW, paidAt: "2026-11-29T14:00:00Z" };

  const results = await Promise.all([sendAdsServerPurchase(run, PAGO, options), sendAdsServerPurchase(run, PAGO, options)]);
  assert.deepEqual(results.sort(), ["not_eligible", "sent"]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${ADS_CAPI_ENDPOINT}?pid=C43h1qwNBKW7o7E9hgXwh9`);
  assert.equal(calls[0].init.headers.Authorization, "Bearer chave-de-teste");

  const [stored] = await run(`SELECT ads_event_id::text AS id, ads_server_sent_at, ads_tag_sent_at FROM orders WHERE id = $1`, [PAGO]);
  assert.deepEqual(calls[0].body, {
    validate_only: false,
    events: [
      {
        id: stored.id,
        type: "order_created",
        timestamp_ms: Date.parse("2026-11-29T14:00:00Z"),
        oppref: "codigo-do-anuncio",
        action_source: "web",
        source_url: "https://www.bioflorais.com.br/checkout",
        data: { type: "contents", amount: 7590, currency: "BRL" },
      },
    ],
  });
  assert.ok(stored.ads_server_sent_at && stored.ads_tag_sent_at === null, "não marca a imagem do navegador");
  assert.ok(!calls[0].init.body.includes(PAGO) && !/user|email|phone|ip_address/.test(calls[0].init.body));
  await pg.close();
});

test("fora: sem código do anúncio, não pago, boleto, lançado pelo vendedor, antigo demais e sem chave", async () => {
  const { pg, run } = await database();
  const { calls, fetchImpl } = fake();
  for (const id of [SEM_CODIGO, PENDENTE, BOLETO, VENDEDOR, "nao-e-id"]) {
    assert.equal(await sendAdsServerPurchase(run, id, { env: ENV, fetchImpl, now: NOW }), "not_eligible", id);
  }
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: ENV, fetchImpl, now: NOW, paidAt: "2026-11-20T00:00:00Z" }), "too_old");
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: {}, fetchImpl, now: NOW }), "no_key");
  assert.equal(calls.length, 0);
  await pg.close();
});

test("recusa ou queda devolve a reserva e a próxima chamada reenvia com o mesmo identificador", async () => {
  const { pg, run } = await database();
  const refused = fake(500);
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: ENV, fetchImpl: refused.fetchImpl, now: NOW }), "failed");
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: ENV, fetchImpl: async () => { throw new Error("rede"); }, now: NOW }), "failed");
  const accepted = fake();
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: ENV, fetchImpl: accepted.fetchImpl, now: NOW }), "sent");
  assert.equal(accepted.calls[0].body.events[0].id, refused.calls[0].body.events[0].id);
  await pg.close();
});

test("antes do SQL 61b nada é enviado nem quebra; 61a lê antes e depois; o finalizador do pagamento chama o aviso", async () => {
  const { pg, run } = await database({ withColumn: false });
  const { calls, fetchImpl } = fake();
  const check = async () => (await run(read("sql/b2b/61a_ads_servidor_conferencia_one_shot.sql")))[0].conferencia_ads_servidor;
  assert.equal((await check()).coluna_servidor, false);
  assert.equal(await sendAdsServerPurchase(run, PAGO, { env: ENV, fetchImpl, now: NOW }), "failed");
  assert.equal(calls.length, 0);

  const sql = read("sql/b2b/61b_ads_servidor.sql");
  await pg.exec(sql);
  await pg.exec(sql);
  const after = await check();
  assert.deepEqual([after.coluna_servidor, after.colunas_do_44b, after.pedidos_pagos_30_dias_com_codigo_do_anuncio], [true, 3, 3]);
  assert.ok(!/^\s*(DROP|DELETE|TRUNCATE|UPDATE)\b/im.test(sql));

  const finalizer = read("src/lib/payments/finalize-mercadopago-paid.ts");
  assert.ok(finalizer.includes("await sendAdsServerPurchase(getAppSqlRunner(), input.orderId, { siteUrl: getSiteUrl(), paidAt });"));
  await pg.close();
});

test("conferência da chave: modo de validação, nada gravado, resposta sem a chave; só para o admin", async () => {
  const { checkAdsCapiKey } = await import("../src/lib/ads-capi.ts");
  for (const [status, result] of [[200, "accepted"], [401, "refused"], [403, "refused"], [400, "error"]]) {
    const { calls, fetchImpl } = fake(status);
    const answer = await checkAdsCapiKey({ env: ENV, fetchImpl, now: NOW });
    assert.deepEqual(answer, { result, status });
    assert.equal(calls[0].body.validate_only, true);
    assert.ok(!JSON.stringify(answer).includes("chave-de-teste"));
  }
  assert.deepEqual(await checkAdsCapiKey({ env: {} }), { result: "no_key", status: null });
  const route = read("src/app/api/admin/ads-capi/teste/route.ts");
  assert.ok(route.indexOf("isAdminRequest(request)") < route.indexOf("checkAdsCapiKey("));
  assert.ok(!route.includes("OPENAI_CONVERSIONS_API_KEY]") && !route.includes("process.env"));
  assert.ok(read("src/lib/ads-capi.ts").includes('console.log("[ads-capi] venda enviada"'));
});
