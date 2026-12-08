/**
 * BIO FLORAIS B2B — preços EXCLUSIVOS por distribuidor (item 105, Luis 08/12). Parte PURA (sem banco).
 *
 * Regra do Luis: preço do distribuidor = preço de lojista cheio × desconto da linha (ou do produto).
 * A promoção da oferta NÃO soma: produto com preço exclusivo fica fora do motor de promoções.
 * Prioridade: regra do PRODUTO vence a da LINHA; produto em duas linhas com regra = menor preço.
 * Tabela: b2b_client_special_prices (sql/b2b/62b). Sem a tabela, nenhuma regra (site igual a hoje).
 */

import { applyB2BPercentDiscount } from "@/lib/b2b/promotion-engine";

export type ClientSpecialPriceRule = {
  id: string;
  commercialGroupId: string | null;
  productId: string | null;
  /** 0 < x < 100 (ex.: 38 = 38% sobre o preço de lojista cheio). */
  discountPercent: number | null;
  /** Preço fixo por unidade, em centavos. */
  fixedPriceCents: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
};

export type ClientSpecialPrice = {
  ruleId: string;
  /** Preço unitário final (o que é cobrado). */
  unitPriceCents: number;
  /** Desconto % aplicado (null = preço fixo). */
  discountPercent: number | null;
  /** "produto" ou "linha": de onde veio a regra. */
  scope: "product" | "group";
};

export function isSpecialPriceRuleInForce(rule: ClientSpecialPriceRule, now: Date): boolean {
  if (!rule.active) return false;
  if (rule.startsAt && rule.startsAt.getTime() > now.getTime()) return false;
  if (rule.endsAt && rule.endsAt.getTime() <= now.getTime()) return false;

  return true;
}

function priceFromRule(rule: ClientSpecialPriceRule, listUnitPriceCents: number): number | null {
  if (rule.fixedPriceCents !== null) {
    return Number.isInteger(rule.fixedPriceCents) && rule.fixedPriceCents > 0 ? rule.fixedPriceCents : null;
  }

  if (rule.discountPercent !== null && rule.discountPercent > 0 && rule.discountPercent < 100) {
    return applyB2BPercentDiscount(listUnitPriceCents, rule.discountPercent);
  }

  return null;
}

/**
 * Preço exclusivo de UM produto para o cliente, ou null (sem regra vigente).
 * `listUnitPriceCents` = preço de lojista cheio (resolveB2BUnitPriceCents).
 */
export function resolveClientSpecialPrice(
  rules: readonly ClientSpecialPriceRule[],
  product: { id: string; commercialGroupIds: readonly string[]; listUnitPriceCents: number },
  now: Date = new Date()
): ClientSpecialPrice | null {
  const inForce = rules.filter((rule) => isSpecialPriceRuleInForce(rule, now));

  const pick = (candidates: ClientSpecialPriceRule[], scope: ClientSpecialPrice["scope"]): ClientSpecialPrice | null => {
    let best: ClientSpecialPrice | null = null;

    for (const rule of candidates) {
      const unitPriceCents = priceFromRule(rule, product.listUnitPriceCents);

      if (unitPriceCents === null) continue;

      if (!best || unitPriceCents < best.unitPriceCents) {
        best = {
          ruleId: rule.id,
          unitPriceCents,
          discountPercent: rule.fixedPriceCents !== null ? null : rule.discountPercent,
          scope,
        };
      }
    }

    return best;
  };

  const byProduct = pick(
    inForce.filter((rule) => rule.productId === product.id),
    "product"
  );

  if (byProduct) return byProduct;

  return pick(
    inForce.filter((rule) => rule.commercialGroupId !== null && product.commercialGroupIds.includes(rule.commercialGroupId)),
    "group"
  );
}

/**
 * Como a linha da sacola/cotação mostra o preço exclusivo, no MESMO formato da promoção %:
 * - desconto %: preço "de" = lojista cheio, discountPercent = % (a sacola calcula igual ao servidor);
 * - preço fixo: preço "de" = preço fixo, sem percentual.
 */
