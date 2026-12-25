/**
 * Item do evento de compra (GA4 "purchase"), 25/12: o GA4 mostrava "(not set)" no nome do produto porque a compra só levava
 * o item_id. Agora cada item leva nome do produto e categoria, sem dado da pessoa:
 *  - item_name: nome do produto no banco; sem ele, o do catálogo; em último caso, o próprio código (nunca vazio).
 *  - item_category: "Pet" (linhas Pet e Cosméticos Pet, ou código com "pet") ou "Humano".
 *  - item_category2: a linha (Adulto, Baby, Pet, Cosméticos Pet, Home Care...).
 * Função pura: testável sem banco e sem navegador.
 */

import { bioLines, getProduct } from "@/lib/catalog/bio-products";
import type { PurchaseItem } from "@/lib/measurement";

export const PET_LINE_SLUGS = new Set(["pet", "cosmeticos-pet"]);

export type PurchaseItemRow = Record<string, unknown> & {
  slug?: unknown;
  qty?: unknown;
  unit_price_cents?: unknown;
  name?: unknown;
  line_slug?: unknown;
};

const clean = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim();

export function purchaseItemFromRow(row: PurchaseItemRow): PurchaseItem {
  const slug = clean(row.slug);
  const catalog = getProduct(slug);
  const lineSlug = clean(row.line_slug) || catalog?.lineSlug || "";
  const isPet = PET_LINE_SLUGS.has(lineSlug) || /(^|-)pet(-|$)/.test(slug);
  const lineName = bioLines.find((line) => line.slug === lineSlug)?.name ?? catalog?.line ?? "";

  return {
    id: slug,
    quantity: Number(row.qty),
    priceCents: Number(row.unit_price_cents),
    name: clean(row.name) || catalog?.name || slug,
    category: isPet ? "Pet" : "Humano",
    ...(lineName ? { line: lineName } : {}),
  };
}
