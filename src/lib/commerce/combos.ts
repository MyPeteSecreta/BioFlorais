/**
 * COMBOS DE PREÇO FIXO (aprovados pelo Luis em 29/11), vendidos na página /combos a partir de 01/12.
 *  - A cliente escolhe a versão; as versões são todas as que existem no catálogo com o par certo.
 *  - Sem desconto automático na sacola: o preço de combo só vale para o combo escolhido na página (a mesma ideia do
 *    combo shampoo + condicionador). A conta é do servidor (commerce/offers.ts).
 *  - Não soma com campanha: vale o menor preço.
 *  - Margem: conferir na planilha antes de levar ao marketplace.
 */

import { getProduct, type BioProduct } from "@/lib/catalog/bio-products";

/** 01/12/2026, 00:00 de Brasília. */
export const COMBOS_START_MS = Date.parse("2026-12-01T00:00:00-03:00");

export type ComboCode = "BIO_COMBO_A" | "BIO_COMBO_B" | "BIO_COMBO_C" | "BIO_COMBO_D" | "BIO_COMBO_E";

export type ComboVersion = { key: string; label: string; slugs: string[] };
export type Combo = { code: ComboCode; title: string; items: string; priceCents: number; versions: ComboVersion[] };

const ambient = (key: string) => `cosmeticos-pet-floral-de-ambiente-${key}`;
const perfume = (key: string) => `cosmeticos-pet-perfume-spray-${key}`;
const shampoo = (key: string) => `cosmeticos-pet-shampoo-${key}`;
const soap = (key: string) => `cosmeticos-sabonete-liquido-${key}`;
const petFloral = (key: string) => `pet-floral-em-gotas-${key}`;
const adultFloral = (key: string) => `adulto-floral-em-gotas-${key}`;

/** Versões Pet: chave dos cosméticos, nome e a chave do floral da mesma situação. */
const PET: ReadonlyArray<{ key: string; label: string; floral: string }> = [
  { key: "adestramento", label: "Adestramento", floral: "adestramento" },
  { key: "agressividade", label: "Agressividade", floral: "agressividade" },
  { key: "ansiedade", label: "Ansiedade", floral: "ansiedade" },
  { key: "filhotes", label: "Filhotes", floral: "filhotes" },
  { key: "rescue-sos", label: "S.O.S.", floral: "s-o-s" },
  { key: "tristeza-e-depressao", label: "Tristeza e Depressão", floral: "tristeza-e-depressao" },
];

const SHAMPOOS: ReadonlyArray<{ key: string; label: string; floral: string }> = [
  { key: "adestramento", label: "Adestramento", floral: "adestramento" },
  { key: "agressividade", label: "Agressividade", floral: "agressividade" },
  { key: "ansiedade-pelos-claros", label: "Ansiedade, pelos claros", floral: "ansiedade" },
  { key: "ansiedade-pelos-escuros", label: "Ansiedade, pelos escuros", floral: "ansiedade" },
  { key: "filhotes", label: "Filhotes", floral: "filhotes" },
  { key: "lambedura", label: "Lambedura", floral: "lambedura-e-automutilacao" },
  { key: "rescue-sos", label: "S.O.S.", floral: "s-o-s" },
  { key: "tristeza-e-depressao", label: "Tristeza e Depressão", floral: "tristeza-e-depressao" },
];

/** Sabonete da linha Cosméticos + floral adulto. */
const SOAPS: ReadonlyArray<{ key: string; label: string; floral: string }> = [
  { key: "alegria", label: "Alegria (Floral Carência de Alegria)", floral: "carencia-de-alegria" },
  { key: "ansiedade", label: "Ansiedade (Floral Sensação de Ansiedade)", floral: "sensacao-de-ansiedade" },
  { key: "reequilibrio-dos-chakras", label: "Reequilíbrio dos Chakras", floral: "reequilibrio-dos-chakras" },
  { key: "rescue-sos", label: "S.O.S. (Floral Rescue)", floral: "rescue" },
];

/** Só entram as versões em que todos os produtos existem no catálogo (ex.: não há perfume de Adestramento). */
const versions = (list: ReadonlyArray<{ key: string; label: string; floral: string }>, slugsOf: (item: { key: string; floral: string }) => string[]): ComboVersion[] =>
  list.map((item) => ({ key: item.key, label: item.label, slugs: slugsOf(item) })).filter((version) => version.slugs.every((slug) => Boolean(getProduct(slug))));

export const COMBOS: readonly Combo[] = [
  { code: "BIO_COMBO_A", title: "Combo Ambiente + Floral Pet", items: "Floral de Ambiente Pet 250 ml + Floral Pet 31 ml", priceCents: 6790, versions: versions(PET, (v) => [ambient(v.key), petFloral(v.floral)]) },
  { code: "BIO_COMBO_B", title: "Combo Ambiente + Perfume Pet", items: "Floral de Ambiente Pet 250 ml + Perfume Pet 120 ml", priceCents: 6690, versions: versions(PET, (v) => [ambient(v.key), perfume(v.key)]) },
  { code: "BIO_COMBO_C", title: "Trio Pet", items: "Floral de Ambiente Pet 250 ml + Perfume Pet 120 ml + Floral Pet 31 ml", priceCents: 9990, versions: versions(PET, (v) => [ambient(v.key), perfume(v.key), petFloral(v.floral)]) },
  { code: "BIO_COMBO_E", title: "Combo Shampoo + Floral Pet", items: "Shampoo Pet 500 ml + Floral Pet 31 ml", priceCents: 6790, versions: versions(SHAMPOOS, (v) => [shampoo(v.key), petFloral(v.floral)]) },
  { code: "BIO_COMBO_D", title: "Combo Sabonete Líquido + Floral Adulto", items: "Sabonete Líquido 315 ml + Floral Adulto 31 ml", priceCents: 5890, versions: versions(SOAPS, (v) => [soap(v.key), adultFloral(v.floral)]) },
];

export const findCombo = (code: string) => COMBOS.find((combo) => combo.code === code) ?? null;

/** A versão cujos produtos são exatamente os informados (a ordem não importa). */
export function matchComboVersion(combo: Combo, slugs: readonly string[]): ComboVersion | null {
  const wanted = [...new Set(slugs)].sort().join("|");

  return combo.versions.find((version) => [...version.slugs].sort().join("|") === wanted) ?? null;
}

export const comboProducts = (version: ComboVersion): BioProduct[] => version.slugs.map((slug) => getProduct(slug)!);

/** Soma dos preços do site, só quando é a mesma em todas as versões (senão não há um preço riscado certo para o combo inteiro). */
export function comboRegularCents(combo: Combo): number | null {
  const sums = new Set(combo.versions.map((version) => comboProducts(version).reduce((sum, product) => sum + (product.priceCents ?? 0), 0)));

  return sums.size === 1 ? [...sums][0] : null;
}

/** Âncora do combo em /combos (ex.: bio-combo-a). */
export const comboAnchor = (code: ComboCode) => code.toLowerCase().replace(/_/g, "-");

export const combosActive = (nowMs: number = Date.now()) => nowMs >= COMBOS_START_MS;
