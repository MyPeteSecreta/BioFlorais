/*
 * Contagem interna anônima do funil na Bio (TEC-3032), mesmo formato da Secreta (fc9ec74) e da My Pet (9484fdc): chave
 * desligada, só soma por dia, nunca IP, cookie novo, código de pessoa, e-mail ou código de clique; nada na área do lojista.
 * Bio (site humano e Pet): produto só pelo rótulo permitido (código neutro BF0001...), nunca pelo nome do floral.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  FUNNEL_RECORD_KEYS,
  allowListed,
  createMinuteLimiter,
  funnelCountingOn,
  funnelProduct,
  funnelSource,
  handleFunnelRequest,
  maskSmall,
  parseAllowList,
  parseFunnelPayload,
  sameSiteRequest,
  isBotUserAgent,
  isEntryReferrer,
  isFunnelPath,
} from "../src/lib/funnel-count.ts";
import { FUNNEL_INSERT_SQL, loadFunnelOrders, mergeOrders } from "../src/lib/funnel-count-db.ts";

const lists = { campaigns: ["natal-florais", "black26"], contents: ["video-sono"], sensitiveProducts: [] };
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const noComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const PII = {
  ip: "200.1.2.3",
  email: "cliente@exemplo.com",
  userAgent: "Mozilla/5.0 (iPhone)",
  gclid: "Cj0KCQiA1234567890",
  fbclid: "IwAR1234567890",
  cookie: "bio_origem=abc",
  visitorId: "v-123",
  cpf: "123.456.789-00",
};

test("contagem do funil (Bio): chave desligada por padrão; só '1' liga", () => {
  assert.equal(funnelCountingOn({}), false);
  assert.equal(funnelCountingOn({ CONTAGEM_FUNIL: "0" }), false);
  assert.equal(funnelCountingOn({ CONTAGEM_FUNIL: "true" }), false);
  assert.equal(funnelCountingOn({ CONTAGEM_FUNIL: " 1 " }), true);
});

test("contagem do funil (Bio): registro só com os 7 campos anônimos; produto vira o código neutro; PII descartada", () => {
  const record = parseFunnelPayload({ step: "sacola", source: "Instagram", campaign: "natal-florais", content: "video-sono", device: "celular", product: "adulto-floral-em-gotas-sono", valueCents: 4990, ...PII }, lists);

  assert.deepEqual(record, { step: "sacola", source: "instagram", campaign: "natal-florais", content: "video-sono", device: "celular", product: "BF0003", valueCents: 4990 });
  assert.deepEqual(Object.keys(record).sort(), [...FUNNEL_RECORD_KEYS].sort());
  const text = JSON.stringify(record);
  for (const value of Object.values(PII)) assert.equal(text.includes(value), false, value);
  assert.equal(text.includes("floral-em-gotas"), false, "o nome do floral não pode ir ao banco");
});

test("contagem do funil (Bio): etapa fora da lista não conta; produto só em produto/sacola; valor só em sacola/checkout", () => {
  for (const step of ["pagina", "compra", "", "ENTRADA", null]) assert.equal(parseFunnelPayload({ step }, lists), null, String(step));
  assert.equal(parseFunnelPayload(null, lists), null);
  assert.equal(parseFunnelPayload([1], lists), null);
  assert.equal(parseFunnelPayload({ step: "frete", product: "adulto-floral-em-gotas-sono", valueCents: 100 }, lists).product, "");
  assert.equal(parseFunnelPayload({ step: "frete", product: "x", valueCents: 100 }, lists).valueCents, 0);
  assert.equal(parseFunnelPayload({ step: "produto", product: "x", valueCents: 100 }, lists).valueCents, 0);
  assert.equal(parseFunnelPayload({ step: "checkout", valueCents: 15990 }, lists).valueCents, 15990);
  assert.equal(parseFunnelPayload({ step: "checkout", valueCents: 999_999_999 }, lists).valueCents, 0);
  assert.equal(parseFunnelPayload({ step: "checkout", valueCents: -5 }, lists).valueCents, 0);
  assert.equal(parseFunnelPayload({ step: "entrada", device: "tablet" }, lists).device, "computador");
});

test("contagem do funil (Bio): origem por lista permitida; texto livre vira 'outros'", () => {
  assert.equal(funnelSource(""), "direto");
  assert.equal(funnelSource("IG"), "instagram");
  assert.equal(funnelSource("www.google.com.br"), "google");
  assert.equal(funnelSource("com.openai.chatgpt"), "chatgpt");
  assert.equal(funnelSource("maria@gmail.com"), "outros");
  assert.equal(funnelSource("site-qualquer.com"), "outros");
  assert.equal(funnelSource("Cj0KCQiA1234567890"), "outros");
});

test("contagem do funil (Bio): campanha e anúncio só da lista do servidor; e-mail, código ou texto livre viram 'outra'", () => {
  assert.deepEqual(parseAllowList(" Natal Florais, black26 ,, maria@x.com, <script>"), ["natal-florais", "black26"]);
  assert.equal(allowListed("natal-florais", lists.campaigns), "natal-florais");
  assert.equal(allowListed("", lists.campaigns), "");
  assert.equal(allowListed("maria@gmail.com", lists.campaigns), "outra");
  assert.equal(allowListed("promo-do-joao-11999998888", lists.campaigns), "outra");
  assert.equal(parseFunnelPayload({ step: "entrada", campaign: "qualquer-coisa", content: "IwAR123" }, lists).campaign, "outra");
  assert.equal(parseFunnelPayload({ step: "entrada", campaign: "qualquer-coisa", content: "IwAR123" }, lists).content, "outra");
  assert.equal(parseFunnelPayload({ step: "entrada", campaign: "black26" }, { campaigns: [], contents: [], sensitiveProducts: [] }).campaign, "outra");
});

test("contagem do funil (Bio): produto SÓ por rótulo permitido (código neutro); humano e Pet sensíveis, sem código ou inválidos não aparecem", () => {
  assert.equal(funnelProduct("adulto-floral-em-gotas-sono"), "BF0003");
  assert.equal(funnelProduct("adulto-floral-em-gotas-rescue"), "BF0002");
  assert.match(funnelProduct("pet-floral-em-gotas-medo-de-fogos"), /^BF\d{4}$/);
  for (const slug of [
    "adulto-floral-em-gotas-reducao-de-peso",
    "adulto-floral-em-gotas-panico",
    "adulto-floral-em-gotas-parar-de-fumar",
    "adulto-floral-em-gotas-vicios-e-dependencias",
    "adulto-floral-em-gotas-tristeza-estado-depressivo",
    "adulto-floral-em-gotas-parceiro-sexual",
    "adulto-floral-em-gotas-gestacao",
    "adulto-floral-em-gotas-fase-da-menopausa",
    "pet-floral-em-gotas-lambedura-e-automutilacao",
    "pet-floral-em-gotas-reequilibrio-alimentar",
    "teen-floral-em-gotas-controle-alimentar",
    "dose-unica-floral-dose-unica-perda-de-peso",
  ]) {
    assert.equal(funnelProduct(slug), "outros", slug);
  }
  assert.equal(funnelProduct("produto-que-nao-existe"), "outros");
  assert.equal(funnelProduct("adulto-floral-em-gotas-sono", ["sono"]), "outros");
  assert.equal(funnelProduct("Floral <b>"), "");
  assert.equal(funnelProduct("a".repeat(81)), "");
});

test("contagem do funil (Bio): painel mostra 'menos de 3' para 1 e 2", () => {
  assert.equal(maskSmall(0), "0");
  assert.equal(maskSmall(1), "menos de 3");
  assert.equal(maskSmall(2), "menos de 3");
  assert.equal(maskSmall(3), "3");
  assert.equal(maskSmall(1234), "1.234");
});

test("contagem do funil (Bio): só aceita do próprio site e tem teto por minuto (sem IP)", () => {
  const h = (values) => ({ get: (name) => values[name] ?? null });
  assert.equal(sameSiteRequest(h({ "sec-fetch-site": "same-origin", origin: "https://bioflorais.com.br" }), "bioflorais.com.br"), true);
  assert.equal(sameSiteRequest(h({ "sec-fetch-site": "cross-site", origin: "https://evil.com" }), "bioflorais.com.br"), false);
  assert.equal(sameSiteRequest(h({ origin: "https://evil.com" }), "bioflorais.com.br"), false);
  assert.equal(sameSiteRequest(h({}), "bioflorais.com.br"), false);

  const allow = createMinuteLimiter(2);
  assert.deepEqual([allow(0), allow(1), allow(2), allow(60_001)], [true, true, false, true]);
});

const request = (body, headers = {}) =>
  new Request("https://bioflorais.com.br/api/funil", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "user-agent": "Mozilla/5.0 (iPhone)", "sec-fetch-site": "same-origin", origin: "https://bioflorais.com.br", ...headers },
  });

function deps(on) {
  const saved = [];

  return {
    saved,
    d: { on, isBot: (ua) => !ua || /bot/i.test(ua), allow: () => true, record: async (r) => saved.push(r), lists, ownHost: "bioflorais.com.br" },
  };
}

test("contagem do funil (Bio): chave DESLIGADA → nada é gravado e a resposta é 204 (site igual)", async () => {
  const { saved, d } = deps(false);
  const response = await handleFunnelRequest(request({ step: "entrada", source: "instagram" }), d);
  assert.equal(response.status, 204);
  assert.equal(saved.length, 0);
});

test("contagem do funil (Bio): chave ligada grava só o registro anônimo; robô, outro site e corpo quebrado não gravam", async () => {
  const { saved, d } = deps(true);
  await handleFunnelRequest(request({ step: "checkout", source: "facebook", valueCents: 15000, ...PII }), d);
  await handleFunnelRequest(request({ step: "entrada" }, { "user-agent": "Googlebot" }), d);
  await handleFunnelRequest(request({ step: "entrada" }, { "sec-fetch-site": "cross-site", origin: "https://evil.com" }), d);
  await handleFunnelRequest(request("{não é json"), d);

  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0], { step: "checkout", source: "facebook", campaign: "", content: "", device: "computador", product: "", valueCents: 15000 });
});

test("contagem do funil (Bio): o banco só recebe colunas anônimas e a rota/cliente não leem IP nem criam cookie/localStorage", () => {
  assert.match(FUNNEL_INSERT_SQL, /INSERT INTO site_funnel_counts \(day, step, source, campaign, content, device, product, count, value_cents\)/);

  const sources = noComments(
    [read("../src/lib/funnel-count.ts"), read("../src/lib/funnel-count-db.ts"), read("../src/lib/funnel-client.ts"), read("../src/app/api/funil/route.ts"), read("../src/components/measurement/FunnelCounter.tsx")].join("\n")
  );
  for (const forbidden of [/x-forwarded-for/i, /x-real-ip/i, /request\.ip\b/, /localStorage/, /sessionStorage/, /document\.cookie\s*=/, /\.gclid\b/, /\.fbclid\b/, /console\.\w+\([^)]*(text|body|record)/]) {
    assert.equal(forbidden.test(sources), false, String(forbidden));
  }

  for (const file of ["../sql/b2c_contagem_funil.sql", "../sql/b2c_contagem_funil_conferencia.sql", "../sql/b2c_contagem_funil_VOLTA.sql"]) {
    const sql = read(file).replace(/--.*$/gm, "");
    assert.doesNotMatch(sql, /\b(DROP|DELETE|TRUNCATE|UPDATE)\b/i, file);
    assert.doesNotMatch(sql, /"(ip|email|user_agent|cookie|gclid|fbclid|visitor_id)"/i, file);
    assert.doesNotMatch(read(file), /[^\x00-\x7F]/, `${file} deve ser ASCII`);
  }
  assert.match(read("../sql/b2c_contagem_funil.sql"), /^BEGIN;$/m);
  assert.match(read("../sql/b2c_contagem_funil.sql"), /^COMMIT;$/m);
  assert.match(read("../sql/b2c_contagem_funil.sql"), /banco da BIO FLORAIS/);
  assert.match(read("../sql/b2c_contagem_funil_VOLTA.sql"), /RENAME TO "site_funnel_counts_desligada_3112"/);
});

test("contagem do funil (Bio): sem a chave o layout não liga o envio (funnelStep não manda nada)", () => {
  const layout = read("../src/app/layout.tsx");
  assert.match(layout, /<FunnelCounter enabled=\{funnelCountingOn\(\)\} \/>/);
  const client = read("../src/lib/funnel-client.ts");
  assert.match(client, /let enabled = false;/);
  assert.match(client, /if \(!enabled \|\|/);
  assert.match(client, /!isFunnelPath\(window\.location\.pathname\)/);
});

test("contagem do funil (Bio): pedidos e pagos juntados pela origem da lista permitida", () => {
  const rows = mergeOrders(
    [{ source: "instagram", campaign: "", entrada: 10, produto: 5, sacola: 2, frete: 1, checkout: 1 }],
    [{ source: "Instagram", campaign: "", pedidos: 2, pagos: 1 }, { source: "l.instagram.com", campaign: "", pedidos: 1, pagos: 1 }],
    funnelSource,
    (raw) => allowListed(raw, [])
  );
  assert.deepEqual(rows[0], { source: "instagram", campaign: "", entrada: 10, produto: 5, sacola: 2, frete: 1, checkout: 1, pedidos: 3, pagos: 2 });
});

test("contagem do funil (Bio): pedidos só do consumidor, com as regras de 'Vendas por origem' (pago, orçamento, vendedor, lojista)", async () => {
  const seen = [];
  await loadFunnelOrders(async (text, params) => {
    seen.push({ text, params });
    return [];
  }, "2026-12-01");
  const last = seen[seen.length - 1];
  assert.match(last.text, /o\.status IN \('paid', 'approved'\)/);
  assert.match(last.text, /o\.b2b_offer_id IS NULL AND o\.b2b_client_id IS NULL/);
  assert.match(last.text, /o\.status NOT IN \('quote', 'quote_converted', 'quote_replaced'\)/);
  assert.match(last.text, /o\.origin IS NULL/);
  assert.match(last.text, /utm_source/);
  assert.deepEqual(last.params, ["2026-12-01"]);

  const seen2 = [];
  await loadFunnelOrders(async (text) => {
    seen2.push(text);
    if (/SELECT origin FROM orders/.test(text)) throw new Error("column does not exist");
    return [];
  }, "2026-12-01");
  assert.doesNotMatch(seen2[seen2.length - 1], /o\.origin/);
});

test("contagem do funil (Bio): nunca na área do lojista, admin, criadora nem APIs; robôs e entrada", () => {
  for (const path of ["/", "/produto/adulto-floral-em-gotas-sono", "/carrinho", "/checkout", "/linha/adulto", "/combos", "/para/sono", "/terapia-floral"]) {
    assert.equal(isFunnelPath(path), true, path);
  }
  for (const path of ["/b2b/oferta/abc/produto/x", "/b2b", "/parceiros", "/parceiros/linha/x", "/sacola/abc123", "/admin/funil", "/api/funil", "/ugc", "/amostras-criadora", "/pagar/x.y", "/retomar/x.y", "/acompanhe/x", "/feeds/meta.csv"]) {
    assert.equal(isFunnelPath(path), false, path);
  }
  assert.equal(isBotUserAgent("Googlebot/2.1"), true);
  assert.equal(isBotUserAgent(null), true);
  assert.equal(isBotUserAgent("Mozilla/5.0 (iPhone)"), false);
  assert.equal(isEntryReferrer("", "bioflorais.com.br"), true);
  assert.equal(isEntryReferrer("https://www.bioflorais.com.br/produto/x", "bioflorais.com.br"), false);
  assert.equal(isEntryReferrer("https://l.instagram.com/", "bioflorais.com.br"), true);
});

test("contagem do funil (Bio): os 5 pontos do site chamam a contagem (produto, sacola, frete no produto e no carrinho, checkout)", () => {
  assert.match(read("../src/components/measurement/ViewContentEvent.tsx"), /funnelStep\("produto", \{ product: slug \}\)/);
  const cart = read("../src/components/cart/CartProvider.tsx");
  assert.match(cart, /funnelStep\("sacola", \{ product: product\.productSlug \}\)/);
  assert.equal((cart.match(/funnelStep\("sacola"\)/g) ?? []).length, 2, "combo e combo de preço fechado");
  assert.match(read("../src/components/product/ProductShippingEstimate.tsx"), /funnelStep\("frete"\)/);
  assert.match(read("../src/components/cart/CartShippingEstimate.tsx"), /funnelStep\("frete"\)/);
  assert.match(read("../src/app/checkout/page.tsx"), /funnelStep\("checkout", \{ valueCents: quote\.totalCents \}\)/);
  assert.doesNotMatch(read("../src/lib/b2b/cart-context.tsx"), /funnelStep/);
});
