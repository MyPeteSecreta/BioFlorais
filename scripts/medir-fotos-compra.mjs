/*
 * Mede, sem build, quanto pesa a foto que a sacola/checkout mostra de cada produto: a ORIGINAL
 * (o que ia antes) e a REDUZIDA que o redutor do Next entrega para a miniatura (FotoLeve, GER-2618).
 * Lê as fotos do git (funciona com a pasta public fora pelo sparse-checkout) e reduz com o sharp,
 * do mesmo jeito do Next: largura da lista do Next (1x e 2x da caixa), WebP, qualidade 75.
 * Uso: node --import ./scripts/register-ts-paths.mjs scripts/medir-fotos-compra.mjs [ref]
 * Só leitura: não grava nada.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const ref = process.argv[2] ?? "HEAD";
const repo = process.cwd();
const publicDir = path.join(repo, "public");

// Árvore da public no git: o código das fotos lê pastas; respondemos pelo git.
const files = execFileSync("git", ["ls-tree", "-r", "--name-only", ref, "public/"], { maxBuffer: 1 << 26 }).toString().split("\n").filter(Boolean);
const dirs = new Map();
for (const file of files) {
  let p = path.join(repo, file);
  let child = path.basename(p), isFile = true;
  for (let dir = path.dirname(p); dir.startsWith(publicDir); dir = path.dirname(dir)) {
    if (!dirs.has(dir)) dirs.set(dir, new Map());
    dirs.get(dir).set(child, isFile);
    child = path.basename(dir); isFile = false;
    if (dir === publicDir) break;
  }
}
const realExists = fs.existsSync, realReaddir = fs.readdirSync;
fs.existsSync = (p) => (String(p).startsWith(publicDir) ? dirs.has(path.normalize(String(p))) || [...(dirs.get(path.dirname(path.normalize(String(p)))) ?? new Map()).keys()].includes(path.basename(String(p))) : realExists(p));
fs.readdirSync = (p, opts) => {
  const d = dirs.get(path.normalize(String(p)));
  if (!d) return realReaddir(p, opts);
  return [...d].map(([name, isFile]) => (opts?.withFileTypes ? { name, isFile: () => isFile, isDirectory: () => !isFile } : name));
};

const { bioProducts } = await import("@/lib/catalog/bio-products");
const { getProductMainImage } = await import("@/lib/catalog/product-images.server");

const NEXT_SIZES = [16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];
const pick = (px) => NEXT_SIZES.find((w) => w >= px) ?? 3840;
const blob = (p) => execFileSync("git", ["show", `${ref}:public${p}`], { maxBuffer: 1 << 28 });
const kb = (n) => Math.round(n / 1024);

// Caixa da miniatura no celular, 2x (o pior caso comum): checkout 56 px, sacola 112, "Leve 2" 64.
const BOX = { checkout: 56, sacola: 112, dois: 64 };
const rows = [];
for (const product of bioProducts) {
  const image = getProductMainImage(product);
  if (!image || !image.startsWith("/products/")) continue;
  const original = blob(image);
  const out = {};
  for (const [k, px] of Object.entries(BOX)) {
    const w = pick(px * 2);
    const buf = await sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    out[k] = { w, bytes: buf.length };
  }
  rows.push({ slug: product.slug, line: product.lineSlug, image, original: original.length, ...out });
}

const adult = rows.filter((r) => r.line === "adulto");
const sum = (list, f) => list.reduce((a, r) => a + f(r), 0);
console.log("slug | linha | foto | original KB | checkout (w) KB | sacola (w) KB | Leve 2 (w) KB");
for (const r of rows) console.log(`${r.slug} | ${r.line} | ${r.image} | ${kb(r.original)} | ${kb(r.checkout.bytes)} (${r.checkout.w}) | ${kb(r.sacola.bytes)} (${r.sacola.w}) | ${kb(r.dois.bytes)} (${r.dois.w})`);
console.log(`\nprodutos com foto: ${rows.length}; florais adultos: ${adult.length}; adultos acima de 1 MB: ${adult.filter((r) => r.original > 1 << 20).length}`);
console.log(`adulto, media original: ${kb(sum(adult, (r) => r.original) / adult.length)} KB; media checkout: ${(sum(adult, (r) => r.checkout.bytes) / adult.length / 1024).toFixed(1)} KB; media sacola: ${(sum(adult, (r) => r.sacola.bytes) / adult.length / 1024).toFixed(1)} KB`);
console.log(`maior original adulto: ${kb(Math.max(...adult.map((r) => r.original)))} KB`);
