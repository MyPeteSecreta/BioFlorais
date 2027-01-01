// Aviso da sacola só com combo MAIOR (Luis, 01/01/2027, #120): acrescenta produto e aumenta o total; nunca a troca dos mesmos itens
// por menos; só combos que já existem; sem cupom e sem campanha. Cada sacola abaixo diz qual oferta cabe.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { biggerComboFor } from "@/lib/commerce/combo-upsell";
import { COMBOS_V42 } from "@/lib/commerce/combos-v42";
import { calculateSelectedOffers } from "@/lib/commerce/offers";
import { getProduct } from "@/lib/catalog/bio-products";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const FM = "pet-flormed-lambedura";
const DROPS = "pet-floral-em-gotas-lambedura-e-automutilacao";
const ANS = "adulto-floral-em-gotas-sensacao-de-ansiedade";
const RESCUE = "adulto-floral-em-gotas-rescue";
const SONO = "adulto-floral-em-gotas-sono";
const STRESS = "adulto-floral-em-gotas-stress";
const SERENIDADE = "home-care-aromatizador-spray-serenidade";
const item = (slug, qty = 1) => ({ productSlug: slug, qty, unitPriceCents: getProduct(slug).priceCents });
const offer = (code, productSlugs, qty = 1) => ({ id: [code, ...productSlugs].join(":"), code, productSlugs, qty });
const serverTotal = (items, offers) => {
  const r = calculateSelectedOffers(items.map((i) => ({ productSlug: i.productSlug, name: i.productSlug, category: null, qty: i.qty, unitPriceCents: i.unitPriceCents })), offers);
  return r.grossSubtotalCents - r.offerDiscountCents;
};

const CASES = [
  { nome: "Flormed + gotas da Lambedura soltos (a cliente montou o par): NÃO oferece a troca; oferece 2 Flormed Pet (+1 Flormed)", items: [item(FM), item(DROPS)], offers: [], code: "BIO_V42_FLORMED_DUPLA", add: [FM] },
  { nome: "só as gotas da Lambedura: Flormed Pet + floral em gotas (+ Flormed Lambedura)", items: [item(DROPS)], offers: [], code: "BIO_V42_FLORMED_FLORAL", add: [FM] },
  { nome: "só o Flormed Lambedura: Flormed Pet + floral em gotas (+ gotas da Lambedura)", items: [item(FM)], offers: [], code: "BIO_V42_FLORMED_FLORAL", add: [DROPS] },
  { nome: "combo Flormed + gotas já feito: nada (não existe combo maior com os mesmos itens)", items: [item(FM), item(DROPS)], offers: [offer("BIO_V42_FLORMED_FLORAL", [FM, DROPS])], code: null },
  { nome: "combo 2 Flormed: 2 Flormed Pet + aromatizador (+ Serenidade)", items: [item(FM, 2)], offers: [offer("BIO_V42_FLORMED_DUPLA", [FM, FM])], code: "BIO_V42_FLORMED_TRIO", add: [SERENIDADE] },
  { nome: "combo Flormed + aromatizador: 2 Flormed Pet + aromatizador (+1 Flormed)", items: [item(FM), item(SERENIDADE)], offers: [offer("BIO_V42_FLORMED_AMBIENTE", [FM, SERENIDADE])], code: "BIO_V42_FLORMED_TRIO", add: [FM] },
  { nome: "Dois florais da Ansiedade: Dois florais + ambiente (+ Serenidade)", items: [item(ANS), item(RESCUE)], offers: [offer("BIO_V42_ADULTO_DUPLA", [ANS, RESCUE])], code: "BIO_V42_ADULTO_TRIO", add: [SERENIDADE] },
  { nome: "Dois florais do Sono (só dupla no site): nada", items: [item(SONO), item(STRESS)], offers: [offer("BIO_V42_ADULTO_DUPLA", [SONO, STRESS])], code: null },
  { nome: "Ansiedade solta: Dois florais (+ Rescue)", items: [item(ANS)], offers: [], code: "BIO_V42_ADULTO_DUPLA", add: [RESCUE] },
  { nome: "Sono solto: Dois florais (+ Stress)", items: [item(SONO)], offers: [], code: "BIO_V42_ADULTO_DUPLA", add: [STRESS] },
  { nome: "produto sem combo no site (Autoestima): nada", items: [item("adulto-floral-em-gotas-autoestima")], offers: [], code: null },
  { nome: "sacola vazia: nada", items: [], offers: [], code: null },
];

for (const c of CASES) {
  test(`sacola: ${c.nome}`, () => {
    const up = biggerComboFor(c.items, c.offers);
    if (c.code === null) return assert.equal(up, null);

    assert.equal(up.code, c.code);
    assert.deepEqual(up.addSlugs, c.add);
    assert.ok(up.addSlugs.length >= 1, "sempre acrescenta produto");
    assert.ok(up.newTotalCents > up.currentTotalCents, "o total sobe");
    assert.equal(up.currentTotalCents, serverTotal(c.items, c.offers), "total de hoje = o da sacola");
    assert.ok(COMBOS_V42.some((combo) => combo.code === up.code), "combo que já existe");

    // Depois de aplicar, a conta do servidor dá o total anunciado e o combo tem frete grátis.
    const items = c.items.map((i) => ({ ...i }));
    for (const slug of up.addSlugs) {
      const line = items.find((i) => i.productSlug === slug);
      if (line) line.qty += 1;
      else items.push(item(slug));
    }
    const offers = c.offers.map((o) => (o.id === up.replacesOfferId ? { ...o, qty: o.qty - 1 } : o)).filter((o) => o.qty > 0);
    offers.push(offer(up.code, up.productSlugs));
    assert.equal(serverTotal(items, offers), up.newTotalCents);
    const r = calculateSelectedOffers(items.map((i) => ({ productSlug: i.productSlug, name: i.productSlug, category: null, qty: i.qty, unitPriceCents: i.unitPriceCents })), offers);
    assert.equal(r.comboFreeShipping, true);
  });
}

test("tela da sacola: sem cupom e sem campanha; total de hoje e o novo; sem percentual nem preço escrito à mão; sem a troca por menos", () => {
  const page = read("src/app/checkout/page.tsx");
  assert.match(page, /!appliedCoupon && !appliedPartnerCoupon && !couponCode\.trim\(\) && !partnerCouponCode\.trim\(\) && !\(quote\.promotionDiscountCents > 0\)\s*\?\s*biggerComboFor\(quote\.items, offers\)/);
  const start = page.indexOf('data-testid="sacola-combo-maior"');
  const block = page.slice(start, page.indexOf("Adicionar e levar o combo", start) + 30);
  assert.ok(block.includes("formatMoney(comboUpsell.currentTotalCents)") && block.includes("formatMoney(comboUpsell.newTotalCents)"));
  assert.ok(!/R\$\s?\d|\d\s?%/.test(block));
  assert.ok(!page.includes("Trocar pelo combo") && !page.includes("looseFlormedPairs"), "o aviso de troca (8d17af4) não está neste ramo");
});
