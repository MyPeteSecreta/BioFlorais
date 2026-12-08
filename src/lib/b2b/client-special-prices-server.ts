/**
 * BIO FLORAIS B2B — preços exclusivos por distribuidor (item 105): leitura e gravação no banco.
 * SQL puro sobre um SqlRunner (Neon no app, PGlite nos testes). Tabela: sql/b2b/62b.
 * Sem a tabela: leitura devolve [] (preço normal, site igual a hoje) e o admin avisa "falta o SQL".
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import type { ClientSpecialPriceRule, SpecialPriceInput } from "@/lib/b2b/client-special-prices";

const TABLE = "b2b_client_special_prices";

function isMissingTable(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  const message = String((error as { message?: string } | null)?.message ?? "");

  return code === "42P01" || message.includes(`"${TABLE}" does not exist`);
}

function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function mapRule(row: Record<string, unknown>): ClientSpecialPriceRule {
  return {
    id: String(row.id),
    commercialGroupId: row.commercial_group_id ? String(row.commercial_group_id) : null,
    productId: row.product_id ? String(row.product_id) : null,
    discountPercent: toNumberOrNull(row.discount_percent),
    fixedPriceCents: toNumberOrNull(row.fixed_price_cents),
    startsAt: toDate(row.starts_at),
    endsAt: toDate(row.ends_at),
    active: row.active === true || row.active === "t" || row.active === "true",
  };
}

/** Regras ATIVAS do cliente (a vigência por data é conferida em resolveClientSpecialPrice). Nunca lança. */
export async function loadClientSpecialPriceRules(run: SqlRunner, clientId: string): Promise<ClientSpecialPriceRule[]> {
  if (!clientId) return [];

  try {
    const rows = await run(
      `SELECT id::text AS id, commercial_group_id::text AS commercial_group_id, product_id::text AS product_id,
              discount_percent::text AS discount_percent, fixed_price_cents, starts_at, ends_at, active
         FROM ${TABLE}
        WHERE client_id = $1::uuid AND active = true`,
      [clientId]
    );

    return rows.map(mapRule);
  } catch (error) {
    // Sem a tabela (antes do SQL 62b) ou falha de leitura: preço normal (nunca cobra a menos por engano).
    if (!isMissingTable(error)) console.warn("[b2b/special-prices] leitura falhou; preço normal", error);
    return [];
  }
}

export type AdminSpecialPriceRow = ClientSpecialPriceRule & {
  targetName: string;
  /** Preço de venda do site do produto (só regra por produto), para o admin ver o lojista cheio. */
  productB2cPriceCents: number | null;
  productCategory: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string | null;
  deactivatedAt: string | null;
};

export type AdminSpecialPriceList = { tableMissing: boolean; rules: AdminSpecialPriceRow[] };

export async function listClientSpecialPricesForAdmin(
  run: SqlRunner,
  clientId: string,
  options: { includeInactive?: boolean } = {}
): Promise<AdminSpecialPriceList> {
  try {
    const rows = await run(
      `SELECT s.id::text AS id, s.commercial_group_id::text AS commercial_group_id, s.product_id::text AS product_id,
              s.discount_percent::text AS discount_percent, s.fixed_price_cents, s.starts_at, s.ends_at, s.active,
              s.note, s.created_by, s.created_at, s.deactivated_at,
              COALESCE(g.name, p.name, '?') AS target_name, p.price_cents AS product_price_cents, p.category AS product_category
         FROM ${TABLE} s
         LEFT JOIN b2b_commercial_groups g ON g.id = s.commercial_group_id
         LEFT JOIN products p ON p.id = s.product_id
        WHERE s.client_id = $1::uuid ${options.includeInactive ? "" : "AND s.active = true"}
        ORDER BY s.active DESC, (s.product_id IS NOT NULL), target_name, s.created_at DESC`,
      [clientId]
    );

    return {
      tableMissing: false,
      rules: rows.map((row) => ({
        ...mapRule(row),
        targetName: String(row.target_name ?? "?"),
        productB2cPriceCents: toNumberOrNull(row.product_price_cents),
        productCategory: row.product_category ? String(row.product_category) : null,
        note: row.note ? String(row.note) : null,
        createdBy: row.created_by ? String(row.created_by) : null,
        createdAt: toDate(row.created_at)?.toISOString() ?? null,
        deactivatedAt: toDate(row.deactivated_at)?.toISOString() ?? null,
      })),
    };
  } catch (error) {
    if (isMissingTable(error)) return { tableMissing: true, rules: [] };
    throw error;
  }
}

