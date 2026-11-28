/**
 * Item 56 (Luis, 28/11): no PDF da oferta, embaixo de cada linha e promoção, a lista das VERSÕES incluídas, tiradas dos
 * produtos da própria oferta. Agrupa por tipo (Shampoo, Condicionador...), na ordem do catálogo; tamanhos não repetem.
 */

import { bioProducts } from "@/lib/catalog/bio-products";
import type { OfferPdfVersions } from "@/lib/b2b/offer-pdf";

const CATALOG = new Map(bioProducts.map((product, index) => [product.slug, { product, index }]));

export function offerVersions(products: ReadonlyArray<{ slug: string; name: string; category: string | null }>): OfferPdfVersions {
  const position = (slug: string) => CATALOG.get(slug)?.index ?? Number.MAX_SAFE_INTEGER;
  const groups = new Map<string, Set<string>>();

  for (const item of [...products].sort((a, b) => position(a.slug) - position(b.slug) || a.name.localeCompare(b.name, "pt-BR"))) {
    const catalog = CATALOG.get(item.slug)?.product;
    const type = catalog?.category ?? item.category ?? "";
    const names = groups.get(type) ?? new Set<string>();

    names.add((catalog?.name ?? item.name).trim());
    groups.set(type, names);
  }

  // Um tipo só: a lista vai sem o nome do tipo.
  return Array.from(groups, ([type, names]) => ({ type: groups.size > 1 ? type : "", names: Array.from(names) }));
}
