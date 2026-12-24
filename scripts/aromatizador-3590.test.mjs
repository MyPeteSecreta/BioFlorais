/*
 * AROMATIZADORES Home Care 240 ml: B2C R$ 29,90 -> R$ 35,90 (24/12/2026, opção A).
 * O cliente do site paga 35,90 (catálogo; banco depois do SQL); o LOJISTA continua no preço de hoje,
 * com o banco em 2990 (antes do SQL) ou em 3590 (depois): oferta, mostruário, displays,
 * PDF, cotação e admin usam a mesma função com o slug.
 * Rodar: node --import ./scripts/register-ts-paths.mjs --test scripts/aromatizador-3590.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pricing = await import("../src/lib/b2b/pricing.ts");
const showcase = await import("../src/lib/b2b/showcase.ts");
const { bioProducts } = await import("../src/lib/catalog/bio-products.ts");
const feeds = await import("../src/lib/feeds/products.ts");

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const AROMAS = [
  "home-care-aromatizador-spray-bem-estar",
  "home-care-aromatizador-spray-harmonia",
  "home-care-aromatizador-spray-limpeza-e-protecao",
  "home-care-aromatizador-spray-reequilibrio-do-ambiente",
  "home-care-aromatizador-spray-serenidade",
];
const BANCO = [2990, 3590]; // antes e depois do SQL
const CATEGORIAS = [
  { nome: "Aromatizador Spray", lojista: 1690 }, // categoria do código: 55% de 29,90 -> 16,90
  { nome: "Floral de Ambiente", lojista: 1990 }, // se o banco tiver categoria floral: fixo 19,90
];

test("site: os 5 aromatizadores custam R$ 35,90 no catálogo (vitrine e página)", () => {
  for (const slug of AROMAS) {
    const product = bioProducts.find((item) => item.slug === slug);
    assert.ok(product, slug);
    assert.equal(product.priceCents, 3590, slug);
    assert.equal(product.content, "240 ml", slug);
    // Home Care está fora dos feeds Google/Meta hoje; se entrar, sai com este preço do catálogo.
    assert.equal(feeds.feedPrice(product.priceCents), "35.90 BRL", slug);
  }
});

test("só os 5 aromatizadores subiram: os outros Home Care seguem em R$ 29,90", () => {
  const outros = bioProducts.filter((item) => item.lineSlug === "home-care" && !AROMAS.includes(item.slug) && item.priceCents === 2990);
  assert.ok(outros.length > 0, "os demais itens Home Care de 29,90 continuam");
  assert.deepEqual(Object.keys(pricing.B2B_FROZEN_BASE_B2C_PRICE_CENTS).sort(), [...AROMAS].sort());
});

test("lojista: mesmo preço com o banco em 2990 e em 3590, nas 2 categorias possíveis", () => {
  for (const slug of AROMAS) {
    for (const categoria of CATEGORIAS) {
      for (const banco of BANCO) {
        assert.equal(pricing.resolveB2BUnitPriceCents(banco, categoria.nome, slug), categoria.lojista, `${slug} ${categoria.nome} banco ${banco}`);
      }
    }
  }
});

test("a trava não vaza: outro produto de R$ 35,90 segue 55% (R$ 19,90) e o de 29,90 segue R$ 16,90", () => {
  assert.equal(pricing.resolveB2BUnitPriceCents(3590, "Aromatizador Spray", "home-care-sabonete-liquido-alegria"), 1990);
  assert.equal(pricing.resolveB2BUnitPriceCents(2990, "Aromatizador Spray", "home-care-sabonete-liquido-alegria"), 1690);
  assert.equal(pricing.resolveB2BUnitPriceCents(3590, "Aromatizador Spray", null), 1990);
  assert.equal(pricing.b2bBaseB2CPriceCents(3590, "outro-produto"), 3590);
});

test("mostruário: preço igual com o banco em 2990 e em 3590 (% e preço fixo do grupo)", () => {
  const group = (extra = {}) => ({
    id: "g1",
    name: "Home Care",
    lineSlugs: ["home-care"],
    categories: [],
    nameIncludes: [],
    nameExcludes: [],
    limitQty: 10,
    perLine: false,
    lowestVolumeOnly: false,
    active: true,
    sortOrder: 1,
    windowDays: null,
    fixedPriceCents: null,
    highlight: false,
    ...extra,
  });

  for (const categoria of CATEGORIAS) {
    const precos = BANCO.map((banco) => {
      const candidates = AROMAS.map((slug, index) => ({
        id: `p${index}`,
        slug,
        name: slug,
        category: categoria.nome,
        lineSlug: "home-care",
        content: "240 ml",
        b2cPriceCents: banco,
      }));
      const catalog = showcase.buildShowcaseCatalog([group()], candidates, 15);
      const fixo = showcase.buildShowcaseCatalog([group({ fixedPriceCents: 990 })], candidates, 15);
      return { pct: [...catalog.values()].map((entry) => entry.priceCents), fixo: [...fixo.values()].map((entry) => entry.priceCents) };
    });

    assert.deepEqual(precos[0], precos[1], categoria.nome);
    assert.deepEqual(precos[0].pct, AROMAS.map(() => 490), "15% de 29,90 -> 4,90 (hoje)");
    assert.deepEqual(precos[0].fixo, AROMAS.map(() => 990));
  }

  // Sem a trava (outro slug), 35,90 daria 5,90: prova de que a trava é que segura o preço.
  assert.equal(showcase.showcasePriceCents(3590, 15, "outro-produto"), 590);
  assert.equal(showcase.showcasePriceCents(3590, 15, AROMAS[0]), 490);
});

test("toda conta de preço do lojista passa o slug (oferta, PDF, displays, cotação, admin, mostruário)", () => {
  const chamadas = [
    ["src/app/api/b2b/orders/quote/route.ts", 1],
    ["src/app/b2b/oferta/[token]/linha/[slug]/page.tsx", 1],
    ["src/app/b2b/oferta/[token]/pdf/route.ts", 2],
    ["src/components/admin/b2b/SpecialPricesTab.tsx", 2],
    ["src/lib/b2b/displays-server.ts", 1],
    ["src/lib/b2b/offer-builder.ts", 1],
    ["src/lib/b2b/quote.ts", 2],
  ];

  for (const [file, total] of chamadas) {
    const source = read(file);
    const calls = source.match(/resolveB2BUnitPriceCents\(([^()]*)\)/g) ?? [];
    assert.equal(calls.length, total, file);
    for (const call of calls) assert.match(call, /,[^,]+,\s*[\w.]*slug\s*\)$/, `${file}: ${call}`);
  }

  assert.match(read("src/lib/b2b/offer-builder.ts"), /slug: products\.slug, priceCents: products\.priceCents/);
  assert.match(read("src/lib/b2b/showcase.ts"), /showcasePriceCents\(product\.b2cPriceCents, percent, product\.slug\)/);
  assert.match(read("src/app/api/admin/b2b/products/route.ts"), /slug: products\.slug/);
});
