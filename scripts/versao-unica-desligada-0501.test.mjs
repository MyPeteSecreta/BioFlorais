/*
 * Versão única da Bio (ACA-3071, ramo final/bio-0501 = c6b2cbe + cc78188). Prova que NADA liga sozinho:
 * sem as chaves (ACADEMIA_CONTRA_ABUSO, ACADEMIA_ITENS_POR_PRODUTO, CONTAGEM_FUNIL) e sem o SQL novo (64b e contagem do
 * funil), sacola, checkout, cartão, Pix e pedido seguem como no ar (69645d6). Molde: My Pet 1dd52c6.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

import { contraAbusoOn } from "../src/lib/partners/contra-abuso.ts";
import { itemsByProductOn } from "../src/lib/partners/order-items.ts";
import { funnelCountingOn, handleFunnelRequest } from "../src/lib/funnel-count.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const KEYS = ["ACADEMIA_CONTRA_ABUSO", "ACADEMIA_ITENS_POR_PRODUTO", "CONTAGEM_FUNIL"];
const NEW_SQL = /creator_sample_reviews|two_valid_profiles|site_funnel_counts/;

test("versão única: sem as chaves, as três peças novas ficam desligadas (só '1' liga)", () => {
  const before = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  try {
    for (const key of KEYS) delete process.env[key];
    assert.equal(contraAbusoOn(), false);
    assert.equal(itemsByProductOn(), false);
    assert.equal(funnelCountingOn(), false);
    for (const key of KEYS) process.env[key] = "sim";
    assert.equal(contraAbusoOn() || itemsByProductOn() || funnelCountingOn(), false, "valor diferente de '1' não liga");
  } finally {
    for (const key of KEYS) (before[key] === undefined ? delete process.env[key] : (process.env[key] = before[key]));
  }
});

test("versão única: contagem desligada responde 204 e não toca no banco (tabela nova pode nem existir)", async () => {
  let recorded = 0;
  const response = await handleFunnelRequest(
    new Request("https://bioflorais.com.br/api/funil", { method: "POST", body: JSON.stringify({ step: "sacola" }) }),
    { on: false, isBot: () => false, allow: () => true, record: async () => void recorded++, lists: { campaigns: [], contents: [], sensitiveProducts: [] }, ownHost: "bioflorais.com.br" }
  );
  assert.equal(response.status, 204);
  assert.equal(recorded, 0);
});

test("versão única: no pedido e no pago, compra própria e itens só existem atrás da chave", () => {
  const route = read("../src/app/api/orders/create/route.ts");
  assert.match(route, /contraAbusoOn\(\)\s*\?\s*await isSelfPurchase\(/, "compra própria só é lida com a chave");
  assert.match(route, /\.\.\.\(selfPurchase === null \? \{\} : \{ selfPurchase \}\)/, "sem a chave o pedido criado sai sem o campo");
  assert.equal((route.match(/isSelfPurchase\(/g) ?? []).length, 1);

  const paid = read("../src/lib/partners/confirm-paid.ts");
  assert.match(paid, /const items = itemsByProductOn\(\)\s*\?/);
  assert.match(paid, /if \(contraAbusoOn\(\)\) \{/);
  assert.match(paid, /\.\.\.\(items \? \{ items \} : \{\}\),\s*\n\s*\.\.\.\(selfPurchase === null \? \{\} : \{ selfPurchase \}\)/);
});

test("versão única: amostras só usam a coluna e a tabela novas com a chave", () => {
  const create = read("../src/lib/samples/create-order.ts");
  assert.match(create, /const extra = contraAbusoOn\(\);/);
  assert.match(create, /cpf\$\{extra \? ", two_valid_profiles" : ""\}/, "sem a chave o INSERT é o do ar");
  assert.match(read("../src/lib/samples/state.ts"), /const extra = contraAbusoOn\(\);/);
  assert.match(read("../src/lib/samples/checkout.ts"), /if \(contraAbusoOn\(\)\) \{/);
});

test("versão única: sacola, frete e checkout só chamam funnelStep, que não envia nada sem a chave", () => {
  const client = read("../src/lib/funnel-client.ts");
  assert.match(client, /let enabled = false;/);
  assert.match(client, /if \(!enabled \|\| typeof window === "undefined"/);
  for (const file of [
    "../src/components/cart/CartProvider.tsx",
    "../src/components/cart/CartShippingEstimate.tsx",
    "../src/app/checkout/page.tsx",
    "../src/components/product/ProductShippingEstimate.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /funnelStep\(/, file);
    assert.doesNotMatch(source, /fetch\(["'`]\/api\/funil/, `${file} não chama a contagem direto`);
  }
});

test("versão única: cartão, Pix e avisos de pagamento iguais ao ar (69645d6), sem chave nem SQL novo", () => {
  const changed = execFileSync("git", ["diff", "--name-only", "69645d6", "HEAD", "--", "src/lib/payments", "src/app/api/payments", "src/app/api/webhooks", "src/components/payments"], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  }).trim();
  assert.equal(changed, "", `arquivos de pagamento mudaram: ${changed}`);
  const webhook = read("../src/app/api/webhooks/mercadopago/route.ts");
  for (const key of KEYS) assert.doesNotMatch(webhook, new RegExp(key));
  assert.doesNotMatch(webhook, NEW_SQL);
});