export function specialPriceCartFields(
  special: ClientSpecialPrice,
  listUnitPriceCents: number
): { listUnitPriceCents: number; unitPriceCents: number; discountPercent: number | null } {
  if (special.discountPercent !== null) {
    return { listUnitPriceCents, unitPriceCents: special.unitPriceCents, discountPercent: special.discountPercent };
  }

  return { listUnitPriceCents: special.unitPriceCents, unitPriceCents: special.unitPriceCents, discountPercent: null };
}

// ---------------------------------------------------------------------------
// Entrada do admin
// ---------------------------------------------------------------------------

export type SpecialPriceInput = {
  clientId: string;
  commercialGroupId: string | null;
  productId: string | null;
  discountPercent: number | null;
  fixedPriceCents: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  note: string | null;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "38", "38,5", "38.5" -> 38.5 (máx. 2 casas). */
function parsePercent(value: unknown): number | null {
  const text = String(value ?? "").trim().replace("%", "").replace(",", ".");

  if (!/^\d{1,2}(\.\d{1,2})?$/.test(text)) return null;

  return Number(text);
}

/** "12,34", "12.34", "R$ 1.234,50" -> centavos. */
function parseReaisToCents(value: unknown): number | null {
  let text = String(value ?? "").trim().replace(/^R\$\s*/i, "");

  if (text.includes(",")) text = text.replace(/\./g, "").replace(",", ".");

  if (!/^\d{1,6}(\.\d{1,2})?$/.test(text)) return null;

  return Math.round(Number(text) * 100);
}

/** "2026-12-08" (data do admin) -> início do dia em São Paulo; vazio -> null; inválida -> undefined. */
function parseDay(value: unknown, endOfDay: boolean): Date | null | undefined {
  const text = String(value ?? "").trim();

  if (!text) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;

  const date = new Date(`${text}T${endOfDay ? "23:59:59" : "00:00:00"}-03:00`);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function parseSpecialPriceInput(raw: unknown): { ok: true; value: SpecialPriceInput } | { ok: false; error: string } {
  const body = (raw ?? {}) as Record<string, unknown>;
  const clientId = String(body.clientId ?? "").trim();
  const target = String(body.target ?? "");
  const kind = String(body.kind ?? "");

  if (!UUID_RE.test(clientId)) return { ok: false, error: "Escolha o cliente." };

  let commercialGroupId: string | null = null;
  let productId: string | null = null;

  if (target === "group") {
    commercialGroupId = String(body.commercialGroupId ?? "").trim();
    if (!UUID_RE.test(commercialGroupId)) return { ok: false, error: "Escolha a linha." };
  } else if (target === "product") {
    productId = String(body.productId ?? "").trim();
    if (!UUID_RE.test(productId)) return { ok: false, error: "Escolha o produto." };
  } else {
    return { ok: false, error: "Diga se a regra vale para uma linha ou para um produto." };
  }

  let discountPercent: number | null = null;
  let fixedPriceCents: number | null = null;

  if (kind === "percent") {
    discountPercent = parsePercent(body.value);
    if (discountPercent === null || discountPercent <= 0 || discountPercent >= 100) {
      return { ok: false, error: "Desconto inválido: use um número entre 0,01 e 99,99 (ex.: 38)." };
    }
  } else if (kind === "fixed") {
    fixedPriceCents = parseReaisToCents(body.value);
    if (fixedPriceCents === null || fixedPriceCents <= 0) {
      return { ok: false, error: "Preço inválido: use reais e centavos (ex.: 12,34)." };
    }
  } else {
    return { ok: false, error: "Diga se é desconto (%) ou preço fixo (R$)." };
  }

  const startsAt = parseDay(body.startsAt, false);
  const endsAt = parseDay(body.endsAt, true);

  if (startsAt === undefined || endsAt === undefined) return { ok: false, error: "Data inválida." };

  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    return { ok: false, error: "A data final precisa ser depois da inicial." };
  }

  const note = String(body.note ?? "").trim().slice(0, 200) || null;

  return { ok: true, value: { clientId, commercialGroupId, productId, discountPercent, fixedPriceCents, startsAt, endsAt, note } };
}
