// Título e descrição de busca dos adultos prioritários (Mestre, 26/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCT_SEARCH_META, PRODUCT_SALES_SEO, productSearchMeta } from "@/lib/seo/sales-pages";
import { ADULT_DUO_ONLY_ANCHORS_V42 } from "@/lib/commerce/combos-v42";
import { getProduct } from "@/lib/catalog/bio-products";

const PROMISE = /\b(calmante|cura|curar|trata\b|tratamento|alivia|combate|elimina|garant|eficaz|emagre|ins[oô]nia|depress)/i;

test("os 8 prioritários têm título e descrição próprios, no tamanho, com 31 ml e sem álcool, sem promessa nem preço", () => {
  assert.deepEqual(Object.keys(PRODUCT_SEARCH_META).sort(), Object.keys(ADULT_DUO_ONLY_ANCHORS_V42).sort());
  for (const [slug, meta] of Object.entries(PRODUCT_SEARCH_META)) {
    const product = getProduct(slug);
    assert.equal(product.content, "31 ml");
    assert.ok(meta.title.includes(product.name.split(" — ")[0]), slug);
    assert.ok(meta.title.length <= 60 && meta.description.length <= 155, `${slug} ${meta.title.length}/${meta.description.length}`);
    assert.match(meta.description, /sem álcool, 31 ml/);
    assert.ok(!PROMISE.test(meta.title + meta.description), slug);
    assert.ok(!/R\$|%/.test(meta.title + meta.description));
  }
  assert.equal(productSearchMeta("adulto-floral-em-gotas-sensacao-de-ansiedade").title, PRODUCT_SALES_SEO["adulto-floral-em-gotas-sensacao-de-ansiedade"].title, "Sensação de Ansiedade não muda");
  assert.equal(productSearchMeta("adulto-floral-em-gotas-autoestima"), null);
});
