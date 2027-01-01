/**
 * Aviso da sacola: SÓ combo maior (Luis, 01/01/2027, #120): "se o cliente fez o combo dele, não avisar para escolher combo mais
 * barato, só vamos oferecer combos maiores sempre".
 *  - A oferta sempre ACRESCENTA pelo menos 1 produto e o total do pedido SOBE. Nunca a troca dos mesmos itens por menos.
 *  - Só combos que já existem no site (COMBOS_V42); nenhum combo novo.
 *  - Quem já montou um combo recebe a versão maior dele (ex.: "Dois florais" -> "Dois florais + ambiente"); sem combo, o item solto
 *    recebe o combo que o completa com outro produto.
 *  - Preços: os mesmos da sacola (preço unitário do servidor) e a mesma conta do servidor (calculateSelectedOffers). O frete
 *    econômico grátis é o do próprio combo.
 *  - Com cupom ou campanha, não aparece (a tela decide; aqui só a conta).
 */

import { getProduct } from "@/lib/catalog/bio-products";
import { FLORMED_PET_BY_DROPS, flormedPetCounterpart } from "@/lib/catalog/flormed-pet-pairs";
import {
  ADULT_ANCHORS_V42,
  ADULT_DUO_ANCHORS_V42,
  AROMAS_V42,
  FLORMED_PET_V42,
  findComboV42,
  validComboV42Slugs,
  type ComboV42Code,
} from "@/lib/commerce/combos-v42";
import { calculateSelectedOffers, type OfferInputLine } from "@/lib/commerce/offers";

export type UpsellLine = { productSlug: string; qty: number; unitPriceCents?: number | null };
export type UpsellOffer = { id?: string; code: string; productSlugs: string[]; qty: number };

export type ComboUpsell = {
  code: ComboV42Code;
  title: string;
  /** Produtos do combo maior, na ordem das posições. */
  productSlugs: string[];
  /** Produtos que entram na sacola (1 unidade de cada item da lista). */
  addSlugs: string[];
  /** Combo da sacola que vira o maior (sai 1 unidade dele); null = parte de item solto. */
  replacesOfferId: string | null;
  currentTotalCents: number;
  newTotalCents: number;
};

const FIRST_AROMA = AROMAS_V42[0];
const offerId = (code: string, slugs: readonly string[]) => [code, ...slugs].join(":");

/** Combos maiores a partir de um combo que a cliente já montou (só os que existem no site). */
function upgradesOf(offer: UpsellOffer): { code: ComboV42Code; slugs: string[] }[] {
  const [a, b] = offer.productSlugs;

  switch (offer.code) {
    case "BIO_V42_ADULTO_DUPLA":
      return ADULT_ANCHORS_V42[a] ? [{ code: "BIO_V42_ADULTO_TRIO", slugs: [a, b, FIRST_AROMA] }] : [];
    case "BIO_V42_ADULTO_AMBIENTE": {
      const second = ADULT_ANCHORS_V42[a]?.[0];
      return second ? [{ code: "BIO_V42_ADULTO_TRIO", slugs: [a, second, b] }] : [];
    }
    case "BIO_V42_FLORMED_DUPLA":
      return [{ code: "BIO_V42_FLORMED_TRIO", slugs: [a, b, FIRST_AROMA] }];
    case "BIO_V42_FLORMED_AMBIENTE":
      return [{ code: "BIO_V42_FLORMED_TRIO", slugs: [a, a, b] }];
    default:
      return []; // trios e "Flormed Pet + floral em gotas": não existe combo maior que contenha os mesmos itens
  }
}

/** Combos para um item solto, na ordem de preferência (o par da mesma situação primeiro). */
function combosForLoose(slug: string): { code: ComboV42Code; slugs: string[] }[] {
  if (FLORMED_PET_V42.includes(slug)) {
    const drops = flormedPetCounterpart(slug);
    return [
      ...(drops ? [{ code: "BIO_V42_FLORMED_FLORAL" as const, slugs: [slug, drops] }] : []),
      { code: "BIO_V42_FLORMED_DUPLA", slugs: [slug, slug] },
      { code: "BIO_V42_FLORMED_AMBIENTE", slugs: [slug, FIRST_AROMA] },
    ];
  }
  if (FLORMED_PET_BY_DROPS[slug]) return [{ code: "BIO_V42_FLORMED_FLORAL", slugs: [FLORMED_PET_BY_DROPS[slug], slug] }];
  if (ADULT_DUO_ANCHORS_V42[slug]) {
    return [
      { code: "BIO_V42_ADULTO_DUPLA", slugs: [slug, ADULT_DUO_ANCHORS_V42[slug][0]] },
      ...(ADULT_ANCHORS_V42[slug] ? [{ code: "BIO_V42_ADULTO_AMBIENTE" as const, slugs: [slug, FIRST_AROMA] }] : []),
    ];
  }

  return [];
}

