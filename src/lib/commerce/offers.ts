import { combosActive, findCombo, matchComboVersion, type ComboCode } from "@/lib/commerce/combos";
import { comboV42Needs, comboV42PriceCents, findComboV42, validComboV42Slugs, type ComboV42Code } from "@/lib/commerce/combos-v42";

export type BioOfferCode =
  | "BIO_SHAMPOO_CONDICIONADOR_10"
  | ComboCode
  | ComboV42Code;

export interface OfferInputLine {
  productSlug: string;
  name: string;
  category: string | null;
  qty: number;
  unitPriceCents: number;
}

export interface SelectedOfferInput {
  code: string;
  qty?: number;
  productSlugs?: string[];
}

export interface OfferBreakdown {
  code: BioOfferCode;
  label: string;
  qty: number;
  productSlugs: string[];
  regularCents: number;
  discountCents: number;
  /** Combos V4.2: frete econômico grátis próprio do combo e cupom que não soma. */
  freeShipping?: boolean;
  noCoupon?: boolean;
}

export interface OfferResult {
  grossSubtotalCents: number;
  offerDiscountCents: number;
  subtotalAfterOffersCents: number;
  breakdown: OfferBreakdown[];
  /** Algum combo V4.2 aplicado: frete econômico grátis mesmo abaixo de R$ 70. */
  comboFreeShipping: boolean;
  /** Algum combo V4.2 aplicado: cupom não soma (prévia, até decisão do Luis). */
  comboNoCoupon: boolean;
}

function normalize(
  value: string | null | undefined
) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function positiveInteger(
  value: number | undefined
) {
  return Number.isInteger(value) &&
    Number(value) > 0
    ? Number(value)
    : 1;
}

export const bioOffers = {
  BIO_SHAMPOO_CONDICIONADOR_10: {
    code:
      "BIO_SHAMPOO_CONDICIONADOR_10" as const,

    label:
      "Combo Shampoo + Condicionador — 10% OFF",

    discountPercent: 10,

    active: true,
  },
} as const;

