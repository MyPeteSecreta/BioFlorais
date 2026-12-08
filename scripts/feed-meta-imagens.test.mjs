/*
 * Catálogo da Meta (Luis, 16/11): toda imagem do meta.csv tem pelo menos 500×500 (as menores usam a versão 800×800 gerada só
 * para o feed em public/feeds/meta/<slug>.jpg); o feed do Google e as fotos do site não mudam.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

import { loadFeedItems } from "../src/lib/feeds/items.server.ts";
import { bioProducts } from "../src/lib/catalog/bio-products.ts";

const localFile = (imageLink) => new URL(`../public${decodeURI(new URL(imageLink).pathname)}`, import.meta.url);

test("meta.csv: todas as imagens existem e têm pelo menos 500×500", async () => {
  const items = loadFeedItems({ forMeta: true });
  assert.ok(items.length >= 190, `itens: ${items.length}`);

  for (const item of items) {
    const file = localFile(item.imageLink);
    assert.ok(existsSync(file), item.imageLink);
    const meta = await sharp(fileURLToPath(file)).metadata();
    assert.ok(meta.width >= 500 && meta.height >= 500, `${item.metaId} ${meta.width}x${meta.height} ${item.imageLink}`);
  }
});

test("versões do feed: 800×800 quadradas, uma por produto existente; desde 08/12 (item 15) o Google usa as mesmas", async () => {
  const slugs = new Set(bioProducts.map((product) => product.slug));
  const files = readdirSync(new URL("../public/feeds/meta/", import.meta.url)).filter((name) => name.endsWith(".jpg"));
  assert.ok(files.length >= 55, `arquivos: ${files.length}`);

  for (const name of files) {
    assert.ok(slugs.has(name.replace(/\.jpg$/, "")), `sem produto: ${name}`);
    const meta = await sharp(fileURLToPath(new URL(`../public/feeds/meta/${name}`, import.meta.url))).metadata();
    assert.equal(`${meta.width}x${meta.height}`, "800x800", name);
  }

  const google = loadFeedItems();
  assert.equal(google.filter((item) => item.imageLink.includes("/feeds/meta/")).length, files.length, "Google usa as versões 800×800");
  const meta = loadFeedItems({ forMeta: true });
  assert.equal(meta.filter((item) => item.imageLink.includes("/feeds/meta/")).length, files.length);
  assert.deepEqual(meta.map((item) => item.metaId), google.map((item) => item.metaId), "mesmos itens nos dois feeds");
});

test("galão de 5 L nunca vai aos feeds com foto do frasco: só com foto própria em public/feeds/5l", () => {
  for (const options of [{}, { forMeta: true }]) {
    const gallons = loadFeedItems(options).filter((item) => /-5l$/.test(new URL(item.link).pathname));
    for (const item of gallons) assert.ok(new URL(item.imageLink).pathname.startsWith("/feeds/5l/"), item.imageLink);
  }
  const old = readdirSync(new URL("../public/feeds/meta/", import.meta.url)).filter((name) => name.endsWith("-5l.jpg"));
  assert.deepEqual(old, [], "as versões antigas (frasco de 500 ml) saíram");
  assert.ok(loadFeedItems({ forMeta: true }).some((item) => item.link.endsWith("/produto/cosmeticos-pet-shampoo-adestramento")), "o 500 ml continua");
});
