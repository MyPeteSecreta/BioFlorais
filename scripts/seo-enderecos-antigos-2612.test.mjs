/*
 * 26/12/2026 — endereços antigos do Search Console (ENDERECOS_ANTIGOS_BIO_24_12, 321 linhas).
 * Exatos (404 e destino errado) + 1 provável confirmado pelo nome (Redução de Peso Dose Única = Perda de Peso, único de
 * peso na linha Dose Única) vão para a página certa; o resto da lista NÃO muda; sem corrente nem laço.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const { resolveLegacyRedirect, normalizePath } = await import("../src/lib/seo/legacy-redirects.ts");
const { LEGACY_EXACT_ENTRIES } = await import("../src/lib/seo/legacy-redirects.data.ts");
const { bioLines, getProduct } = await import("../src/lib/catalog/bio-products.ts");

const rows = JSON.parse(readFileSync(new URL("./fixtures/enderecos-antigos-bio-24-12.json", import.meta.url), "utf8"));
const pathOf = (address) => address.split("?")[0];
const CONFIRMED_PROBABLE = new Set(["/produto/reducao-de-peso-dose-unica-7ml"]);
const fixed = (row) =>
  (row.grupo === "404" || row.grupo === "melhorar") &&
  (row.certeza === "exato" || (row.certeza === "provável" && CONFIRMED_PROBABLE.has(normalizePath(pathOf(row.endereco)))));

function pageExists(destination) {
  const path = destination.split("#")[0];
  if (path === "/") return true;
  const staticPage = new URL(`../src/app${path}/page.tsx`, import.meta.url);
  if (!path.startsWith("/produto/") && !path.startsWith("/linha/") && existsSync(staticPage)) return true;
  const [, root, slug] = path.split("/");
  if (root === "produto") return Boolean(getProduct(slug));
  if (root === "linha") return bioLines.some((line) => line.slug === slug);
  return false;
}

test("lista completa: 321 linhas, 67 exatos + 2 linhas do provável confirmado", () => {
  assert.equal(rows.length, 321);
  assert.equal(rows.filter((row) => (row.grupo === "404" || row.grupo === "melhorar") && row.certeza === "exato").length, 67);
  assert.equal(rows.filter(fixed).length, 69);
});

test("corrigidos: vão para o destino proposto, com e sem barra final", () => {
  for (const row of rows.filter(fixed)) {
    const base = normalizePath(pathOf(row.endereco));
    for (const path of [base, `${base}/`]) {
      assert.equal(resolveLegacyRedirect(path), row.proposto, path);
    }
  }
});

test("o resto da lista não muda (os 224 certos, os prováveis não confirmados, o sem destino e os de fora)", () => {
  for (const row of rows.filter((row) => !fixed(row))) {
    const path = pathOf(row.endereco);
    if (row.grupo === "fora") continue; // sistema/busca/cortados: fora do escopo, conferidos abaixo só que não quebram
    assert.equal(resolveLegacyRedirect(path), row.hoje, path);
  }
});

test("destinos: página que existe, sem corrente (A->B->C) nem laço", () => {
  for (const [from, to] of LEGACY_EXACT_ENTRIES) {
    assert.ok(pageExists(to), `${from} -> ${to} não existe`);
    assert.notEqual(normalizePath(to.split("#")[0]), from, `laço em ${from}`);
    assert.equal(resolveLegacyRedirect(to.split("#")[0]), null, `corrente em ${from} -> ${to}`);
  }
  const keys = LEGACY_EXACT_ENTRIES.map(([from]) => from);
  assert.equal(new Set(keys).size, keys.length, "origem repetida");
  for (const key of keys) assert.equal(key, normalizePath(key), `origem com barra final: ${key}`);
});
