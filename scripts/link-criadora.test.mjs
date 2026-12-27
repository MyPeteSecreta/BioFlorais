/*
 * Link da criadora (27/12): ?cupom=CODIGO guarda o código e o checkout aplica sozinho pela validação de sempre.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  CREATOR_LINK_DAYS,
  CREATOR_LINK_STORAGE_KEY,
  captureCreatorLink,
  clearCreatorLink,
  creatorCodeFromParam,
  markCreatorLinkRemoved,
  readCreatorLink,
  shouldAutoApplyCreatorLink,
} from "../src/lib/partners/creator-link.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

function memory() {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

const NOW = new Date("2026-12-27T12:00:00Z");
const day = (n) => new Date(NOW.getTime() + n * 24 * 60 * 60 * 1000);
const base = { cartHasItems: true, hasPartnerCoupon: false, partnerFieldTyped: false, hasStoreCredit: false };

test("código do link: maiúsculas, 3 a 30 caracteres; VOLTA- e CRED ficam de fora", () => {
  assert.equal(creatorCodeFromParam(" ana10 "), "ANA10");
  assert.equal(creatorCodeFromParam("MARI_BIO-2"), "MARI_BIO-2");
  assert.equal(creatorCodeFromParam("ab"), null);
  assert.equal(creatorCodeFromParam("a".repeat(31)), null);
  assert.equal(creatorCodeFromParam("ANA 10"), null);
  assert.equal(creatorCodeFromParam("<script>"), null);
  assert.equal(creatorCodeFromParam("VOLTA-ABC123"), null);
  assert.equal(creatorCodeFromParam("CRED12345"), null);
  assert.equal(creatorCodeFromParam(null), null);
});

test("captura ?cupom= e guarda com data; sem parâmetro não mexe no que já está guardado", () => {
  const s = memory();
  assert.equal(captureCreatorLink(s, "?utm_source=ig&cupom=ana10", NOW), "ANA10");
  assert.deepEqual(readCreatorLink(s, NOW), { code: "ANA10", at: NOW.toISOString(), removed: false });
  assert.equal(captureCreatorLink(s, "?utm_source=ig", day(1)), null);
  assert.equal(readCreatorLink(s, day(1)).code, "ANA10");
});

test("link novo de outra criadora troca o código (vale o último aberto) e volta a aplicar", () => {
  const s = memory();
  captureCreatorLink(s, "?cupom=ANA10", NOW);
  markCreatorLinkRemoved(s, "ANA10", NOW);
  captureCreatorLink(s, "?cupom=BIA20", day(2));
  assert.deepEqual(readCreatorLink(s, day(2)), { code: "BIA20", at: day(2).toISOString(), removed: false });
});

test(`prazo: vale ${CREATOR_LINK_DAYS} dias; depois é apagado`, () => {
  const s = memory();
  captureCreatorLink(s, "?cupom=ANA10", NOW);
  assert.equal(readCreatorLink(s, day(CREATOR_LINK_DAYS)).code, "ANA10");
  assert.equal(readCreatorLink(s, day(CREATOR_LINK_DAYS + 1)), null);
  assert.equal(s.data.has(CREATOR_LINK_STORAGE_KEY), false);
});

test("dado estragado ou sem armazenamento: nada quebra", () => {
  const s = memory();
  s.setItem(CREATOR_LINK_STORAGE_KEY, "{nao-e-json");
  assert.equal(readCreatorLink(s, NOW), null);
  s.setItem(CREATOR_LINK_STORAGE_KEY, JSON.stringify({ code: "VOLTA-ABC123", at: NOW.toISOString() }));
  assert.equal(readCreatorLink(s, NOW), null);
  assert.equal(captureCreatorLink(null, "?cupom=ANA10", NOW), null);
  assert.equal(readCreatorLink(undefined, NOW), null);
  const broken = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); }, removeItem: () => { throw new Error("x"); } };
  assert.equal(captureCreatorLink(broken, "?cupom=ANA10", NOW), null);
  assert.equal(readCreatorLink(broken, NOW), null);
  clearCreatorLink(broken);
  markCreatorLinkRemoved(broken, "ANA10", NOW);
});

test("aplica sozinho só sem cupom de parceira (aplicado ou digitado), sem saldo CRED, com sacola e sem remoção", () => {
  const state = { code: "ANA10", at: NOW.toISOString(), removed: false };
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state }), true);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state: null }), false);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state, hasPartnerCoupon: true }), false);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state, partnerFieldTyped: true }), false);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state, hasStoreCredit: true }), false);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state, cartHasItems: false }), false);
  assert.equal(shouldAutoApplyCreatorLink({ ...base, state: { ...state, removed: true } }), false);
});

test("a cliente removeu: não volta sozinho; remover outro código não mexe", () => {
  const s = memory();
  captureCreatorLink(s, "?cupom=ANA10", NOW);
  markCreatorLinkRemoved(s, "BIA20", NOW);
  assert.equal(readCreatorLink(s, NOW).removed, false);
  markCreatorLinkRemoved(s, "ana10", NOW);
  assert.equal(readCreatorLink(s, NOW).removed, true);
});

test("ligações: layout captura; checkout aplica pela mesma validação, esquece o inválido e respeita a remoção", () => {
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /import CreatorLinkCatcher from "@\/components\/partners\/CreatorLinkCatcher"/);
  assert.match(layout, /<CreatorLinkCatcher \/>/);

  const checkout = read("src/app/checkout/page.tsx");
  const block = checkout.slice(checkout.indexOf("const creatorLinkTried"), checkout.indexOf("// Meta InitiateCheckout"));
  assert.ok(block.length > 0);
  assert.match(block, /validatePartnerCouponUi\(code, partnerBaseOf\(quote, appliedCoupon\)\)/);
  assert.match(block, /clearCreatorLink\(window\.localStorage\)/);
  assert.match(block, /current \?\? validation/);
  assert.doesNotMatch(block, /setPartnerCouponError/);
  assert.match(checkout, /markCreatorLinkRemoved\(window\.localStorage, appliedPartnerCoupon\.code\)/);
  // O link "Retomar com desconto" (VOLTA-) continua igual.
  assert.match(checkout, /\/\^VOLTA-\[A-Z0-9\]\{6\}\$\/\.test/);
});
