/*
 * Medição para Google e Meta: Google tag com Consent Mode v2 (padrão negado), pixel da Meta só com aceite de marketing,
 * eventos de compra (valor em BRL e id do pedido, sem dado pessoal), feeds /feeds/google.xml e /feeds/meta.csv, políticas.
 * Só código: nenhum ID nem chave no repositório (tudo por variável de ambiente).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import {
  GOOGLE_CONSENT_DEFAULT,
  googleAdsConversionEvent,
  googleAdsConversionTarget,
  googleAdsPurchaseLabel,
  googleConsentFromChoice,
  googlePurchaseEvent,
  googleTagIds,
  metaAddToCartEvent,
  metaInitiateCheckoutEvent,
  metaPixelId,
  metaPurchaseEvent,
  metaViewContentEvent,
  purchaseSentKey,
  safePageLocation,
} from "../src/lib/measurement.ts";
import { FEED_AD_LABEL_ALLOWED, FEED_AD_LABEL_EXCLUDED, META_CSV_COLUMNS, buildFeedItem, feedDescription, isFeedEligible, renderGoogleFeedXml, renderMetaFeedCsv } from "../src/lib/feeds/products.ts";
import { FEED_ID_MAX_LENGTH, FEED_SHORT_IDS, feedItemId } from "../src/lib/feeds/feed-id.ts";
import { PET_COSMETIC_FOLDERS, feedImageFor, loadFeedItems } from "../src/lib/feeds/items.server.ts";
import { bioProducts } from "../src/lib/catalog/bio-products.ts";
import { META_CONTENT_IDS } from "../src/lib/feeds/meta-content-ids.ts";
import { isMetaPixelPath, isMetaSensitiveProductSlug, metaAllowedProductSlugs, metaContentId, productSlugFromPath } from "../src/lib/meta-privacy.ts";
import { isPixelPath } from "../src/lib/ads-tag.ts";
import { FEED_AD_EXCLUDED_SLUGS, feedProductPath } from "../src/lib/feeds/products.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Consent Mode v2: tudo NEGADO por padrão; marketing aceito concede anúncios e análise; recusa mantém negado", () => {
  assert.deepEqual(GOOGLE_CONSENT_DEFAULT, { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  assert.deepEqual(googleConsentFromChoice(null), GOOGLE_CONSENT_DEFAULT);
  assert.deepEqual(googleConsentFromChoice({ marketing: false }), GOOGLE_CONSENT_DEFAULT);
  assert.deepEqual(googleConsentFromChoice({ marketing: true }), { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" });
  // análise e marketing separados quando o banner tiver os dois interruptores
  assert.deepEqual(googleConsentFromChoice({ marketing: false, analytics: true }), { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  assert.deepEqual(googleConsentFromChoice({ marketing: true, analytics: false }).analytics_storage, "denied");
});

test("IDs só por variável de ambiente: ausentes = medição desligada; formatos inválidos são ignorados", () => {
  assert.deepEqual(googleTagIds(undefined), []);
  assert.deepEqual(googleTagIds(""), []);
  assert.deepEqual(googleTagIds("G-ABC123, AW-123456789 ,lixo"), ["G-ABC123", "AW-123456789"]);
  assert.equal(metaPixelId(undefined), null);
  assert.equal(metaPixelId("abc"), null);
  assert.equal(metaPixelId("1234567890123456"), "1234567890123456");

  // nenhum ID real no código
  for (const file of ["src/lib/measurement.ts", "src/lib/measurement-client.ts", "src/components/measurement/GoogleTag.tsx", "src/components/measurement/MetaPixel.tsx", "src/components/measurement/PurchaseMeasurement.tsx"]) {
    const src = read(file);
    assert.ok(!/\b(G|AW|GT)-[A-Z0-9]{6,}\b/.test(src.replace(/G-ABC123/g, "")) && !/\b\d{15,16}\b/.test(src), `${file}: sem ID fixo`);
  }
  assert.ok(read("src/lib/measurement.ts").includes("NEXT_PUBLIC_GOOGLE_TAG_ID") && read("src/lib/measurement.ts").includes("NEXT_PUBLIC_META_PIXEL_ID"));
});

test("eventos: purchase (Google) e Purchase (Meta) com valor em BRL e id do pedido; sem dado pessoal; event_id = id do pedido", () => {
  const order = { orderId: "50b98660-9802-4541-9612-964c885ac3ca", valueCents: 6477, items: [{ id: "adulto-floral-em-gotas-sono", quantity: 2, priceCents: 3590 }] };

  const google = googlePurchaseEvent(order);
  assert.equal(google.name, "purchase");
  assert.equal(google.params.transaction_id, order.orderId);
  assert.equal(google.params.value, 64.77);
  assert.equal(google.params.currency, "BRL");
  assert.deepEqual(google.params.items, [{ item_id: "adulto-floral-em-gotas-sono", quantity: 2, price: 35.9 }]);

  const meta = metaPurchaseEvent(order);
  assert.equal(meta.name, "Purchase");
  assert.equal(meta.eventId, order.orderId);
  assert.equal(meta.params.value, 64.77);
  assert.equal(meta.params.currency, "BRL");
  assert.equal(meta.params.num_items, 2);

  for (const text of [JSON.stringify(google), JSON.stringify(meta)]) assert.ok(!/@|cpf|cnpj|email|phone|telefone|nome/i.test(text), "sem dado pessoal");

  const sono = META_CONTENT_IDS["adulto-floral-em-gotas-sono"];
  assert.deepEqual(meta.params.content_ids, [sono], "Purchase: código neutro");
  assert.deepEqual(metaViewContentEvent({ slug: "adulto-floral-em-gotas-sono", priceCents: 3590 }).params, { content_type: "product", content_ids: [sono], value: 35.9, currency: "BRL" });
  assert.deepEqual(metaAddToCartEvent("adulto-floral-em-gotas-sono").params, { content_type: "product", content_ids: [sono], currency: "BRL" });
  assert.deepEqual(metaInitiateCheckoutEvent({ valueCents: 7180, items: [{ slug: "adulto-floral-em-gotas-sono", qty: 2 }] }).params, { value: 71.8, currency: "BRL", content_type: "product", content_ids: [sono], num_items: 2 });
  assert.equal(purchaseSentKey("meta", "abc"), "bio_purchase_meta_abc");
  assert.equal(safePageLocation("https://www.bioflorais.com.br/acompanhe/TOKEN123?b2b=segredo&x=1"), "https://www.bioflorais.com.br/acompanhe/[token]?x=1");
});

test("conversão do Google Ads: só com AW- e rótulo; send_to = AW-…/rótulo; valor, BRL e transaction_id; sem dado pessoal", () => {
  assert.equal(googleAdsPurchaseLabel(undefined), null);
  assert.equal(googleAdsPurchaseLabel(""), null);
  assert.equal(googleAdsPurchaseLabel("tem espaco"), null);
  assert.equal(googleAdsPurchaseLabel(" AbC-D_efG1 "), "AbC-D_efG1");
  assert.equal(googleAdsPurchaseLabel("AW-123456789/AbC-D_efG1"), "AbC-D_efG1", "aceita o send_to colado inteiro");

  assert.equal(googleAdsConversionTarget(["AW-123456789"], null), null, "sem rótulo, desligada");
  assert.equal(googleAdsConversionTarget(["G-ABC123"], "AbC-D_efG1"), null, "sem AW-, desligada");
  assert.equal(googleAdsConversionTarget(["G-ABC123", "AW-123456789"], "AbC-D_efG1"), "AW-123456789/AbC-D_efG1");

  const order = { orderId: "50b98660-9802-4541-9612-964c885ac3ca", valueCents: 6477, items: [{ id: "adulto-floral-em-gotas-sono", quantity: 2, priceCents: 3590 }] };
  const conversion = googleAdsConversionEvent(order, "AW-123456789/AbC-D_efG1");

  assert.equal(conversion.name, "conversion");
  assert.deepEqual(conversion.params, { send_to: "AW-123456789/AbC-D_efG1", value: 64.77, currency: "BRL", transaction_id: order.orderId });
  assert.ok(!/@|cpf|cnpj|email|phone|telefone|nome/i.test(JSON.stringify(conversion)), "sem dado pessoal");

  // fiação: pelo gtag (Consent Mode decide), no máximo uma vez por pedido (junto do purchase) e com o endereço sem token
  const purchase = read("src/components/measurement/PurchaseMeasurement.tsx");
  assert.ok(purchase.includes("googleAdsConversionTarget()") && purchase.includes("trackGoogle(conversion.name"));
  assert.ok(purchase.indexOf('wasSent(purchaseSentKey("google"') < purchase.indexOf("googleAdsConversionTarget()"), "dentro do envio único");
  assert.ok(purchase.includes("safePageLocation(window.location.href)"));
  assert.ok(read("src/lib/measurement.ts").includes("process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL"));
});

test("fiação: Google tag define o padrão negado ANTES de carregar; pixel da Meta só com aceite; compra nos 3 lugares; AddToCart/ViewContent/InitiateCheckout", () => {
  const google = read("src/components/measurement/GoogleTag.tsx");
  assert.ok(google.indexOf('gtag("consent", "default"') > 0 && google.indexOf('gtag("consent", "default"') < google.indexOf("loadScript("), "padrão negado antes do script");
  assert.ok(google.includes("GOOGLE_CONSENT_DEFAULT") && google.includes("wait_for_update") && google.includes('"update"') && google.includes("send_page_view: false"));
  assert.ok(google.includes("isPixelPath(pathname)") && google.includes("googleTagIds()"), "só nas páginas públicas e só com ID");

  const meta = read("src/components/measurement/MetaPixel.tsx");
  assert.ok(meta.includes("hasMarketingConsent(window.localStorage)") && meta.includes("installMetaPixel(pixelId)") && meta.includes('"revoke"'));
  assert.ok(meta.indexOf("hasMarketingConsent") < meta.indexOf("installMetaPixel(pixelId)"), "o pixel só instala depois de checar o aceite");

  const client = read("src/lib/measurement-client.ts");
  assert.ok(client.includes("!marketingAllowed()") && client.includes("eventID: eventId"), "Meta só com aceite; event_id para deduplicar");

  assert.ok(read("src/app/layout.tsx").includes("<GoogleTag />") && read("src/app/layout.tsx").includes("<MetaPixel />"));
  for (const file of ["src/app/checkout/page.tsx", "src/app/b2b/checkout/B2BCheckoutContent.tsx", "src/app/acompanhe/[token]/page.tsx"]) assert.ok(read(file).includes("<PurchaseMeasurement"), `${file}: compra`);
  assert.ok(read("src/components/cart/CartProvider.tsx").includes("metaAddToCartEvent"));
  assert.ok(read("src/app/produto/[slug]/page.tsx").includes("<ViewContentEvent"));
  assert.ok(read("src/app/checkout/page.tsx").includes("metaInitiateCheckoutEvent"));

  // o servidor decide se pagou: pago/aprovado, não boleto; resposta sem dado pessoal
  const server = read("src/lib/purchase-event-server.ts");
  assert.ok(server.includes("IN ('paid', 'approved')") && server.includes("DISTINCT FROM 'boleto'"));
  assert.ok(!/email|cpf|cnpj|phone|customer/i.test(server.replace(/\/\*[\s\S]*?\*\//g, "")), "consulta sem dado pessoal");
  assert.ok(server.includes("is_b2b") && server.includes('segment: order.is_b2b ? "b2b" : "b2c"') && !server.includes("o.b2b_offer_id IS NULL"), "compra do lojista (B2B) pelo site CONTA, com segment b2b (Luis, 23/11)");
  assert.ok(server.includes("'vendedor', 'mostruario'"), "pedido lançado pelo vendedor não vem do site");
  assert.ok(read("src/components/measurement/PurchaseMeasurement.tsx").includes("purchaseSentKey("), "um evento por pedido e por serviço");
});

test("feeds: itens do catálogo (Rescue e Depressão liberados em 01/01/2027), sem promessa de saúde, imagem limpa existente, preço em BRL, marca e links", () => {
  const items = loadFeedItems();
  assert.ok(items.length >= 150, `itens: ${items.length}`);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, "ids únicos");
  assert.equal(items.filter((item) => /flormed/.test(item.id + JSON.stringify(item))).length >= 6, true, "os 6 Flormed (15/11) vão ao feed com a foto da bisnaga");

  const everything = JSON.stringify(items);
  // Luis, 01/01/2027 (#120): Rescue e Depressão entram nos feeds, com nome, foto e rótulo iguais aos do site.
  assert.ok(/rescue/i.test(everything) && /depress/i.test(everything), "Rescue e Depressão no feed");

  for (const item of items) {
    assert.match(item.price, /^\d+\.\d{2} BRL$/);
    assert.equal(item.brand, "Bio Florais");
    assert.equal(item.availability, "in stock");
    assert.ok(item.link.endsWith(feedProductPath(Object.keys(FEED_SHORT_IDS).find((slug) => FEED_SHORT_IDS[slug] === item.id) ?? item.id)), item.link);
    assert.ok(item.title.length > 8 && item.title.length <= 150, item.title);
    assert.ok(!/\b(trata|tratamento|cura|curar|elimina|acaba com|alivia|combate|previne|melhora|rem[eé]dio|medicamento)\b/i.test(item.description), `promessa de saúde: ${item.description}`);

    const file = decodeURI(new URL(item.imageLink).pathname);
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), `imagem: ${file}`);
    assert.ok(!file.startsWith("/products/floral-adulto/") || file.startsWith("/products/floral-adulto/flormed-"), "Adulto usa o recorte limpo do frasco, não a cena com frases (Flormed: foto da bisnaga)");
    assert.ok(!file.startsWith("/cardprodutos/"), "sem artes de marketing");
  }

  // Snack (arte com frases) fora; da Home Care só os 5 aromatizadores (24/12): os sabonetes repetidos de Cosméticos seguem fora
  assert.ok(!items.some((item) => /snack/i.test(item.id)));
  const homeCare = items.filter((item) => item.id.startsWith("home-care"));
  assert.equal(homeCare.length, 5, homeCare.map((item) => item.id).join(", "));
  for (const item of homeCare) {
    assert.ok(/aromatizador/.test(item.id), item.id);
    assert.equal(item.price, "35.90 BRL");
    assert.equal(item.adLabel, "liberado");
    assert.equal(item.productType, "Bio Florais > Home Care");
    assert.ok(item.gtin && /^789\d{10}$/.test(item.gtin), `${item.id} sem EAN`);
  }
  assert.ok(items.some((item) => item.id === "adulto-floral-em-gotas-sono") && items.some((item) => item.id.startsWith("pet-floral")));
  // Adulto Rescue e Tristeza seguem fora só por falta da foto limpa do feed (public/feeds/adulto), não pelo nome.
  assert.ok(!items.some((item) => item.id === "adulto-floral-em-gotas-rescue" || item.id === "adulto-floral-em-gotas-tristeza-estado-depressivo"));
});

test("feeds: XML do Google e CSV da Meta bem formados, com escape e as colunas necessárias", () => {
  const items = loadFeedItems();
  const xml = renderGoogleFeedXml(items, "https://www.bioflorais.com.br");

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>') && xml.includes('xmlns:g="http://base.google.com/ns/1.0"'));
  assert.equal((xml.match(/<item>/g) ?? []).length, items.length);
  for (const tag of ["g:id", "g:title", "g:description", "g:link", "g:image_link", "g:availability", "g:price", "g:brand"]) assert.equal((xml.match(new RegExp(`<${tag}>`, "g")) ?? []).length, items.length, tag);
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml), "& sempre escapado");
  assert.ok(xml.includes("<g:identifier_exists>no</g:identifier_exists>"), "sem GTIN: identifier_exists=no");

  const csv = renderMetaFeedCsv(items);
  const [header, ...rows] = csv.trim().split("\n");
  assert.equal(header, META_CSV_COLUMNS.join(","));
  assert.equal(rows.length, items.length);
  for (const column of ["id", "title", "description", "availability", "price", "link", "image_link", "brand"]) assert.ok(META_CSV_COLUMNS.includes(column), column);

  // escape de vírgula e aspas
  const odd = buildFeedItem({ ...bioProducts[0], name: 'Teste, "aspas"', slug: "teste-x", priceCents: 1000 }, "https://x.com", () => "/p.jpg");
  assert.ok(renderMetaFeedCsv([odd]).includes('""aspas""'));
  assert.ok(renderGoogleFeedXml([odd], "https://x.com").includes("&quot;aspas&quot;"));

  assert.equal(isFeedEligible({ ...bioProducts[0], name: "Rescue S.O.S." }), true, "liberado em 01/01/2027");
  assert.equal(isFeedEligible({ ...bioProducts[0], name: "Tristeza e Depressão" }), true, "liberado em 01/01/2027");
  assert.ok(feedDescription({ name: "Sono", category: "Floral em gotas", lineSlug: "adulto", content: "31 ml" }).includes("sem álcool"));
});

test("feeds: etiqueta custom_label_0 marca as categorias sensíveis nos dois feeds; os itens continuam no feed", () => {
  const items = loadFeedItems();
  const excluded = items.filter((item) => item.adLabel === FEED_AD_LABEL_EXCLUDED).map((item) => item.id).sort();

  assert.deepEqual(excluded, [
    "adulto-floral-em-gotas-panico",
    "adulto-floral-em-gotas-panico-social",
    "adulto-floral-em-gotas-parar-de-fumar",
    "adulto-floral-em-gotas-reducao-de-peso",
    "adulto-floral-em-gotas-vicios-e-dependencias",
    "cosmeticos-pet-condicionador-lambedura",
    "cosmeticos-pet-shampoo-lambedura",
    "dose-unica-floral-dose-unica-perda-de-peso",
    "kids-floral-momento-reequilibrio-alimentar",
    "pet-floral-em-gotas-lambedura-e-automutilacao",
    "pet-floral-em-gotas-reequilibrio-alimentar",
    "pet-flormed-lambedura",
    "teen-floral-em-gotas-controle-alimentar",
  ]);
  assert.ok(items.every((item) => item.adLabel === FEED_AD_LABEL_EXCLUDED || item.adLabel === FEED_AD_LABEL_ALLOWED));
  assert.ok(!items.some((item) => item.adLabel === FEED_AD_LABEL_ALLOWED && /peso|alimentar|lambedura|automutila|p[aâ]nico|fumar|v[ií]cio/i.test(`${item.id} ${item.title}`)), "nenhum termo escapou");

  const xml = renderGoogleFeedXml(items, "https://www.bioflorais.com.br");
  assert.equal((xml.match(/<g:custom_label_0>/g) ?? []).length, items.length);
  assert.equal((xml.match(new RegExp(`<g:custom_label_0>${FEED_AD_LABEL_EXCLUDED}</g:custom_label_0>`, "g")) ?? []).length, excluded.length);

  const [header, ...rows] = renderMetaFeedCsv(items).trim().split("\n");
  assert.ok(header.includes(",custom_label_0,"));
  assert.equal(rows.filter((row) => row.includes(`,${FEED_AD_LABEL_EXCLUDED},`)).length, excluded.length);
  assert.equal(rows.filter((row) => row.includes(`,${FEED_AD_LABEL_ALLOWED},`)).length, items.length - excluded.length);
});

test("feeds: cada item de Cosméticos Pet usa a foto do próprio tipo (shampoo, condicionador, perfume, floral de ambiente)", () => {
  const items = loadFeedItems();
  const byId = new Map(bioProducts.map((product) => [product.slug, product]));
  let checked = 0;

  for (const item of items) {
    const product = byId.get(Object.keys(FEED_SHORT_IDS).find((slug) => FEED_SHORT_IDS[slug] === item.id) ?? item.id);
    const folder = PET_COSMETIC_FOLDERS[product.category];
    if (product.lineSlug !== "cosmeticos-pet" || !folder) continue;

    checked += 1;
    const file = decodeURI(new URL(item.imageLink).pathname);
    const name = product.slug.replace(`cosmeticos-pet-${folder}-`, "").replace(/-(5l|500ml)$/, "");
    // item 15 (08/12): a versão 800×800 do feed é feita a partir dessa mesma foto do tipo
    assert.ok(file.startsWith(`/products/cosmeticos-pet/${folder}/${name}/`) || file === `/feeds/meta/${product.slug}.jpg`, `${product.slug}: ${file}`);
  }

  assert.ok(checked >= 20, `itens conferidos: ${checked}`); // sem os 5 L, que só entram com foto do galão
  // o caso que estava trocado: shampoo com foto de condicionador
  const shampoo = items.find((item) => item.id === "cosmeticos-pet-shampoo-agressividade");
  assert.ok(decodeURI(shampoo.imageLink).includes("/cosmeticos-pet/shampoo/agressividade/") || shampoo.imageLink.endsWith("/feeds/meta/cosmeticos-pet-shampoo-agressividade.jpg"), shampoo.imageLink);
  assert.ok(feedImageFor(byId.get("cosmeticos-pet-shampoo-agressividade")).includes("/cosmeticos-pet/shampoo/agressividade/"), "fonte da versão 800×800 é a foto do shampoo");
});

test("feeds: id com até 50 caracteres (limite do Google); só os 11 longos mudam, de forma fixa; eventos usam o mesmo id", () => {
  const items = loadFeedItems();
  const ids = items.map((item) => item.id);

  assert.ok(ids.every((id) => id.length <= FEED_ID_MAX_LENGTH), ids.filter((id) => id.length > FEED_ID_MAX_LENGTH).join(", "));
  assert.equal(new Set(ids).size, ids.length, "ids únicos");
  assert.equal(Object.keys(FEED_SHORT_IDS).length, 13, "11 + 2 com Depress (01/01/2027)");

  // quem já passava fica igual; o id curto não pode colidir com outro slug
  const slugs = new Set(bioProducts.map((product) => product.slug));
  for (const [slug, short] of Object.entries(FEED_SHORT_IDS)) {
    assert.ok(slug.length > FEED_ID_MAX_LENGTH && short.length <= FEED_ID_MAX_LENGTH, slug);
    assert.ok(!slugs.has(short), `colide: ${short}`);
  }
  for (const product of bioProducts) if (product.slug.length <= FEED_ID_MAX_LENGTH) assert.equal(feedItemId(product.slug), product.slug);

  // o link do produto continua pelo slug (os 5 L estão fora do feed sem foto do galão: o item é montado aqui)
  const gallon = bioProducts.find((product) => product.slug === "cosmeticos-pet-condicionador-ansiedade-pelos-escuros-5l");
  const short = buildFeedItem(gallon, "https://x.com", () => "/p.jpg");
  assert.equal(short.id, "cosmeticos-pet-cond-ansiedade-pelos-escuros-5l");
  assert.ok(short.link.endsWith("/produto/cosmeticos-pet-condicionador-ansiedade-pelos-escuros-5l"), short.link);

  // eventos de anúncio usam o mesmo id do feed: Google = id do Merchant; Meta = código neutro do catálogo da Meta (meta.csv)
  const long = "cosmeticos-pet-condicionador-ansiedade-pelos-escuros-5l";
  const order = { orderId: "x", valueCents: 1000, items: [{ id: long, quantity: 1, priceCents: 1000 }] };
  const metaId = META_CONTENT_IDS[long];
  assert.equal(googlePurchaseEvent(order).params.items[0].item_id, FEED_SHORT_IDS[long]);
  assert.deepEqual(metaPurchaseEvent(order).params.content_ids, [metaId]);
  assert.deepEqual(metaAddToCartEvent(long).params.content_ids, [metaId]);
  assert.deepEqual(metaViewContentEvent({ slug: long, priceCents: null }).params.content_ids, [metaId]);
  assert.deepEqual(metaInitiateCheckoutEvent({ valueCents: 1000, items: [{ slug: long, qty: 1 }] }).params.content_ids, [metaId]);
  assert.equal(short.metaId, metaId);
});

test("políticas de cookies e de privacidade citam Google e Meta, o consentimento e o que é enviado", () => {
  for (const file of ["src/app/cookies/page.tsx", "src/app/privacidade/page.tsx"]) {
    const page = read(file);
    assert.ok(page.includes('data-testid="google-meta-politica"'), file);
    for (const part of ["Google tag", "Consent Mode v2", "Pixel da Meta", "negados", "nem é carregado", "e-mail e o telefone informados no pedido", "hash SHA-256", "art. 7º, I, da LGPD", "art. 33 da LGPD", "art. 18 da LGPD", "Se você não aceitar ou retirar o consentimento", "Configurar cookies", "16 de novembro de 2026"]) assert.ok(page.includes(part), `${file}: ${part}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Privacidade do pixel da Meta (05/11, aprovado pelo Luis): código neutro BF0001..., produto sensível nunca identificado, página de
// produto sensível sem evento, sem content_name/content_category, sem leitura automática; Google, oppref e GPT10 intocados.
// ---------------------------------------------------------------------------------------------------------------------------------

const SENSITIVE = "adulto-floral-em-gotas-panico";
const NORMAL = "adulto-floral-em-gotas-sono";

test("Meta: código neutro e fixo para TODOS os produtos (BF0001...), sem repetir, sem texto do produto; o catálogo da Meta usa o mesmo id", () => {
  const codes = bioProducts.map((product) => META_CONTENT_IDS[product.slug]);
  assert.ok(codes.every((code) => /^BF\d{4}$/.test(code)), "todo produto tem código BF0000");
  assert.equal(new Set(codes).size, codes.length, "sem repetir");
  assert.equal(Object.keys(META_CONTENT_IDS).length, bioProducts.length, "nenhum código sobrando");
  // fixos: o catálogo e os públicos da Meta dependem disso
  assert.equal(META_CONTENT_IDS[bioProducts[0].slug], "BF0001");
  assert.equal(META_CONTENT_IDS["pet-snack-floral-lambedura"], "BF0250");
  assert.equal(metaContentId(NORMAL), META_CONTENT_IDS[NORMAL]);
  assert.equal(metaContentId("nao-existe"), null);

  const items = loadFeedItems();
  assert.ok(items.every((item) => /^BF\d{4}$/.test(item.metaId)), "meta.csv só com código neutro");
  const [, ...rows] = renderMetaFeedCsv(items).trim().split("\n");
  assert.ok(rows.every((row, i) => row.startsWith(`${items[i].metaId},`)), "1ª coluna do meta.csv = código neutro");
  // o Google Merchant continua com o id de sempre
  assert.ok(renderGoogleFeedXml(items, "https://www.bioflorais.com.br").includes(`<g:id>${feedItemId(NORMAL)}</g:id>`));
});

test("Meta: lista de sensíveis = a MESMA dos feeds (FEED_AD_EXCLUDED_SLUGS); página de produto sensível sem nenhum evento; isPixelPath intocado", () => {
  for (const product of bioProducts) {
    assert.equal(isMetaSensitiveProductSlug(product.slug), FEED_AD_EXCLUDED_SLUGS.some((pattern) => pattern.test(product.slug)), product.slug);
  }

  assert.equal(productSlugFromPath(`/produto/${SENSITIVE}`), SENSITIVE);
  assert.equal(productSlugFromPath("/linha/adulto"), null);
  assert.equal(isMetaPixelPath(`/produto/${SENSITIVE}`), false);
  assert.equal(isMetaPixelPath(`/produto/${SENSITIVE}/`), false);
  assert.equal(isMetaPixelPath(`/produto/${SENSITIVE}?oppref=abc`), false);
  assert.equal(isMetaPixelPath(`/produto/${NORMAL}`), true);
  for (const path of ["/", "/linha/adulto", "/carrinho", "/checkout", "/para/pet-sozinho", "/quiz"]) assert.equal(isMetaPixelPath(path), true, path);
  for (const path of ["/admin", "/api/x"]) assert.equal(isMetaPixelPath(path), false, path);

  // isPixelPath (ChatGPT Ads, oppref, GPT10, Image Tag) continua liberando a página sensível: só a Meta sai dela
  assert.equal(isPixelPath(`/produto/${SENSITIVE}`), true);
  assert.ok(!read("src/lib/ads-tag.ts").includes("meta-privacy"), "ads-tag.ts não depende da privacidade da Meta");

  assert.deepEqual(metaAllowedProductSlugs([NORMAL, SENSITIVE, "nao-existe", null]), [NORMAL]);
});

test("Meta: ViewContent/AddToCart de produto sensível não existem; InitiateCheckout/Purchase com valor, moeda e quantidade total, sem os sensíveis", () => {
  assert.equal(metaViewContentEvent({ slug: SENSITIVE, priceCents: 3590 }), null);
  assert.equal(metaAddToCartEvent(SENSITIVE), null);
  assert.equal(metaAddToCartEvent("nao-existe"), null);

  const ic = metaInitiateCheckoutEvent({ valueCents: 10770, items: [{ slug: NORMAL, qty: 2 }, { slug: SENSITIVE, qty: 1 }] });
  assert.deepEqual(ic.params, { value: 107.7, currency: "BRL", content_type: "product", content_ids: [META_CONTENT_IDS[NORMAL]], num_items: 3 });

  const onlySensitive = metaInitiateCheckoutEvent({ valueCents: 3590, items: [{ slug: SENSITIVE, qty: 1 }] });
  assert.deepEqual(onlySensitive.params, { value: 35.9, currency: "BRL", num_items: 1 }, "sem content_ids nem content_type");

  const purchase = metaPurchaseEvent({ orderId: "pedido-1", valueCents: 10340, items: [{ id: NORMAL, quantity: 2, priceCents: 3590 }, { id: SENSITIVE, quantity: 1, priceCents: 3590 }] });
  assert.deepEqual(purchase.params, {
    value: 103.4,
    currency: "BRL",
    segment: "b2c",
    content_type: "product",
    content_ids: [META_CONTENT_IDS[NORMAL]],
    contents: [{ id: META_CONTENT_IDS[NORMAL], quantity: 2, item_price: 35.9 }],
    num_items: 3,
  });
  assert.equal(purchase.eventId, "pedido-1", "deduplicação mantida");
  assert.deepEqual(metaPurchaseEvent({ orderId: "p2", valueCents: 3590, items: [{ id: SENSITIVE, quantity: 1, priceCents: 3590 }] }).params, { value: 35.9, currency: "BRL", segment: "b2c", num_items: 1 });

  // nenhum evento leva slug, nome, categoria ou dado pessoal
  const all = JSON.stringify([ic, onlySensitive, purchase, metaViewContentEvent({ slug: NORMAL, priceCents: 3590 }), metaAddToCartEvent(NORMAL)]);
  assert.ok(!/content_name|content_category|floral|sono|panico|@|cpf|email|phone|telefone|nome|endere|cep|quiz|search/i.test(all), all);

  // o Google continua igual (id do Merchant, todos os itens)
  const google = googlePurchaseEvent({ orderId: "p3", valueCents: 7180, items: [{ id: NORMAL, quantity: 1, priceCents: 3590 }, { id: SENSITIVE, quantity: 1, priceCents: 3590 }] });
  assert.deepEqual(google.params.items.map((item) => item.item_id), [feedItemId(NORMAL), feedItemId(SENSITIVE)]);
});

test("Meta (fiação): sem content_name no código; pixel sem leitura automática e sem PageView automático; PageView e todo evento bloqueados na página sensível; aceite preservado", () => {
  for (const file of ["src/lib/measurement.ts", "src/lib/measurement-client.ts", "src/components/measurement/MetaPixel.tsx", "src/components/measurement/ViewContentEvent.tsx", "src/components/measurement/PurchaseMeasurement.tsx", "src/components/cart/CartProvider.tsx", "src/app/checkout/page.tsx"]) {
    const src = read(file);
    assert.ok(!src.includes("content_name") && !src.includes("content_category"), file);
  }

  const client = read("src/lib/measurement-client.ts");
  assert.ok(client.includes('window.fbq("set", "autoConfig", false, pixelId);'), "autoConfig desligado");
  assert.ok(client.indexOf('"autoConfig", false') < client.indexOf('window.fbq("init", pixelId)'), "antes do init");
  assert.ok(client.includes("disablePushState = true"), "sem PageView automático nas trocas de página");
  assert.ok(client.includes("if (!isMetaPixelPath(window.location.pathname)) return false;"), "nenhum evento na página sensível");
  assert.ok(client.includes("!marketingAllowed()"), "aceite de marketing continua obrigatório");

  const pixel = read("src/components/measurement/MetaPixel.tsx");
  assert.ok(pixel.includes('if (isMetaPixelPath(pathRef.current)) trackMeta("PageView", {});'), "PageView da 1ª página");
  assert.ok(pixel.includes('isMetaPixelPath(pathname)) trackMeta("PageView", {});'), "PageView nas trocas de página, menos a sensível");
  assert.ok(pixel.includes("consent && isPixelPath(pathRef.current)"), "instala nas mesmas páginas de antes (depois do aceite)");

  assert.ok(read("src/components/cart/CartProvider.tsx").includes("if (event) trackMetaWithServer(event.name, event.params);"), "AddToCart pelo pixel + servidor (16/11)");
  assert.ok(read("src/components/measurement/ViewContentEvent.tsx").includes("metaViewContentEvent({ slug, priceCents })"));
  assert.ok(read("src/app/produto/[slug]/page.tsx").includes("<ViewContentEvent slug={shown.slug} name={shown.name} priceCents={shown.priceCents} />"));
});
