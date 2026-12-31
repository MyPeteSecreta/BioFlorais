import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

process.env.ADMIN_SESSION_SECRET = "segredo-de-teste";
process.env.DATABASE_URL = "postgresql://u:p@banco.invalid/x"; // nunca usado: o banco dos testes é o PGlite
process.env.ACADEMIA_PARTNER_API_URL = "https://academia.test";
process.env.ACADEMIA_PARTNER_CLIENT_ID = "bio";
process.env.ACADEMIA_PARTNER_CLIENT_SECRET = "s";

// Contra abuso (ACA-3063/3064). Molde My Pet 55b0039, com o banco da Bio (63b, line_slug, sem slug the-cat-colty).
const { loadSampleState } = await import("../src/lib/samples/state.ts");
const { quoteSamples, orderSamples } = await import("../src/lib/samples/checkout.ts");
const { createSampleSession } = await import("../src/lib/samples/session.ts");
const { useSamplePass } = await import("../src/lib/partners/samples-api.ts");
const { isSelfPurchase, phoneKey, emailKey, cpfKey, contraAbusoOn } = await import("../src/lib/partners/contra-abuso.ts");
const { checkAddressReview, listPendingReviews, releaseReview, REVIEW_MESSAGE } = await import("../src/lib/samples/address-review.ts");

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const CPF = "52998224725";
const CPF2 = "11144477735";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sql63b = read("../sql/b2b/63b_amostras_criadora.sql");
const sql64a = read("../sql/b2b/64a_contra_abuso_amostras_conferencia.sql");
const sql64b = read("../sql/b2b/64b_contra_abuso_amostras.sql");
const sql64c = read("../sql/b2b/64c_contra_abuso_amostras_volta.sql");
const KEY = "ACADEMIA_CONTRA_ABUSO";
const on = () => { process.env[KEY] = "1"; };
const off = () => { delete process.env[KEY]; };

