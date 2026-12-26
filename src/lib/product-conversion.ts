/**
 * Página de produto (B2C): regras PURAS dos blocos que ajudam a decidir a compra, sem nenhuma promessa de saúde.
 *  - preço no Pix: o desconto real do checkout (B2C_PIX_DISCOUNT_PERCENT); só o valor aparece, nunca o percentual;
 *  - kit "leve N e ganhe frete grátis": a menor quantidade que chega ao mínimo de frete grátis do checkout (R$ 70);
 *  - selos de confiança: só afirmações que o site já sustenta (sem álcool e flores brasileiras só nos florais em gotas das linhas
 *    que já usam essa frase; pagamento seguro; troca e devolução);
 *  - "como usar" curto: a primeira frase do texto editorial.
 */

import { B2C_FREE_SHIPPING_THRESHOLD_CENTS, pixDiscountCents } from "@/lib/checkout/benefits";

export const MAX_KIT_UNITS = 6;

export type PixPrice = { priceCents: number; savingCents: number };

/** Preço no Pix e quanto o cliente economiza (só do produto, nunca do frete). null = sem preço. */
export function pixPrice(priceCents: number | null | undefined): PixPrice | null {
  if (!priceCents || priceCents <= 0) return null;

  const savingCents = pixDiscountCents(priceCents);

  return savingCents > 0 ? { priceCents: priceCents - savingCents, savingCents } : null;
}

export type FreeShippingKit = { qty: number; totalCents: number; eachCents: number };

/** Menor quantidade que chega a R$ 70 (frete grátis). null se uma unidade já chega, se o preço é desconhecido ou se exige mais de 6. */
export function freeShippingKit(priceCents: number | null | undefined, thresholdCents: number = B2C_FREE_SHIPPING_THRESHOLD_CENTS): FreeShippingKit | null {
  if (!priceCents || priceCents <= 0 || priceCents >= thresholdCents) return null;

  const qty = Math.ceil(thresholdCents / priceCents);

  if (qty < 2 || qty > MAX_KIT_UNITS) return null;

  return { qty, totalCents: qty * priceCents, eachCents: priceCents };
}

/** Flormed e florais (Luis, 12/12) não mostram o quadro "Leve N e ganhe frete grátis". A regra do frete não muda. */
export function showsFreeShippingKit(product: { slug: string; category: string }): boolean {
  return !/flormed/i.test(product.slug) && !/^(floral|virtudes divinas)/i.test(product.category);
}

/**
 * Combo "Leve N e ganhe frete grátis" como a página mostra. REGRA DO FRETE (Luis, 22/11, vale no servidor, no checkout e na sacola:
 * freeShippingBaseCents): R$ 70 sobre o PREÇO PRATICADO, já com o Esquenta/Black. Então N sai do preço que o cliente paga
 * (ex.: 3 x R$ 26,93 = R$ 80,79 na Black; 2 x R$ 32,31 = R$ 64,62 NÃO chega). Sem campanha, o preço do site. Nunca mostra percentual.
 */
export function freeShippingKitDisplay(
  listCents: number | null | undefined,
  saleCents: number | null | undefined,
  thresholdCents: number = B2C_FREE_SHIPPING_THRESHOLD_CENTS
): FreeShippingKit | null {
  if (!listCents || listCents <= 0) return null;

  const each = saleCents && saleCents > 0 && saleCents < listCents ? saleCents : listCents;

  return freeShippingKit(each, thresholdCents);
}

export type TrustBadge = { key: string; label: string };

const ALCOHOL_FREE_LINES = new Set(["adulto", "pet", "infantil", "baby", "kids", "teen"]);

/** Selos de confiança do produto. Nada de promessa de saúde; "sem álcool" e "flores brasileiras" só onde o site já afirma. */
export function trustBadges(product: { lineSlug: string; category: string }): TrustBadge[] {
  const badges: TrustBadge[] = [];

  if (ALCOHOL_FREE_LINES.has(product.lineSlug) && product.category === "Floral em gotas") {
    badges.push({ key: "sem-alcool", label: "100% sem álcool" }, { key: "flores", label: "Flores brasileiras" });
    // Página humana (BIO-2601, melhoria 5, 26/12): "desde 1997" perto do preço também no floral humano em gotas.
    if (product.lineSlug !== "pet") badges.push({ key: "desde-1997", label: "Bio Florais desde 1997" });
  } else {
    badges.push({ key: "desde-1997", label: "Bio Florais desde 1997" });
  }

  badges.push({ key: "pagamento", label: "Pagamento seguro" }, { key: "troca", label: "Troca e devolução" });

  return badges;
}

/** Primeira frase do "como usar" (até ~120 caracteres), para mostrar junto da compra. null = sem texto. */
export function shortHowToUse(text: string | null | undefined, max = 120): string | null {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();

  if (!clean) return null;

  const first = clean.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? clean;

  if (first.length <= max) return first;

  return `${first.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
