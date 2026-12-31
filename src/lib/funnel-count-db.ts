/**
 * Contagem interna anônima do funil (Bio): gravação e resumo no banco (Neon da BIO). Só no servidor. Regras: src/lib/funnel-count.ts.
 * Sem a tabela site_funnel_counts (sql/b2c_contagem_funil.sql), não grava e não quebra nada.
 * As colunas gravadas são SÓ: dia, etapa, origem, campanha, anúncio, aparelho, produto (código neutro), contagem e soma de valor.
 * Pedidos e pagos vêm de orders (colunas conferidas no schema da Bio: status, created_at, b2b_offer_id, b2b_client_id,
 * utm_source, utm_campaign, referrer_domain, e origin quando existir), com as MESMAS regras de "Vendas por origem":
 * pago = paid ou approved; orçamento (quote*) e pedido do vendedor/mostruário (origin preenchido) ficam fora; lojista fora.
 */

import { allowListed, funnelListsFromEnv, funnelSource, type FunnelRecord } from "@/lib/funnel-count";
import { localTimestampSql, todayBR } from "@/lib/time-br";

type Row = Record<string, unknown>;
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>;

async function runner(): Promise<Runner> {
  const { getAppSqlRunner } = await import("@/lib/b2b/ownership");

  return getAppSqlRunner();
}

let tableReadyCache: { ok: boolean; at: number } | null = null;

export async function funnelTableReady(now = Date.now(), run?: Runner): Promise<boolean> {
  if (tableReadyCache && (tableReadyCache.ok || now - tableReadyCache.at < 5 * 60 * 1000)) return tableReadyCache.ok;

  try {
    const [row] = await (run ?? (await runner()))(`SELECT to_regclass('public.site_funnel_counts') IS NOT NULL AS ok`);
    tableReadyCache = { ok: row?.ok === true, at: now };
  } catch {
    tableReadyCache = { ok: false, at: now };
  }

  return tableReadyCache.ok;
}

export const FUNNEL_INSERT_SQL = `
    INSERT INTO site_funnel_counts (day, step, source, campaign, content, device, product, count, value_cents)
    VALUES ($1::date, $2, $3, $4, $5, $6, $7, 1, $8)
    ON CONFLICT (day, step, source, campaign, content, device, product)
    DO UPDATE SET count = site_funnel_counts.count + 1, value_cents = site_funnel_counts.value_cents + EXCLUDED.value_cents, updated_at = now()`;

/** Soma 1 na etapa do dia (e o valor do checkout, se houver). */
export async function recordFunnelStep(record: FunnelRecord, now: Date = new Date()): Promise<boolean> {
  if (!(await funnelTableReady(now.getTime()))) return false;

  const run = await runner();
  await run(FUNNEL_INSERT_SQL, [todayBR(now), record.step, record.source, record.campaign, record.content, record.device, record.product, record.valueCents]);

  return true;
}

export type FunnelSummary = {
  ready: boolean;
  days: number;
  bySourceStep: Array<{ source: string; campaign: string; entrada: number; produto: number; sacola: number; frete: number; checkout: number; pedidos: number; pagos: number }>;
  byDevice: Array<{ device: string; entrada: number; produto: number; sacola: number; frete: number; checkout: number }>;
  byProduct: Array<{ product: string; produto: number; sacola: number }>;
};

const num = (value: unknown) => Number(value ?? 0) || 0;

/** Mesmas regras de "Vendas por origem" (src/lib/sales-by-origin.ts). */
export const FUNNEL_PAID_SQL = `o.status IN ('paid', 'approved')`;
export const FUNNEL_ORDERS_WHERE = `o.b2b_offer_id IS NULL AND o.b2b_client_id IS NULL AND o.status NOT IN ('quote', 'quote_converted', 'quote_replaced')`;

/** Pedidos B2C do site por origem (só contagens). Sem orders.origin, nada a excluir por ela; sem utm, tudo "direto". */
export async function loadFunnelOrders(run: Runner, since: string): Promise<Row[]> {
  const hasOrigin = await run(`SELECT origin FROM orders LIMIT 0`).then(
    () => true,
    () => false
  );
  const local = localTimestampSql("o.created_at");
  const where = `WHERE ${FUNNEL_ORDERS_WHERE}${hasOrigin ? " AND o.origin IS NULL" : ""} AND ${local}::date >= $1::date`;
  const query = (source: string, campaign: string) => `
      SELECT ${source} AS source, ${campaign} AS campaign,
             count(*)::int AS pedidos, (count(*) FILTER (WHERE ${FUNNEL_PAID_SQL}))::int AS pagos
        FROM orders o ${where}
       GROUP BY 1, 2`;

  try {
    return await run(query(`lower(COALESCE(NULLIF(o.utm_source, ''), NULLIF(o.referrer_domain, ''), 'direto'))`, `lower(COALESCE(o.utm_campaign, ''))`), [since]);
  } catch {
    return run(query(`'direto'`, `''`), [since]).catch(() => [] as Row[]);
  }
}