async function makeDb({ with63b = true, with64b = true, lineSlug = "virtudes-divinas" } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE customers(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), person_type text, name text, email text NOT NULL, phone text, cpf text);
    CREATE TABLE addresses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_id uuid REFERENCES customers(id), cep text, street text, number text, complement text, district text, city text, state text);
    CREATE TABLE orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_id uuid REFERENCES customers(id), shipping_address_id uuid REFERENCES addresses(id),
      shipping_service_name text, status text, fulfillment_status text, subtotal_cents int, discount_cents int, shipping_cents int, shipping_cost_cents int, total_cents int,
      payment_method text, payment_method_discount_cents int, commercial_adjustments_json text, origin text, partner_coupon_id uuid, created_at timestamp DEFAULT now());
    CREATE TABLE order_items(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid REFERENCES orders(id), product_id uuid, qty int, unit_price_cents int, paid_qty int, bonus_qty int, physical_qty int, product_name_snapshot text);
    CREATE TABLE products(id uuid PRIMARY KEY, slug text, name text, category text, line_slug text, price_cents int, active boolean, weight_grams int, length_cm int, width_cm int, height_cm int);
    INSERT INTO products VALUES ('${P1}','teste-a','Teste A','Florais','${lineSlug}',4990,true,100,10,10,10),('${P2}','teste-b','Teste B','Sprays','${lineSlug}',3000,true,100,10,10,10);
    CREATE TABLE b2b_settings(key text, value text);
    CREATE TABLE b2b_showcase_line_caps(line_slug text, cap_qty int);
    CREATE TABLE b2b_showcase_groups(id int, name text, line_slugs text[], categories text[], name_includes text[], name_excludes text[], limit_qty int, per_line boolean, lowest_volume_only boolean, active boolean, sort_order int);
    INSERT INTO b2b_showcase_groups VALUES (1,'Florais','{}','{Florais}','{}','{}',5,false,false,true,1),(2,'Tudo da linha','{${lineSlug}}','{}','{}','{}',5,false,false,true,2);`);
  if (with63b) await db.exec(sql63b);
  if (with63b && with64b) await db.exec(sql64b);
  await db.exec("UPDATE b2b_showcase_groups SET creator_enabled = true WHERE id = 1").catch(() => {});
  const run = async (text, params = []) => (await db.query(text, params)).rows;
  return { db, run };
}
const routeTx = (db) => (queries) => db.transaction(async (tx) => {
  const out = [];
  for (const [sql, params] of queries) out.push((await tx.query(sql, params)).rows);
  return out;
});
const freight = { verifyCep: async (_cep, uf) => ({ verified: true, matches: true, resolvedUf: uf }), calculate: async () => [{ serviceName: "PAC", priceCents: 2387, etaDays: 6 }] };
const passOf = (partnerId, twoValidProfiles) => ({ ok: true, passId: `passe-${partnerId}`, partnerId, salesRuleOk: true, ...(twoValidProfiles === undefined ? {} : { twoValidProfiles }) });
const buyerA = { name: "Criadora Um", email: "Um@Exemplo.com", phone: "(21) 90000-0000", cpf: CPF };
const buyerB = { name: "Criadora Dois", email: "dois@exemplo.com", phone: "(11) 98888-7777", cpf: CPF2 };
const addr = { cep: "20000-000", street: "Rua A", number: "10", district: "Centro", city: "Rio de Janeiro", state: "RJ" };
async function buy(db, run, partnerId, buyer, { address = addr, twoValidProfiles } = {}) {
  const cookie = createSampleSession({ passId: `passe-${partnerId}`, partnerId, salesRuleOk: true });
  const base = { items: [{ productId: P1, qty: 1 }], buyer, address, shipping: { serviceName: "PAC" }, paymentMethod: "pix" };
  const quoted = await quoteSamples(run, cookie, { ...base, cep: address.cep.replace(/\D/g, ""), state: address.state }, freight);
  const totalCents = quoted.body.quote?.options[0].totalCents ?? 1;
  return orderSamples(run, routeTx(db), cookie, { ...base, totalCents }, { check: async () => passOf(partnerId, twoValidProfiles), quote: freight });
}

test("chave: desligada por padrão; só '1' liga", () => {
  off();
  assert.equal(contraAbusoOn(), false);
  process.env[KEY] = "true";
  assert.equal(contraAbusoOn(), false);
  process.env[KEY] = " 1 ";
  assert.equal(contraAbusoOn(), true);
  off();
});

test("chaves de comparação: celular sem 55, e-mail minúsculo, CPF com 11 dígitos; vazio nunca casa", () => {
  assert.equal(phoneKey("+55 (21) 90000-0000"), "21900000000");
  assert.equal(phoneKey("552190000000"), "2190000000");
  assert.equal(phoneKey("5521987654321"), "21987654321");
  assert.equal(phoneKey(""), null);
  assert.equal(emailKey(" A@B.com "), "a@b.com");
  assert.equal(emailKey(""), null);
  assert.equal(cpfKey("529.982.247-25"), CPF);
  assert.equal(cpfKey("123"), null);
});

test("SQL 64b: aditivo, repetível, conferência antes/depois e volta só renomeia", async () => {
  const { db, run } = await makeDb({ with64b: false });
  const conf = async () => (await run(sql64a.replace(/^--.*$/gm, ""))).map((row) => row.ok);
  assert.deepEqual(await conf(), ["NAO", "NAO", "sim"]);
  await db.exec(sql64b);
  await db.exec(sql64b); // de novo: nada quebra
  assert.deepEqual(await conf(), ["sim", "sim", "sim"]);
  await db.exec(sql64c);
  await db.exec(sql64c);
  const [kept] = await run(`SELECT to_regclass('public.creator_sample_reviews_guardada') IS NOT NULL AS t,
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creator_sample_orders' AND column_name = 'two_valid_profiles_guardada') AS c`);
  assert.deepEqual(kept, { t: true, c: true });
  assert.deepEqual(await conf(), ["NAO", "NAO", "sim"]);
});

test("SQL 64b: banco errado (sem Virtudes Divinas ou sem 63b) recusa e não aplica nada", async () => {
  const other = await makeDb({ with64b: false }); // banco com o 63b, mas sem a linha Virtudes Divinas (como outra loja)
  await other.db.exec("UPDATE products SET line_slug = 'the-cat-colty'");
  await assert.rejects(other.db.exec(sql64b), /nao parece ser o banco da Bio/);
  await other.db.exec("ROLLBACK"); // a transação do 64b ficou abortada: nada entrou
  assert.equal((await other.run(`SELECT to_regclass('public.creator_sample_reviews') AS t`))[0].t, null);
  const no63b = await makeDb({ with63b: false });
  await assert.rejects(no63b.db.exec(sql64b), /nao parece ser o banco da Bio/);
});

