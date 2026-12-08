/*
 * Item 105 — preços EXCLUSIVOS por distribuidor: regra pura + SQL 62a/62b e gravação real em Postgres em memória (PGlite).
 * Rodar: npm test
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

import {
  isSpecialPriceRuleInForce,
  parseSpecialPriceInput,
  resolveClientSpecialPrice,
  specialPriceCartFields,
} from "../src/lib/b2b/client-special-prices.ts";
import {
  deactivateClientSpecialPrice,
  listClientSpecialPricesForAdmin,
  loadClientSpecialPriceRules,
  saveClientSpecialPrice,
} from "../src/lib/b2b/client-special-prices-server.ts";
import { resolveB2BUnitPriceCents } from "../src/lib/b2b/pricing.ts";

const G = { florais: "00000000-0000-4000-8000-0000000000f1", cosmeticos: "00000000-0000-4000-8000-0000000000c1", pet: "00000000-0000-4000-8000-0000000000e1" };
const P = { dose: "00000000-0000-4000-8000-0000000000d1", shampoo: "00000000-0000-4000-8000-0000000000a1" };
const CLIENT = "00000000-0000-4000-8000-00000000c11e";
const OTHER = "00000000-0000-4000-8000-00000000c22e";
const NOW = new Date("2026-12-08T12:00:00Z");

const rule = (over) => ({
  id: over.id ?? "r",
  commercialGroupId: null,
  productId: null,
  discountPercent: null,
  fixedPriceCents: null,
  startsAt: null,
  endsAt: null,
  active: true,
  ...over,
});

// ---------------------------------------------------------------------------
// Regra pura
// ---------------------------------------------------------------------------

test("P&S: florais −38% sobre o lojista cheio R$ 19,90 = R$ 12,34 (igual ao pedido corrigido em 07/12)", () => {
  const list = resolveB2BUnitPriceCents(4990, "Floral dose única");
  assert.equal(list, 1990);
  const special = resolveClientSpecialPrice([rule({ id: "flo", commercialGroupId: G.florais, discountPercent: 38 })], {
    id: P.dose,
    commercialGroupIds: [G.florais],
    listUnitPriceCents: list,
  }, NOW);
  assert.deepEqual(special, { ruleId: "flo", unitPriceCents: 1234, discountPercent: 38, scope: "group" });
});

test("P&S: cosméticos −35% sobre o lojista (55% do site, terminando em ,90)", () => {
  const list = resolveB2BUnitPriceCents(5990, "Shampoo"); // 32,90
  const special = resolveClientSpecialPrice([rule({ commercialGroupId: G.cosmeticos, discountPercent: 35 })], {
    id: P.shampoo,
    commercialGroupIds: [G.cosmeticos],
    listUnitPriceCents: list,
  }, NOW);
  assert.equal(special.unitPriceCents, Math.round((3290 * 65) / 100)); // 21,39
});

test("regra do PRODUTO vence a da LINHA, mesmo que a da linha seja mais barata", () => {
  const rules = [
    rule({ id: "linha", commercialGroupId: G.florais, discountPercent: 50 }),
    rule({ id: "prod", productId: P.dose, fixedPriceCents: 1500 }),
  ];
  const special = resolveClientSpecialPrice(rules, { id: P.dose, commercialGroupIds: [G.florais], listUnitPriceCents: 1990 }, NOW);
  assert.deepEqual(special, { ruleId: "prod", unitPriceCents: 1500, discountPercent: null, scope: "product" });
});

test("produto em duas linhas com regra: vale o menor preço", () => {
  const rules = [
    rule({ id: "a", commercialGroupId: G.cosmeticos, discountPercent: 35 }),
    rule({ id: "b", commercialGroupId: G.pet, discountPercent: 38 }),
  ];
  const special = resolveClientSpecialPrice(rules, { id: P.shampoo, commercialGroupIds: [G.cosmeticos, G.pet], listUnitPriceCents: 3290 }, NOW);
  assert.equal(special.ruleId, "b");
});

test("sem regra, regra de outra linha, inativa, futura ou vencida: preço normal (null)", () => {
  const product = { id: P.dose, commercialGroupIds: [G.florais], listUnitPriceCents: 1990 };
  assert.equal(resolveClientSpecialPrice([], product, NOW), null);
  assert.equal(resolveClientSpecialPrice([rule({ commercialGroupId: G.pet, discountPercent: 38 })], product, NOW), null);
  assert.equal(resolveClientSpecialPrice([rule({ commercialGroupId: G.florais, discountPercent: 38, active: false })], product, NOW), null);
  assert.equal(
    resolveClientSpecialPrice([rule({ commercialGroupId: G.florais, discountPercent: 38, startsAt: new Date("2026-12-09T03:00:00Z") })], product, NOW),
    null
  );
  assert.equal(
    resolveClientSpecialPrice([rule({ commercialGroupId: G.florais, discountPercent: 38, endsAt: new Date("2026-12-08T11:59:59Z") })], product, NOW),
    null
  );
  assert.equal(isSpecialPriceRuleInForce(rule({ startsAt: new Date("2026-12-01T00:00:00Z"), endsAt: new Date("2027-06-01T00:00:00Z") }), NOW), true);
});

test("sacola: % mostra o preço de lojista riscado + percentual; preço fixo vira o próprio preço", () => {
  assert.deepEqual(specialPriceCartFields({ ruleId: "x", unitPriceCents: 1234, discountPercent: 38, scope: "group" }, 1990), {
    listUnitPriceCents: 1990,
    unitPriceCents: 1234,
    discountPercent: 38,
  });
  assert.deepEqual(specialPriceCartFields({ ruleId: "x", unitPriceCents: 1500, discountPercent: null, scope: "product" }, 1990), {
    listUnitPriceCents: 1500,
    unitPriceCents: 1500,
    discountPercent: null,
  });
});

test("entrada do admin: aceita 38, 38,5, R$ 12,34 e datas; recusa o que não faz sentido", () => {
  const base = { clientId: CLIENT, target: "group", commercialGroupId: G.florais, kind: "percent", value: "38" };
  const ok = parseSpecialPriceInput(base);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.discountPercent, 38);
  assert.equal(ok.value.productId, null);
  assert.equal(parseSpecialPriceInput({ ...base, value: "38,5" }).value.discountPercent, 38.5);
  assert.equal(parseSpecialPriceInput({ ...base, kind: "fixed", value: "R$ 12,34" }).value.fixedPriceCents, 1234);
  assert.equal(parseSpecialPriceInput({ ...base, kind: "fixed", value: "1.234,50" }).value.fixedPriceCents, 123450);

  const dated = parseSpecialPriceInput({ ...base, startsAt: "2026-12-01", endsAt: "2027-05-31", note: "Proposta 01/12" });
  assert.equal(dated.value.startsAt.toISOString(), "2026-12-01T03:00:00.000Z");
  assert.equal(dated.value.endsAt.toISOString(), "2027-06-01T02:59:59.000Z");
  assert.equal(dated.value.note, "Proposta 01/12");

  for (const bad of [
    { ...base, clientId: "x" },
    { ...base, target: "" },
    { ...base, commercialGroupId: "" },
    { ...base, target: "product", productId: "abc" },
    { ...base, value: "0" },
    { ...base, value: "100" },
    { ...base, value: "-5" },
    { ...base, kind: "fixed", value: "0" },
    { ...base, kind: "fixed", value: "abc" },
    { ...base, kind: "" },
    { ...base, startsAt: "2027-01-02", endsAt: "2027-01-01" },
    { ...base, startsAt: "01/12/2026" },
  ]) {
    assert.equal(parseSpecialPriceInput(bad).ok, false, JSON.stringify(bad));
  }
});

// ---------------------------------------------------------------------------
// SQL 62a/62b + gravação (Postgres real em memória)
// ---------------------------------------------------------------------------

let pg;
const run = async (text, params = []) => (await pg.query(text, params)).rows;
const sqlFile = (name) => readFileSync(new URL(`../sql/b2b/${name}`, import.meta.url), "utf8");

before(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE products (id uuid PRIMARY KEY, slug text, name text NOT NULL, category text, price_cents integer NOT NULL);
    CREATE TABLE b2b_clients (id uuid PRIMARY KEY, display_name text NOT NULL);
    CREATE TABLE b2b_commercial_groups (id uuid PRIMARY KEY, slug text, name text NOT NULL);
    INSERT INTO products VALUES ('${P.dose}', 'dose', 'Dose Única Calma', 'Floral dose única', 4990), ('${P.shampoo}', 'sh', 'Shampoo', 'Shampoo', 5990);
    INSERT INTO b2b_clients VALUES ('${CLIENT}', 'P&S Cosméticos'), ('${OTHER}', 'Outra loja');
    INSERT INTO b2b_commercial_groups VALUES ('${G.florais}', 'florais', 'Florais'), ('${G.cosmeticos}', 'cosmeticos', 'Cosméticos'), ('${G.pet}', 'pet', 'Pet');
  `);
});

after(async () => {
  await pg?.close();
});

test("sem a tabela (antes do 62b): leitura devolve [] e o admin avisa; gravar explica que falta o SQL", async () => {
  const conf = (await pg.query(sqlFile("62a_precos_distribuidor_conferencia_one_shot.sql"))).rows[0].conferencia_precos_distribuidor;
  assert.equal(conf.tabela_precos_existe, false);
  assert.equal(conf.pode_prosseguir, true);

  assert.deepEqual(await loadClientSpecialPriceRules(run, CLIENT), []);
  assert.deepEqual(await listClientSpecialPricesForAdmin(run, CLIENT), { tableMissing: true, rules: [] });

  const parsed = parseSpecialPriceInput({ clientId: CLIENT, target: "group", commercialGroupId: G.florais, kind: "percent", value: "38" });
  const saved = await saveClientSpecialPrice(run, parsed.value, "teste");
  assert.equal(saved.ok, false);
  assert.equal(saved.status, 409);
});

test("62b cria a tabela (idempotente) e o 62a confere depois", async () => {
  await pg.exec(sqlFile("62b_precos_distribuidor.sql"));
  await pg.exec(sqlFile("62b_precos_distribuidor.sql")); // segunda vez: não quebra

  const conf = (await pg.query(sqlFile("62a_precos_distribuidor_conferencia_one_shot.sql"))).rows[0].conferencia_precos_distribuidor;
  assert.equal(conf.tabela_precos_existe, true);
  assert.equal(conf.colunas, conf.colunas_esperadas_depois);
  assert.equal(conf.regras_ativas, 0);
});

test("o banco recusa regra com linha E produto, ou % E preço fixo, ou % fora de 0-100", async () => {
  await assert.rejects(
    run(`INSERT INTO b2b_client_special_prices (client_id, commercial_group_id, product_id, discount_percent) VALUES ($1, $2, $3, 10)`, [CLIENT, G.florais, P.dose])
  );
  await assert.rejects(
    run(`INSERT INTO b2b_client_special_prices (client_id, product_id, discount_percent, fixed_price_cents) VALUES ($1, $2, 10, 100)`, [CLIENT, P.dose])
  );
  await assert.rejects(run(`INSERT INTO b2b_client_special_prices (client_id, product_id, discount_percent) VALUES ($1, $2, 100)`, [CLIENT, P.dose]));
});

test("proposta P&S gravada pelo admin: florais 38%, cosméticos e pet 35%; só para a P&S", async () => {
  for (const [group, value] of [[G.florais, "38"], [G.cosmeticos, "35"], [G.pet, "35"]]) {
    const parsed = parseSpecialPriceInput({ clientId: CLIENT, target: "group", commercialGroupId: group, kind: "percent", value, note: "Proposta 01/12" });
    const saved = await saveClientSpecialPrice(run, parsed.value, "teste");
    assert.equal(saved.ok, true);
    assert.deepEqual(saved.replacedIds, []);
  }

  const rules = await loadClientSpecialPriceRules(run, CLIENT);
  assert.equal(rules.length, 3);
  assert.deepEqual(await loadClientSpecialPriceRules(run, OTHER), []);

  const dose = resolveClientSpecialPrice(rules, { id: P.dose, commercialGroupIds: [G.florais], listUnitPriceCents: 1990 }, NOW);
  assert.equal(dose.unitPriceCents, 1234);

  const list = await listClientSpecialPricesForAdmin(run, CLIENT);
  assert.equal(list.tableMissing, false);
  assert.deepEqual(list.rules.map((item) => item.targetName).sort(), ["Cosméticos", "Florais", "Pet"]);
});

test("nova regra para a mesma linha troca a antiga (que vai para o histórico); desativar não apaga", async () => {
  const parsed = parseSpecialPriceInput({ clientId: CLIENT, target: "group", commercialGroupId: G.florais, kind: "percent", value: "40" });
  const saved = await saveClientSpecialPrice(run, parsed.value, "teste");
  assert.equal(saved.ok, true);
  assert.equal(saved.replacedIds.length, 1);

  let rules = await loadClientSpecialPriceRules(run, CLIENT);
  assert.equal(rules.length, 3);
  assert.equal(rules.find((item) => item.commercialGroupId === G.florais).discountPercent, 40);

  assert.equal(await deactivateClientSpecialPrice(run, saved.id, "teste"), true);
  assert.equal(await deactivateClientSpecialPrice(run, saved.id, "teste"), false); // já desativada

  rules = await loadClientSpecialPriceRules(run, CLIENT);
  assert.equal(rules.length, 2);

  const all = await listClientSpecialPricesForAdmin(run, CLIENT, { includeInactive: true });
  assert.equal(all.rules.length, 4);
  assert.equal(all.rules.filter((item) => !item.active).length, 2);

  const [{ total }] = await run(`SELECT count(*)::int AS total FROM b2b_client_special_prices`);
  assert.equal(total, 4);
});

test("produto e cliente precisam existir", async () => {
  const missingProduct = parseSpecialPriceInput({
    clientId: CLIENT,
    target: "product",
    productId: "00000000-0000-4000-8000-000000000999",
    kind: "fixed",
    value: "10",
  });
  const saved = await saveClientSpecialPrice(run, missingProduct.value, "teste");
  assert.equal(saved.ok, false);
  assert.equal(saved.status, 404);

  const fixed = parseSpecialPriceInput({ clientId: CLIENT, target: "product", productId: P.shampoo, kind: "fixed", value: "19,90" });
  assert.equal((await saveClientSpecialPrice(run, fixed.value, "teste")).ok, true);

  const rules = await loadClientSpecialPriceRules(run, CLIENT);
  const shampoo = resolveClientSpecialPrice(rules, { id: P.shampoo, commercialGroupIds: [G.cosmeticos], listUnitPriceCents: 3290 }, NOW);
  assert.deepEqual({ price: shampoo.unitPriceCents, scope: shampoo.scope }, { price: 1990, scope: "product" });
});