export function calculateSelectedOffers(
  lines: OfferInputLine[],
  selectedOffers:
    SelectedOfferInput[] = [],
  /** Hora do pedido: os combos de preço fechado só valem a partir de 01/12. */
  nowMs: number = Date.now()
): OfferResult {

  const grossSubtotalCents =
    lines.reduce(
      (sum, line) =>
        sum +
        line.unitPriceCents *
          line.qty,
      0
    );

  const breakdown:
    OfferBreakdown[] = [];

  const remainingQty =
    new Map(
      lines.map(
        (line) => [
          line.productSlug,
          line.qty,
        ]
      )
    );

  for (const selected of selectedOffers) {

    const comboV42 = findComboV42(selected.code);

    if (comboV42) {
      // Combo V4.2: % sobre os preços efetivos; o mesmo produto pode entrar 2 vezes (2 Flormed). Cada unidade entra num combo só.
      const slugs = selected.productSlugs ?? [];

      if (!validComboV42Slugs(comboV42, slugs)) continue;

      const needs = comboV42Needs(slugs);
      const unit = new Map(lines.map((line) => [line.productSlug, line.unitPriceCents]));

      if ([...needs.keys()].some((slug) => !unit.has(slug))) continue;

      const sets = Math.min(positiveInteger(selected.qty), ...[...needs].map(([slug, need]) => Math.floor((remainingQty.get(slug) ?? 0) / need)));

      if (sets <= 0) continue;

      const regularPerSet = slugs.reduce((sum, slug) => sum + (unit.get(slug) ?? 0), 0);
      const discountPerSet = regularPerSet - comboV42PriceCents(regularPerSet, comboV42.percent);

      if (discountPerSet <= 0) continue;

      breakdown.push({
        code: comboV42.code,
        label: comboV42.title,
        qty: sets,
        productSlugs: [...slugs],
        regularCents: regularPerSet * sets,
        discountCents: discountPerSet * sets,
        freeShipping: true,
        noCoupon: true,
      });

      for (const [slug, need] of needs) remainingQty.set(slug, (remainingQty.get(slug) ?? 0) - need * sets);

      continue;
    }

    const combo = findCombo(selected.code);

    if (combo) {
      // Combo de preço fechado: os produtos têm de ser exatamente os de uma versão; cada unidade entra num combo só.
      const version = matchComboVersion(combo, selected.productSlugs ?? []);

      if (!version || !combosActive(nowMs)) continue;

      const comboLines = version.slugs.map((slug) => lines.find((line) => line.productSlug === slug));

      if (comboLines.some((line) => !line)) continue;

      const sets = Math.min(positiveInteger(selected.qty), ...version.slugs.map((slug) => remainingQty.get(slug) ?? 0));

      if (sets <= 0) continue;

      const regularPerSet = comboLines.reduce((sum, line) => sum + line!.unitPriceCents, 0);
      // Desconto = o que falta para chegar ao preço do combo. Se os preços recebidos (ex.: campanha) já são menores, não há desconto: nada soma.
      const discountPerSet = Math.max(0, regularPerSet - combo.priceCents);

      if (discountPerSet === 0) continue;

      breakdown.push({
        code: combo.code,
        label: `${combo.title} (${version.label})`,
        qty: sets,
        productSlugs: [...version.slugs],
        regularCents: regularPerSet * sets,
        discountCents: discountPerSet * sets,
      });

      for (const slug of version.slugs) remainingQty.set(slug, (remainingQty.get(slug) ?? 0) - sets);

      continue;
    }

    if (
      selected.code !==
      "BIO_SHAMPOO_CONDICIONADOR_10"
    ) {
      continue;
    }

    const definition =
      bioOffers
        .BIO_SHAMPOO_CONDICIONADOR_10;

    if (!definition.active) {
      continue;
    }

    const selectedSlugs = [
      ...new Set(
        selected.productSlugs ?? []
      ),
    ];

    if (selectedSlugs.length !== 2) {
      continue;
    }

    const selectedLines =
      selectedSlugs
        .map(
          (slug) =>
            lines.find(
              (line) =>
                line.productSlug === slug
            )
        )
        .filter(
          (
            line
          ): line is OfferInputLine =>
            Boolean(line)
        );

    if (selectedLines.length !== 2) {
      continue;
    }

    const shampoo =
      selectedLines.find(
        (line) =>
          normalize(line.category) ===
          "shampoo"
      );

    const conditioner =
      selectedLines.find(
        (line) =>
          normalize(line.category) ===
          "condicionador"
      );

    if (!shampoo || !conditioner) {
      continue;
    }

    /*
     * Só produtos correspondentes.
     * Ex. Cabelos Normais + Cabelos Normais.
     *
     * Masculino Cabelos Normais não casa
     * com Cabelos Normais feminino.
     */
    if (
      normalize(shampoo.name) !==
      normalize(conditioner.name)
    ) {
      continue;
    }

    const availableShampoo =
      remainingQty.get(
        shampoo.productSlug
      ) ?? 0;

    const availableConditioner =
      remainingQty.get(
        conditioner.productSlug
      ) ?? 0;

    const pairQty =
      Math.min(
        positiveInteger(selected.qty),
        availableShampoo,
        availableConditioner
      );

    if (pairQty <= 0) {
      continue;
    }

    const regularPerPair =
      shampoo.unitPriceCents +
      conditioner.unitPriceCents;

    const discountPerPair =
      Math.round(
        regularPerPair *
        (
          definition.discountPercent /
          100
        )
      );

    breakdown.push({
      code:
        definition.code,

      label:
        definition.label,

      qty:
        pairQty,

      productSlugs: [
        shampoo.productSlug,
        conditioner.productSlug,
      ],

      regularCents:
        regularPerPair *
        pairQty,

      discountCents:
        discountPerPair *
        pairQty,
    });

    remainingQty.set(
      shampoo.productSlug,
      availableShampoo - pairQty
    );

    remainingQty.set(
      conditioner.productSlug,
      availableConditioner - pairQty
    );
  }

  const offerDiscountCents =
    breakdown.reduce(
      (sum, offer) =>
        sum +
        offer.discountCents,
      0
    );

  return {
    grossSubtotalCents,

    offerDiscountCents,

    subtotalAfterOffersCents:
      Math.max(
        0,
        grossSubtotalCents -
          offerDiscountCents
      ),

    breakdown,
    comboFreeShipping: breakdown.some((offer) => offer.freeShipping),
    comboNoCoupon: breakdown.some((offer) => offer.noCoupon),
  };
}