test("chave desligada: loja igual à d554d0f (sem 64b no banco, mesmo e-mail com outro CPF não divide o limite, sem perfis)", async () => {
  off();
  const { db, run } = await makeDb({ with64b: false });
  assert.equal((await buy(db, run, "parceira-1", buyerA)).status, 200);
  const sameEmail = { ...buyerB, email: buyerA.email };
  const state = await loadSampleState(run, { partnerId: "parceira-2", salesRuleOk: true, cpf: CPF2, email: "um@exemplo.com", phone: "2190000000" });
  assert.equal(state.seenOrders, 0);
  assert.equal((await buy(db, run, "parceira-2", sameEmail, { twoValidProfiles: false })).status, 200); // mesmo endereço: sem conferência
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, passId: "x", partnerId: "p", salesRuleOk: true, twoValidProfiles: true }), { status: 200 });
  assert.equal("twoValidProfiles" in (await useSamplePass("abc")), false);
});

test("amostra sem nenhum cupom ou promoção: desconto zero e sem cupom gravado, com ou sem a chave", async () => {
  for (const flip of [off, on]) {
    flip();
    const { db, run } = await makeDb();
    assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: true })).status, 200);
    const [order] = await run("SELECT discount_cents, payment_method_discount_cents, partner_coupon_id FROM orders");
    assert.deepEqual(order, { discount_cents: 0, payment_method_discount_cents: 0, partner_coupon_id: null });
  }
  off();
});

test("chave ligada: mesmo e-mail OU celular (com outro CPF) divide o limite e conta na trava", async () => {
  on();
  const { db, run } = await makeDb();
  assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: true })).status, 200);
  const base = { partnerId: "parceira-2", salesRuleOk: true, cpf: CPF2 };
  assert.equal((await loadSampleState(run, { ...base, email: "UM@exemplo.com ", phone: "11977776666" })).seenOrders, 1);
  assert.equal((await loadSampleState(run, { ...base, email: "x@y.com", phone: "5521900000000" })).seenOrders, 1);
  assert.equal((await loadSampleState(run, { ...base, email: "x@y.com", phone: "11977776666" })).seenOrders, 0);
  const shared = await loadSampleState(run, { ...base, email: "um@exemplo.com", phone: "" });
  assert.equal(shared.bought.has(P1), true); // a versão já comprada pela mesma pessoa não pode de novo
  off();
});

test("chave ligada: two_valid_profiles gravado como veio da Academia (ausente = não)", async () => {
  on();
  const { db, run } = await makeDb();
  assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: true })).status, 200);
  assert.equal((await buy(db, run, "parceira-2", buyerB, { address: { ...addr, number: "99" } })).status, 200);
  const rows = await run("SELECT partner_id, two_valid_profiles FROM creator_sample_orders ORDER BY partner_id");
  assert.deepEqual(rows.map((row) => row.two_valid_profiles), [true, false]);
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, passId: "x", partnerId: "p", salesRuleOk: true }), { status: 200 });
  assert.equal((await useSamplePass("abc")).twoValidProfiles, false);
  off();
});