export type SaveSpecialPriceResult =
  | { ok: true; id: string; replacedIds: string[] }
  | { ok: false; status: number; error: string };

/**
 * Grava uma regra. Se o cliente já tem regra ATIVA para a mesma linha/produto, a antiga é desativada
 * (fica no histórico) e a nova passa a valer. Cliente, linha e produto precisam existir.
 */
export async function saveClientSpecialPrice(run: SqlRunner, input: SpecialPriceInput, by: string): Promise<SaveSpecialPriceResult> {
  try {
    const [check] = await run(
      `SELECT EXISTS (SELECT 1 FROM b2b_clients WHERE id = $1::uuid) AS client_ok,
              ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM b2b_commercial_groups WHERE id = $2::uuid)) AS group_ok,
              ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM products WHERE id = $3::uuid)) AS product_ok`,
      [input.clientId, input.commercialGroupId, input.productId]
    );

    if (!check?.client_ok) return { ok: false, status: 404, error: "Cliente não encontrado." };
    if (!check?.group_ok) return { ok: false, status: 404, error: "Linha não encontrada." };
    if (!check?.product_ok) return { ok: false, status: 404, error: "Produto não encontrado." };

    const replaced = await run(
      `UPDATE ${TABLE}
          SET active = false, deactivated_by = $4, deactivated_at = now(), updated_at = now()
        WHERE client_id = $1::uuid AND active = true
          AND (($2::uuid IS NOT NULL AND commercial_group_id = $2::uuid) OR ($3::uuid IS NOT NULL AND product_id = $3::uuid))
      RETURNING id::text AS id`,
      [input.clientId, input.commercialGroupId, input.productId, `${by} (trocada por nova regra)`]
    );

    const [row] = await run(
      `INSERT INTO ${TABLE}
         (client_id, commercial_group_id, product_id, discount_percent, fixed_price_cents, starts_at, ends_at, note, created_by)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::numeric, $5::integer, $6::timestamptz, $7::timestamptz, $8, $9)
       RETURNING id::text AS id`,
      [
        input.clientId,
        input.commercialGroupId,
        input.productId,
        input.discountPercent === null ? null : String(input.discountPercent),
        input.fixedPriceCents,
        input.startsAt ? input.startsAt.toISOString() : null,
        input.endsAt ? input.endsAt.toISOString() : null,
        input.note,
        by,
      ]
    );

    return { ok: true, id: String(row.id), replacedIds: replaced.map((item) => String(item.id)) };
  } catch (error) {
    if (isMissingTable(error)) {
      return { ok: false, status: 409, error: "Falta rodar o SQL dos preços por distribuidor (62b) no banco da Bio." };
    }

    throw error;
  }
}

/** Desativa (não apaga). */
export async function deactivateClientSpecialPrice(run: SqlRunner, id: string, by: string): Promise<boolean> {
  try {
    const rows = await run(
      `UPDATE ${TABLE} SET active = false, deactivated_by = $2, deactivated_at = now(), updated_at = now()
        WHERE id = $1::uuid AND active = true RETURNING id`,
      [id, by]
    );

    return rows.length > 0;
  } catch (error) {
    if (isMissingTable(error)) return false;
    throw error;
  }
}
