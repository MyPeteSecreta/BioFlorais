/**
 * Amostras da criadora: catálogo, preço e cota. A conta é a do mostruário do vendedor (showcase.ts), sem cópia.
 * Diferenças: só grupos abertos para criadora; uso contado por criadora E por CPF (vale o maior); falha de leitura BLOQUEIA.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import {
  buildShowcaseCatalog,
  buildShowcaseLineQuotas,
  buildShowcaseQuotas,
  loadShowcaseConfig,
  maxShowcaseWindowDays,
  SHOWCASE_PENDING_HOLD_MINUTES,
  type ShowcaseCandidate,
  type ShowcaseCatalogEntry,
  type ShowcaseConfig,
  type ShowcaseUsageRow,
} from "@/lib/b2b/showcase";
import { loadCandidates, type ShowcaseState } from "@/lib/b2b/showcase-state";

export const SAMPLE_ORIGIN = "amostra_criadora";

export type SampleState = ShowcaseState & {
  /** Pedidos de amostra já gravados desta criadora ou CPF quando a cota foi lida (a gravação do pedido exige o mesmo número). */
  seenOrders: number;
};

/** Monta com TODOS os grupos e só depois tira os fechados: produto de grupo fechado nunca cai em outro grupo. */
export function buildSampleCatalog(config: ShowcaseConfig, candidates: readonly ShowcaseCandidate[], salesRuleOk: boolean) {
  const open = new Map<string, ShowcaseCatalogEntry>();

  for (const [id, entry] of buildShowcaseCatalog(config.groups, candidates, config.percent)) {
    const creator = entry.group.creator;
    if (!creator?.enabled || (creator.requiresSale && !salesRuleOk)) continue;
    open.set(id, {
      ...entry,
      group: { ...entry.group, limitQty: creator.limitQty ?? entry.group.limitQty, windowDays: creator.windowDays ?? entry.group.windowDays },
    });
  }

  return open;
}

/** Entre o consumo da criadora e o do CPF, vale o maior. */
export function mergeStricter<T extends { used: number }>(a: Map<string, T>, b: Map<string, T>): Map<string, T> {
  return new Map([...a].map(([key, quota]) => [key, (b.get(key)?.used ?? 0) > quota.used ? b.get(key)! : quota]));
}

/** null = fechado (SQL 63b não rodado, mostruário sem configuração ou nenhum grupo aberto). Erro de banco lança. */
export async function loadSampleState(
  run: SqlRunner,
  who: { partnerId: string; salesRuleOk: boolean; cpf?: string | null },
  now: Date = new Date()
): Promise<SampleState | null> {
  const [table] = await run(`SELECT to_regclass('public.creator_sample_orders') IS NOT NULL AS ok`);
  if (table?.ok !== true) return null;

  const config = await loadShowcaseConfig(run);
  if (!config.available) return null;

  const catalog = buildSampleCatalog(config, await loadCandidates(run), who.salesRuleOk);
  if (catalog.size === 0) return null;

  const cpf = who.cpf || null;
  // Conta ANTES de ler o uso: pedido gravado no meio deixa este número menor e a gravação é recusada.
  const [seen] = await run(`SELECT count(*)::int AS n FROM creator_sample_orders WHERE partner_id = $1 OR cpf = $2`, [who.partnerId, cpf]);
  const days = Math.max(maxShowcaseWindowDays(config), ...[...catalog.values()].map((entry) => entry.group.windowDays ?? 0));
  // Cancelado libera a cota; devolvido não. Pendente segura por SHOWCASE_PENDING_HOLD_MINUTES.
  const rows = await run(
    `SELECT s.partner_id, s.cpf, i.product_id, i.qty,
            to_char(s.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS') || 'Z' AS created_at
       FROM creator_sample_orders s
       JOIN orders o ON o.id = s.order_id
       JOIN order_items i ON i.order_id = o.id
      WHERE (s.partner_id = $1 OR s.cpf = $2) AND s.cancelled_at IS NULL AND o.status <> 'cancelled'
        AND s.created_at > now() - ($3::int * interval '1 day')
        AND (o.status <> 'pending' OR s.created_at > now() - ($4::int * interval '1 minute'))`,
    [who.partnerId, cpf, days, SHOWCASE_PENDING_HOLD_MINUTES]
  );
  const usage = (match: (row: Record<string, unknown>) => boolean): ShowcaseUsageRow[] =>
    rows.filter(match).map((row) => ({ productId: String(row.product_id), qty: Number(row.qty), createdAt: new Date(String(row.created_at)) }));
  const byPartner = usage((row) => row.partner_id === who.partnerId);
  const byCpf = usage((row) => cpf !== null && row.cpf === cpf);

  return {
    config,
    vendor: null,
    eligibility: { ok: true },
    catalog,
    quotas: mergeStricter(buildShowcaseQuotas(catalog, byPartner, config.windowDays, now), buildShowcaseQuotas(catalog, byCpf, config.windowDays, now)),
    lineQuotas: mergeStricter(
      buildShowcaseLineQuotas(catalog, byPartner, config.windowDays, config.lineCaps, now),
      buildShowcaseLineQuotas(catalog, byCpf, config.windowDays, config.lineCaps, now)
    ),
    seenOrders: Number(seen.n),
  };
}
