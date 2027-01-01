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
import { contraAbusoOn, emailKey, phoneKey, SAMPLE_PERSON_FROM, samePersonSql } from "@/lib/partners/contra-abuso";
import { loadCandidates, type ShowcaseState } from "@/lib/b2b/showcase-state";

export const SAMPLE_ORIGIN = "amostra_criadora";

export type SampleState = ShowcaseState & {
  /** Pedidos de amostra já gravados desta criadora ou CPF quando a cota foi lida (a gravação do pedido exige o mesmo número). */
  seenOrders: number;
  /** Versões (id do produto) já compradas por esta criadora ou CPF dentro do prazo: só 1 unidade de cada versão (ACA-3055). */
  bought: Set<string>;
};

/** Só 1 unidade de cada versão por prazo (Luis, ACA-3055). Versões diferentes podem; os limites por grupo continuam. */
export const ONE_PER_VERSION = "Só 1 unidade de cada versão. Tire a unidade a mais para continuar.";
export const VERSION_ALREADY_BOUGHT = "Você já comprou a amostra desta versão neste período. Escolha outra versão.";

/** Só a criadora passa aqui (o mostruário do vendedor não): 1 unidade por versão e nunca a mesma versão de novo no prazo. */
export function checkOnePerVersion(items: unknown, bought: ReadonlySet<string>): string | null {
  if (!Array.isArray(items)) return null;
  const merged = new Map<string, number>();
  for (const raw of items) {
    const item = raw as { productId?: unknown; qty?: unknown };
    const productId = String(item?.productId ?? "");
    const qty = Number(item?.qty);
    if (!productId || !Number.isFinite(qty)) continue; // formato inválido: recusado pela conta do mostruário logo depois
    merged.set(productId, (merged.get(productId) ?? 0) + qty);
  }
  for (const [productId, qty] of merged) {
    if (qty > 1) return ONE_PER_VERSION;
    if (qty > 0 && bought.has(productId)) return VERSION_ALREADY_BOUGHT;
  }
  return null;
}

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
  // email e phone só valem com ACADEMIA_CONTRA_ABUSO=1 (mesmo e-mail ou celular divide o limite); sem a chave, ignorados.
  who: { partnerId: string; salesRuleOk: boolean; cpf?: string | null; email?: string | null; phone?: string | null },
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
  const extra = contraAbusoOn();
  const email = extra ? emailKey(who.email) : null;
  const phone = extra ? phoneKey(who.phone) : null;
  const [seen] = extra
    ? await run(`SELECT count(*)::int AS n FROM ${SAMPLE_PERSON_FROM} WHERE s.partner_id = $1 OR ${samePersonSql({ cpf: 2, email: 3, phone: 4 })}`, [
        who.partnerId,
        cpf,
        email,
        phone,
      ])
    : await run(`SELECT count(*)::int AS n FROM creator_sample_orders WHERE partner_id = $1 OR cpf = $2`, [who.partnerId, cpf]);
  const days = Math.max(maxShowcaseWindowDays(config), ...[...catalog.values()].map((entry) => entry.group.windowDays ?? 0));
  // Cancelado libera a cota; devolvido não. Pendente segura por SHOWCASE_PENDING_HOLD_MINUTES.
  const rows = await run(
    `SELECT s.partner_id, s.cpf, ${extra ? samePersonSql({ cpf: 2, email: 5, phone: 6 }) : "false"} AS same_person, i.product_id, i.qty,
            to_char(s.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS') || 'Z' AS created_at
       FROM creator_sample_orders s
       JOIN orders o ON o.id = s.order_id
       ${extra ? "LEFT JOIN customers c ON c.id = o.customer_id" : ""}
       JOIN order_items i ON i.order_id = o.id
      WHERE (s.partner_id = $1 OR ${extra ? samePersonSql({ cpf: 2, email: 5, phone: 6 }) : "s.cpf = $2"}) AND s.cancelled_at IS NULL AND o.status <> 'cancelled'
        AND s.created_at > now() - ($3::int * interval '1 day')
        AND (o.status <> 'pending' OR s.created_at > now() - ($4::int * interval '1 minute'))`,
    [who.partnerId, cpf, days, SHOWCASE_PENDING_HOLD_MINUTES, ...(extra ? [email, phone] : [])]
  );
  const usage = (match: (row: Record<string, unknown>) => boolean): ShowcaseUsageRow[] =>
    rows.filter(match).map((row) => ({ productId: String(row.product_id), qty: Number(row.qty), createdAt: new Date(String(row.created_at)) }));
  const byPartner = usage((row) => row.partner_id === who.partnerId);
  // Com a chave: a mesma pessoa = mesmo CPF, e-mail ou celular (calculado no SQL). Sem a chave: só o CPF, como antes.
  const byCpf = usage((row) => (extra ? row.same_person === true : cpf !== null && row.cpf === cpf));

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
    // Mesmo prazo e mesmas regras da cota: pendente no prazo de pagar, paga ou devolvida seguram; cancelada libera.
    bought: new Set(rows.map((row) => String(row.product_id ?? "")).filter(Boolean)),
  };
}