test("mesmo endereço, CPF diferente: libera só com dois perfis válidos nas duas; senão pendente, sem duplicar, e a equipe libera", async () => {
  on();
  const { db, run } = await makeDb();
  assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: true })).status, 200);
  const sameAddr = { ...addr, cep: "20000000", number: " 10 " };
  assert.equal((await buy(db, run, "parceira-2", buyerB, { address: sameAddr, twoValidProfiles: true })).status, 200);

  const second = await makeDb();
  assert.equal((await buy(second.db, second.run, "parceira-1", buyerA, { twoValidProfiles: false })).status, 200);
  const pending = await buy(second.db, second.run, "parceira-2", buyerB, { twoValidProfiles: true });
  assert.deepEqual([pending.status, pending.body], [202, { pending: true, message: REVIEW_MESSAGE }]);
  assert.equal((await buy(second.db, second.run, "parceira-2", buyerB, { twoValidProfiles: true })).status, 202);
  assert.equal((await second.run("SELECT count(*)::int AS n FROM orders"))[0].n, 1); // nada gravado nem cobrado
  const list = await listPendingReviews(second.run);
  assert.equal(list.length, 1);
  assert.deepEqual([list[0].partnerId, list[0].cpfEnd, list[0].cep, list[0].number, list[0].otherPartnerId], ["parceira-2", "35", "20000000", "10", "parceira-1"]);
  assert.equal(await releaseReview(second.run, list[0].id), true);
  assert.equal(await releaseReview(second.run, list[0].id), false);
  assert.equal(await releaseReview(second.run, "nao-e-uuid"), false);
  assert.equal((await buy(second.db, second.run, "parceira-2", buyerB, { twoValidProfiles: false })).status, 200);
  assert.deepEqual(await listPendingReviews(second.run), []);
  off();
});

test("conferência: mesma criadora, outro endereço ou pedido cancelado não caem na fila; sem 64b o painel avisa", async () => {
  const { db, run } = await makeDb();
  assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: false })).status, 200);
  const input = { partnerId: "parceira-1", cpf: CPF, cep: "20000000", number: "10", twoValidProfiles: false };
  assert.equal(await checkAddressReview(run, input), "livre");
  assert.equal(await checkAddressReview(run, { ...input, partnerId: "parceira-2", cpf: CPF2, number: "11" }), "livre");
  await run("UPDATE orders SET status = 'cancelled'");
  assert.equal(await checkAddressReview(run, { ...input, partnerId: "parceira-2", cpf: CPF2 }), "livre");
  assert.equal(await listPendingReviews((await makeDb({ with64b: false })).run), null);
});

test("compra própria: CPF, e-mail ou celular de uma amostra da dona do cupom; outra pessoa ou sem tabela = não", async () => {
  const { db, run } = await makeDb();
  assert.equal((await buy(db, run, "parceira-1", buyerA, { twoValidProfiles: true })).status, 200);
  assert.equal(await isSelfPurchase(run, "parceira-1", { cpf: "529.982.247-25" }), true);
  assert.equal(await isSelfPurchase(run, "parceira-1", { email: "UM@exemplo.com" }), true);
  assert.equal(await isSelfPurchase(run, "parceira-1", { phone: "+55 21 90000-0000" }), true);
  assert.equal(await isSelfPurchase(run, "parceira-1", { cpf: CPF2, email: "outra@x.com", phone: "11977776666" }), false);
  assert.equal(await isSelfPurchase(run, "parceira-2", { cpf: CPF }), false);
  assert.equal(await isSelfPurchase(run, "parceira-1", {}), false);
  assert.equal(await isSelfPurchase((await makeDb({ with63b: false })).run, "parceira-1", { cpf: CPF }), false);
});

test("compra própria decidida no pedido criado e só copiada no pago; combo vencedor e chave desligada sem o campo", () => {
  const route = read("../src/app/api/orders/create/route.ts").replace(/\r/g, "");
  const paid = read("../src/lib/partners/confirm-paid.ts").replace(/\r/g, "");
  assert.match(route, /const selfPurchase = contraAbusoOn\(\)\n\s+\? await isSelfPurchase\(getAppSqlRunner\(\), partnerCoupon\.partnerId, \{ cpf, email, phone \}\)/);
  assert.match(route, /externalOrderId: order\.id,\n\s+\.\.\.\(selfPurchase === null \? \{\} : \{ selfPurchase \}\),\n\n\s+partner: \{/);
  assert.equal(route.split("isSelfPurchase(").length - 1, 1); // só no bloco do cupom aplicado, nunca no combo vencedor
  assert.equal(paid.includes("isSelfPurchase"), false);
  assert.match(paid, /if \(contraAbusoOn\(\)\) \{[\s\S]{0,400}:order_created`\)\)[\s\S]{0,200}typeof value === "boolean"/);
  assert.match(paid, /\.\.\.\(selfPurchase === null \? \{\} : \{ selfPurchase \}\),\n  \};/);
});
