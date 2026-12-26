import { getProduct } from "@/lib/catalog/bio-products";
import { cupomXComboOn } from "@/lib/commerce/combo-vs-coupon";
import { getProductGallery } from "@/lib/catalog/product-images.server";
import { comboV42SuggestionsFor } from "@/lib/commerce/combos-v42";
import type { ComboV42Item, ComboV42View } from "@/components/product/ComboSuggestionsV42";

/** Nome curto de cada item no combo (sem promessa; só o nome do produto). */
export function comboV42Label(slug: string, name: string): string {
  if (slug.startsWith("home-care-aromatizador-spray-")) return `Aromatizador ${name}`;
  if (slug.startsWith("pet-floral-em-gotas-")) return `Floral Pet ${name}`;

  return name;
}

/** As sugestões da página com nome, foto e preço do catálogo (null = página sem combos V4.2). */
export function comboV42ViewFor(slug: string): { combos: ComboV42View[]; items: Record<string, ComboV42Item>; couponNote?: boolean } | null {
  const combos = comboV42SuggestionsFor(slug);

  if (!combos) return null;

  const items: Record<string, ComboV42Item> = {};

  for (const slugInCombo of new Set(combos.flatMap((combo) => [...combo.slugs, ...combo.swaps.flat()]))) {
    const product = getProduct(slugInCombo);

    if (!product || !product.priceCents) continue;

    items[slugInCombo] = { slug: slugInCombo, label: comboV42Label(slugInCombo, product.name), image: getProductGallery(product)[0] ?? product.image ?? null, priceCents: product.priceCents };
  }

  // Só fica a combinação em que todos os produtos existem com preço.
  const usable = combos
    .filter((combo) => combo.slugs.every((item) => items[item]))
    .map((combo) => ({ ...combo, swaps: combo.swaps.map((list) => list.filter((item) => items[item])) }));

  // couponNote: frase "Combos e cupons não são cumulativos..." só com a comparação cupom × combo ligada (COM-012).
  return usable.length ? { combos: usable, items, couponNote: cupomXComboOn() } : null;
}
