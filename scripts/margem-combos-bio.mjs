// Tabela de margem dos combos V4.2 da Bio (26/12/2026). Só leitura: não grava nada.
// Rodar: node --import ./scripts/register-ts-paths.mjs scripts/margem-combos-bio.mjs
// Regras (MANUAL\00_MESTRE\REGISTRO_DECISOES.md):
//  FIN-003 floral adulto 31 ml = custo real R$ 2,20 (vem antes do FIN-001)
//  FIN-001 florais e Flormed = 8% da receita; FIN-002 aromatizador e demais = 11%
//  FIN-004 imposto 25% da venda menos crédito de 25% dos insumos
//  COM-006/025 frete econômico grátis do combo: a empresa paga (FRETE, hipótese R$ 15, igual ao exemplo da Academia)
//  COM-2601 comissão da criadora 20% em dinheiro também no combo; contribuição mínima 20% (REGRAS_COMERCIAIS)
import { COMBOS_V42, validComboV42Slugs } from "@/lib/commerce/combos-v42";
import { getProduct } from "@/lib/catalog/bio-products";
import { pixDiscountCents } from "@/lib/checkout/benefits";

const FRETE = Number(process.env.FRETE_CENTS ?? 1500);
const MIN = 20;

const cost = (slug, revenueShare) => {
  if (slug.startsWith("adulto-floral-em-gotas-")) return 220;
  return Math.round(revenueShare * (slug.startsWith("home-care-") ? 0.11 : 0.08));
};

function cartesian(slots) {
  return slots.reduce((acc, list) => acc.flatMap((prefix) => list.map((slug) => [...prefix, slug])), [[]]);
}

export function comboMargin(combo, slugs, { pix = false, criadora = false } = {}) {
  const prices = slugs.map((slug) => getProduct(slug)?.priceCents ?? 0);
  const full = prices.reduce((a, b) => a + b, 0);
  const comboCents = Math.round((full * (100 - combo.percent)) / 100);
  const revenue = comboCents - (pix ? pixDiscountCents(comboCents) : 0);
  const production = slugs.reduce((sum, slug, i) => sum + cost(slug, (revenue * prices[i]) / full), 0);
  const tax = Math.round(revenue * 0.25 - production * 0.25);
  const commission = criadora ? Math.round(revenue * 0.2) : 0;
  const left = revenue - production - tax - FRETE - commission;
  return { full, comboCents, revenue, production, tax, commission, left, pct: (left * 100) / revenue };
}

const brl = (c) => (c / 100).toFixed(2).replace(".", ",");
const rows = [];
for (const combo of COMBOS_V42) {
  const all = cartesian(combo.slots).filter((s) => validComboV42Slugs(combo, s) && s.every((x) => getProduct(x)?.priceCents));
  if (!all.length) continue;
  const worst = (opts) => all.map((s) => ({ s, ...comboMargin(combo, s, opts) })).sort((a, b) => a.pct - b.pct)[0];
  const base = comboMargin(combo, all[0], {});
  const w = worst({ pix: true, criadora: true });
  const w0 = worst({ pix: true });
  rows.push({ combo, n: all.length, base, w, w0 });
}

console.log(`Frete pago pela empresa: R$ ${brl(FRETE)} | minimo ${MIN}%`);
console.log("combo | de | por | sobra cartao sem criadora | pior Pix sem criadora | pior Pix + criadora 20% | alerta");
for (const { combo, n, base, w, w0 } of rows) {
  const alert = w.pct < MIN ? "ABAIXO DE 20% com criadora" : w0.pct < MIN ? "ABAIXO DE 20%" : "ok";
  console.log(
    `${combo.code} (${combo.percent}%, ${n} versoes) | ${brl(base.full)} | ${brl(base.comboCents)} | ${brl(base.left)} (${base.pct.toFixed(1)}%) | ${brl(w0.left)} (${w0.pct.toFixed(1)}%) | ${brl(w.left)} (${w.pct.toFixed(1)}%) [${w.s.join(" + ")}] | ${alert}`,
  );
}