/** Resumo para o admin (últimos `days` dias, Brasília). */
export async function loadFunnelSummary(days = 30, now: Date = new Date()): Promise<FunnelSummary> {
  const span = Math.min(Math.max(Math.round(days) || 30, 1), 366);
  const empty: FunnelSummary = { ready: false, days: span, bySourceStep: [], byDevice: [], byProduct: [] };

  if (!(await funnelTableReady(now.getTime()))) return empty;

  const run = await runner();
  const since = todayBR(new Date(now.getTime() - (span - 1) * 24 * 60 * 60 * 1000));
  const steps = `
    SUM(count) FILTER (WHERE step = 'entrada') AS entrada, SUM(count) FILTER (WHERE step = 'produto') AS produto,
    SUM(count) FILTER (WHERE step = 'sacola') AS sacola, SUM(count) FILTER (WHERE step = 'frete') AS frete,
    SUM(count) FILTER (WHERE step = 'checkout') AS checkout`;

  const [bySourceStep, orders, byDevice, byProduct] = await Promise.all([
    run(`SELECT source, campaign, ${steps} FROM site_funnel_counts WHERE day >= $1::date GROUP BY source, campaign ORDER BY entrada DESC NULLS LAST LIMIT 40`, [since]),
    loadFunnelOrders(run, since).catch(() => [] as Row[]),
    run(`SELECT device, ${steps} FROM site_funnel_counts WHERE day >= $1::date GROUP BY device ORDER BY device`, [since]),
    run(
      `SELECT product, SUM(count) FILTER (WHERE step = 'produto') AS produto, SUM(count) FILTER (WHERE step = 'sacola') AS sacola
         FROM site_funnel_counts WHERE day >= $1::date AND product <> '' GROUP BY product ORDER BY 2 DESC NULLS LAST LIMIT 30`,
      [since]
    ),
  ]);

  return {
    ready: true,
    days: span,
    bySourceStep: mergeOrders(bySourceStep, orders, funnelSource, (raw) => allowListed(raw, funnelListsFromEnv().campaigns)),
    byDevice: byDevice.map((row) => ({ device: String(row.device), entrada: num(row.entrada), produto: num(row.produto), sacola: num(row.sacola), frete: num(row.frete), checkout: num(row.checkout) })),
    byProduct: byProduct.map((row) => ({ product: String(row.product), produto: num(row.produto), sacola: num(row.sacola) })),
  };
}

/** Junta pedidos/pagos (origem do pedido) às etapas pela origem da lista permitida. */
export function mergeOrders(
  stepRows: Row[],
  orderRows: Row[],
  toSource: (raw: unknown) => string = (raw) => String(raw ?? ""),
  toCampaign: (raw: unknown) => string = (raw) => String(raw ?? "")
): FunnelSummary["bySourceStep"] {
  const key = (source: unknown, campaign: unknown, mapped: boolean) => (mapped ? `${toSource(source)}|${toCampaign(campaign)}` : `${String(source ?? "")}|${String(campaign ?? "")}`);
  const orders = new Map<string, { pedidos: number; pagos: number }>();
  for (const row of orderRows) {
    const k = key(row.source, row.campaign, true);
    const prev = orders.get(k) ?? { pedidos: 0, pagos: 0 };
    orders.set(k, { pedidos: prev.pedidos + num(row.pedidos), pagos: prev.pagos + num(row.pagos) });
  }

  return stepRows.map((row) => {
    const o = orders.get(key(row.source, row.campaign, false)) ?? { pedidos: 0, pagos: 0 };

    return {
      source: String(row.source),
      campaign: String(row.campaign ?? ""),
      entrada: num(row.entrada),
      produto: num(row.produto),
      sacola: num(row.sacola),
      frete: num(row.frete),
      checkout: num(row.checkout),
      pedidos: o.pedidos,
      pagos: o.pagos,
    };
  });
}
