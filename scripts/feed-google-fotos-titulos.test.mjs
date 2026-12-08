/*
 * Item 15 (08/12): o Google Merchant avisou foto menor que 500×500 (prazo 31/01/2027) e a Franquia achou títulos com o
 * tipo repetido ("Spray Spray Desembaraçante", "Finalizador Silicone Finalizador"). Mede TODAS as fotos do google.xml.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import sharp from "sharp";

import { loadFeedItems } from "../src/lib/feeds/items.server.ts";
import { feedTitle, typeAndName } from "../src/lib/feeds/products.ts";

test("google.xml: nenhuma foto menor que 500×500", async () => {
  const items = loadFeedItems();
  assert.ok(items.length >= 190, `itens: ${items.length}`);
  const small = [];
  for (const item of items) {
    const file = path.join(process.cwd(), "public", decodeURI(new URL(item.imageLink).pathname));
    const { width, height } = await sharp(file).metadata();
    if (width < 500 || height < 500) small.push(`${item.id} ${width}x${height}`);
  }
  assert.deepEqual(small, []);
});

test("títulos sem o tipo repetido", () => {
  assert.equal(typeAndName("Spray", "Spray Desembaraçante"), "Spray Desembaraçante");
  assert.equal(typeAndName("Finalizador", "Silicone Finalizador"), "Silicone Finalizador");
  assert.equal(typeAndName("Floral", "Ansiedade"), "Floral Ansiedade");
  assert.equal(typeAndName("Perfume Spray", "Filhotes"), "Perfume Spray Filhotes");
  assert.equal(
    feedTitle({ name: "Spray Desembaraçante", category: "Spray", lineSlug: "cosmeticos-pet", content: "250 ml" }).startsWith("Spray Desembaraçante ·"),
    true
  );
  const repeated = loadFeedItems().filter((item) => /^(\S+) \1\b/i.test(item.title) || /^Finalizador .*Finalizador/.test(item.title));
  assert.deepEqual(repeated.map((item) => item.title), []);
});
