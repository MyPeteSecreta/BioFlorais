/*
 * #92 (01/01, Luis no iPhone): fotos nas linhas e nos itens das amostras (a mesma foto da sacola e do checkout,
 * miniatura leve e adiada), link para as amostras das outras marcas e texto novo da entrada. Preço, limite,
 * frete e pagamento não mudam.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const screen = read("src/components/samples/SampleStore.tsx");
const page = read("src/app/amostras-criadora/page.tsx");
const entry = read("src/components/samples/SampleEntry.tsx");
const api = read("src/app/api/catalog/images/route.ts");

test("foto: a página usa a mesma fonte da sacola (getProductMainImage, só /products/)", () => {
  assert.match(api, /getProductMainImage\(product\)/);
  assert.match(api, /image\.startsWith\("\/products\/"\)/);
  assert.match(page, /getProductMainImage\(product\)/);
  assert.match(page, /image && image\.startsWith\("\/products\/"\) \? image : null/);
  assert.match(page, /image: sampleProductImage\(product\.slug\)/);
});

test("foto: quase todo o catálogo tem foto real por esse caminho", async () => {
  const { bioProducts } = await import("../src/lib/catalog/bio-products.ts");
  const { getProductMainImage } = await import("../src/lib/catalog/product-images.server.ts");
  const withPhoto = bioProducts.filter((product) => (getProductMainImage(product) ?? "").startsWith("/products/"));
  assert.ok(withPhoto.length >= bioProducts.length - 3, `${withPhoto.length} de ${bioProducts.length}`);
  for (const product of withPhoto.slice(0, 40)) assert.ok(fs.existsSync(new URL(`../public${getProductMainImage(product)}`, import.meta.url)), product.slug);
});

test("miniatura leve e adiada, na linha e em cada item", () => {
  assert.match(screen, /import Image from "next\/image";/);
  assert.match(screen, /<Image src=\{src\} alt="" width=\{size\} height=\{size\} sizes=\{`\$\{size\}px`\} loading="lazy"/);
  assert.match(screen, /<Thumb src=\{photo\} size=\{56\} \/>/);
  assert.match(screen, /<Thumb src=\{product\.image\} size=\{64\} \/>/);
  assert.deepEqual(screen.match(/<img [^>]*/g), ["<img src={pix.qrImageUrl} alt=\"QR Code Pix\" className=\"mx-auto h-56 w-56\" /"], "só o QR do Pix (pagamento intocado); produto sempre em miniatura");
});

test("outras marcas: link da Academia em nova aba, no resumo e depois do pedido pago", () => {
  assert.match(screen, /const OTHER_BRANDS_URL = "https:\/\/academia\.angelblanc\.com\/suas-amostras";/);
  assert.match(screen, /target="_blank" rel="noopener noreferrer"/);
  assert.match(screen, /Quer amostras das outras marcas\?<\/a>\{" "\}\s*Cada marca é um pedido separado\. Termine este primeiro e depois escolha outra na Academia\./);
  assert.equal(screen.match(/<OtherBrands \/>/g).length, 2);
  assert.ok(screen.indexOf("Quer ver as outras linhas?") < screen.lastIndexOf("<OtherBrands />"), "abaixo das outras linhas");
});

test("entrada: texto novo e a segurança do passe igual", () => {
  assert.match(entry, /Este acesso é só seu e vale por 24 horas\. Depois, é só entrar de novo pela Academia\./);
  assert.doesNotMatch(entry, /funciona uma vez só/);
});

test("nada de preço, limite, frete ou pagamento mudou", () => {
  assert.match(screen, /disabled=\{chosen >= 1 \|\| already \|\| left\(section, product\) < 1\}/);
  assert.match(screen, /post\("\/api\/amostras-criadora\/quote", \{ items, cep: form\.cep, state: form\.state, cpf: form\.cpf \}\)/);
  assert.match(screen, /post\("\/api\/amostras-criadora\/orders"/);
});