/** Unidades de cada produto que um conjunto de slugs pede. */
function needs(slugs: readonly string[]) {
  const map = new Map<string, number>();
  for (const slug of slugs) map.set(slug, (map.get(slug) ?? 0) + 1);
  return map;
}

/**
 * A oferta maior que cabe nesta sacola (ou null). Uma só: primeiro o combo maior para um combo que a cliente já montou; depois, o
 * combo para um item solto. Só vale se acrescenta produto e o total sobe.
 */
export function biggerComboFor(items: readonly UpsellLine[], offers: readonly UpsellOffer[]): ComboUpsell | null {
  const price = (slug: string) => items.find((item) => item.productSlug === slug)?.unitPriceCents ?? getProduct(slug)?.priceCents ?? null;
  const toLines = (list: readonly UpsellLine[]): OfferInputLine[] =>
    list.map((item) => ({ productSlug: item.productSlug, name: item.productSlug, category: null, qty: item.qty, unitPriceCents: price(item.productSlug) ?? 0 }));
  const totalOf = (list: readonly UpsellLine[], chosen: readonly UpsellOffer[]) => {
    const r = calculateSelectedOffers(toLines(list), chosen.map((offer) => ({ code: offer.code, productSlugs: offer.productSlugs, qty: offer.qty })));
    return r.grossSubtotalCents - r.offerDiscountCents;
  };
  const currentTotalCents = totalOf(items, offers);

  // Unidades soltas (fora de qualquer combo da sacola).
  const used = new Map<string, number>();
  for (const offer of offers) for (const [slug, n] of needs(offer.productSlugs)) used.set(slug, (used.get(slug) ?? 0) + n * offer.qty);
  const loose = new Map(items.map((item) => [item.productSlug, Math.max(0, item.qty - (used.get(item.productSlug) ?? 0))]));

  type Candidate = { code: ComboV42Code; slugs: string[]; replaces: UpsellOffer | null; reuse: Map<string, number> };
  const candidates: Candidate[] = [];

  for (const offer of offers) for (const up of upgradesOf(offer)) candidates.push({ ...up, replaces: offer, reuse: needs(offer.productSlugs) });
  for (const item of items) if ((loose.get(item.productSlug) ?? 0) > 0) for (const c of combosForLoose(item.productSlug)) candidates.push({ ...c, replaces: null, reuse: new Map() });

  for (const candidate of candidates) {
    const combo = findComboV42(candidate.code);
    if (!combo || !validComboV42Slugs(combo, candidate.slugs)) continue;
    if (candidate.slugs.some((slug) => !price(slug))) continue;

    // O que falta: cada unidade do combo maior sai do combo antigo (se for upgrade), depois das unidades soltas; o resto entra.
    const addSlugs: string[] = [];
    let usesLoose = 0;
    const reuse = new Map(candidate.reuse);
    const freeLoose = new Map(loose);
    for (const slug of candidate.slugs) {
      if ((reuse.get(slug) ?? 0) > 0) reuse.set(slug, reuse.get(slug)! - 1);
      else if ((freeLoose.get(slug) ?? 0) > 0) {
        freeLoose.set(slug, freeLoose.get(slug)! - 1);
        usesLoose += 1;
      } else addSlugs.push(slug);
    }
    if (addSlugs.length === 0) continue; // nunca a troca dos mesmos itens por menos
    if (!candidate.replaces && usesLoose === 0) continue;
    if ([...reuse.values()].some((n) => n > 0)) continue; // o combo maior tem de conter o combo antigo inteiro

    const newItems = items.map((item) => ({ ...item }));
    for (const slug of addSlugs) {
      const line = newItems.find((item) => item.productSlug === slug);
      if (line) line.qty += 1;
      else newItems.push({ productSlug: slug, qty: 1, unitPriceCents: price(slug) });
    }
    const newOffers: UpsellOffer[] = offers
      .map((offer) => (offer === candidate.replaces ? { ...offer, qty: offer.qty - 1 } : offer))
      .filter((offer) => offer.qty > 0);
    newOffers.push({ id: offerId(candidate.code, candidate.slugs), code: candidate.code, productSlugs: candidate.slugs, qty: 1 });
    const newTotalCents = totalOf(newItems, newOffers);
    if (newTotalCents <= currentTotalCents) continue; // só oferta que AUMENTA o pedido

    return {
      code: candidate.code,
      title: combo.title,
      productSlugs: candidate.slugs,
      addSlugs,
      replacesOfferId: candidate.replaces ? (candidate.replaces.id ?? offerId(candidate.replaces.code, candidate.replaces.productSlugs)) : null,
      currentTotalCents,
      newTotalCents,
    };
  }

  return null;
}
