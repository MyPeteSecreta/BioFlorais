/*
 * #92 (01/01): a loja é só clara. No iPhone em modo escuro, o globals.css trocava --background/--foreground
 * (fundo preto, texto #ededed) e os cartões brancos das amostras, sacola e checkout ficavam com letra apagada.
 * Prova que o modo claro não muda (mesmas cores) e que nada mais depende do modo escuro.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = new URL("../", import.meta.url);
const css = fs.readFileSync(new URL("src/app/globals.css", root), "utf8");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}
const files = walk(new URL("src", root).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

test("modo claro igual ao de antes: fundo #ffffff e texto #171717 no :root e no body", () => {
  const rootBlock = css.match(/:root\s*\{([^}]*)\}/)[1];
  assert.match(rootBlock, /--background:\s*#ffffff;/);
  assert.match(rootBlock, /--foreground:\s*#171717;/);
  assert.match(css, /body\s*\{[^}]*background:\s*var\(--background\);[^}]*color:\s*var\(--foreground\);/);
});

test("a loja declara color-scheme: light (campos e barras do navegador ficam claros)", () => {
  assert.match(css.match(/:root\s*\{([^}]*)\}/)[1], /color-scheme:\s*light;/);
});

test("nenhuma página de compra, B2B ou admin depende do modo escuro", () => {
  assert.ok(files.length > 100, "achou os arquivos do site");
  const dark = files.filter((file) => {
    const text = fs.readFileSync(file, "utf8");
    return /prefers-color-scheme:\s*dark/.test(text) || /(^|[\s"'`])dark:[a-z]/.test(text);
  });
  assert.deepEqual(dark, []);
  const unchanged = files.filter((file) => /color-scheme:\s*dark|colorScheme:\s*["']dark/.test(fs.readFileSync(file, "utf8")));
  assert.deepEqual(unchanged, []);
});
