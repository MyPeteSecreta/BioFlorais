/**
 * Página humana (BIO-2601, Luis 26/12/2026): melhorias 1, 2 e 3 de 14_MKT_BIO\PAGINA_HUMANA_X_PET_26_12.md.
 * Textos exatos aprovados; sem promessa de saúde. Só floral adulto em gotas de 31 ml.
 */

const adult = (key: string) => `adulto-floral-em-gotas-${key}`;

/** Melhoria 1: frase do momento de uso, logo abaixo do nome. */
const USE_MOMENT: Readonly<Record<string, string>> = {
  [adult("sono")]: "Para a hora de desacelerar e fazer o seu ritual da noite.",
  [adult("sensacao-de-ansiedade")]: "Para os dias de lista longa e cabeça acelerada.",
  [adult("rescue")]: "Para ter por perto nos dias de imprevisto e emoção forte.",
};

export function momentLineFor(slug: string): string | null {
  return USE_MOMENT[slug] ?? null;
}

/** Melhoria 3: floral humano -> Flormed do mesmo nome (Rescue não tem: fica sem). */
const HUMAN_FLORMED: Readonly<Record<string, string>> = {
  [adult("sono")]: "adulto-flormed-sono",
  [adult("sensacao-de-ansiedade")]: "adulto-flormed-ansiedade",
  [adult("stress")]: "adulto-flormed-stress",
};

export function humanFlormedCounterpart(slug: string): string | null {
  return HUMAN_FLORMED[slug] ?? null;
}

const FREE_SHIPPING_CENTS = 7000;

/**
 * Melhoria 2: linha de frete com "2 florais" (não é o quadro "Leve N"). Só floral adulto em gotas em que 1 unidade
 * fica abaixo de R$ 70 e 2 unidades chegam lá. null = a linha de sempre.
 */
export function twoFloralsShippingLine(slug: string, priceCents: number | null | undefined): string | null {
  if (!slug.startsWith(adult("")) || !priceCents) return null;
  if (priceCents >= FREE_SHIPPING_CENTS || priceCents * 2 < FREE_SHIPPING_CENTS) return null;
  const two = (priceCents * 2 / 100).toFixed(2).replace(".", ",");
  return `Frete grátis a partir de R$ 70 · levando 2 florais (R$ ${two}) você já chega lá`;
}
