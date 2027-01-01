/**
 * Itens por produto nos avisos à Academia (contrato ACA-3054, 30/12: reembolso da amostra por produto).
 * productKey = SKU do produto de venda normal. Na Bio o item do pedido não guarda o SKU: vem do cadastro (products.sku, lido
 * com to_jsonb para não quebrar se a coluna faltar). Sem SKU: linha sem productKey (a equipe confere).
 * Combos da Bio já são gravados produto a produto (commerce/combos.ts: a cliente escolhe cada versão): nada a abrir aqui.
 *
 * DESLIGADO até a Academia provar no banco de teste que aceita os campos novos (contrato, parte 9.6): sem a chave
 * ACADEMIA_ITENS_POR_PRODUTO=1, todos os avisos saem exatamente como antes. A decisão é tomada ao gravar na fila, então o
 * reenvio do mesmo evento manda sempre o mesmo corpo.
 */

export const itemsByProductOn = () => process.env.ACADEMIA_ITENS_POR_PRODUTO?.trim() === "1";

/** Itens de um pedido com o SKU do cadastro. Ordem fixa: o mesmo pedido lê sempre as mesmas linhas na mesma ordem. */
export const ORDER_ITEM_ROWS_SQL = `SELECT to_jsonb(p) ->> 'sku' AS sku, COALESCE(i.product_name_snapshot, p.name) AS name,
         i.qty, i.paid_qty AS "paidQty", i.unit_price_cents AS "unitCents"
    FROM order_items i LEFT JOIN products p ON p.id = i.product_id
   WHERE i.order_id = $1::uuid
   ORDER BY 1, 2, 5`;

export type ProductLine = { productKey?: string; name: string; quantity: number };
export type SampleLine = ProductLine & { unitPaidCents: number };
export type ReturnedLine = { productKey: string; quantity: number };

type ItemRow = { sku?: unknown; name?: unknown; qty?: unknown; paidQty?: unknown; unitCents?: unknown };

const keyOf = (sku: unknown) => (typeof sku === "string" && sku.trim() ? sku.trim() : undefined);
const nameOf = (name: unknown) => (typeof name === "string" && name.trim() ? name.trim() : "Produto");
// Ordem fixa e igual em qualquer máquina (sem localeCompare): o mesmo pedido gera sempre o mesmo corpo.
const byKey = (a: ProductLine, b: ProductLine) => {
  const [x, y] = [a.productKey ?? "\uffff" + a.name, b.productKey ?? "\uffff" + b.name];
  return x < y ? -1 : x > y ? 1 : 0;
};

/** Venda paga: unidades PAGAS por produto (pedido com brinde: paid_qty), uma linha por SKU, em ordem de productKey. */
export function paidProductLines(rows: readonly ItemRow[]): ProductLine[] {
  const lines = new Map<string, ProductLine>();
  for (const row of rows) {
    const quantity = Number(row.paidQty ?? row.qty);
    if (!Number.isInteger(quantity) || quantity <= 0) continue;
    const productKey = keyOf(row.sku);
    const id = productKey ? `k:${productKey.toUpperCase()}` : `n:${nameOf(row.name)}`;
    const line = lines.get(id);
    if (!line) lines.set(id, { ...(productKey ? { productKey } : {}), name: nameOf(row.name), quantity });
    else {
      line.quantity += quantity;
      // Mesmo SKU escrito diferente: fica a menor grafia, para o corpo não depender da ordem das linhas.
      if (productKey && productKey < line.productKey!) Object.assign(line, { productKey, name: nameOf(row.name) });
    }
  }
  return [...lines.values()].sort(byKey);
}

/**
 * Amostra paga: preço de UMA unidade por produto, sem frete, e a soma de quantidade × unidade igual a paidCents.
 * Unidade de preço zero (brinde) fica de fora. Centavo de arredondamento vai para uma linha de 1 unidade.
 */
export function samplePaidLines(rows: readonly ItemRow[], paidCents: number): SampleLine[] {
  const lines: SampleLine[] = [];
  for (const row of rows) {
    const quantity = Number(row.qty);
    const unitPaidCents = Number(row.unitCents);
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isInteger(unitPaidCents) || unitPaidCents <= 0) continue;
    const productKey = keyOf(row.sku);
    const same = lines.find((line) => line.productKey === productKey && line.name === nameOf(row.name) && line.unitPaidCents === unitPaidCents);
    if (same) same.quantity += quantity;
    else lines.push({ ...(productKey ? { productKey } : {}), name: nameOf(row.name), quantity, unitPaidCents });
  }
  lines.sort(byKey);

  const diff = paidCents - lines.reduce((sum, line) => sum + line.quantity * line.unitPaidCents, 0);
  if (diff !== 0 && lines.length > 0) {
    let single = lines.find((line) => line.quantity === 1 && line.unitPaidCents + diff >= 0);
    if (!single) {
      // Só 1 unidade por versão (ACA-3055) faz isto quase nunca acontecer: separa uma unidade para receber o centavo.
      const many = lines.find((line) => line.quantity > 1 && line.unitPaidCents + diff >= 0);
      if (many) {
        many.quantity -= 1;
        single = { ...many, quantity: 1 };
        lines.splice(lines.indexOf(many) + 1, 0, single);
      }
    }
    if (single) single.unitPaidCents += diff;
  }
  return lines;
}

/**
 * Devolução parcial com os produtos que voltaram (admin). Ausente ou vazio = sem itens (a Academia trava para conferência,
 * como hoje). Cada productKey precisa existir na venda e a quantidade não pode passar do que foi pago.
 */
export function parseReturnedLines(raw: unknown, sold: readonly ProductLine[]): { ok: true; items: ReturnedLine[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null || (Array.isArray(raw) && raw.length === 0)) return { ok: true, items: [] };
  if (!Array.isArray(raw) || raw.length > 50) return { ok: false, error: "Lista de produtos devolvidos inválida." };

  const returned = new Map<string, ReturnedLine>();
  for (const entry of raw as Array<Record<string, unknown> | null>) {
    const productKey = keyOf(entry?.productKey);
    const quantity = Number(entry?.quantity);
    if (!productKey || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return { ok: false, error: "Lista de produtos devolvidos inválida." };
    const soldLine = sold.find((line) => line.productKey?.toUpperCase() === productKey.toUpperCase());
    if (!soldLine) return { ok: false, error: `O produto ${productKey} não está neste pedido.` };
    const line = returned.get(soldLine.productKey!) ?? { productKey: soldLine.productKey!, quantity: 0 };
    line.quantity += quantity;
    if (line.quantity > soldLine.quantity) return { ok: false, error: `Devolução maior que o vendido de ${productKey}.` };
    returned.set(soldLine.productKey!, line);
  }
  return { ok: true, items: [...returned.values()].sort((a, b) => (a.productKey < b.productKey ? -1 : 1)) };
}
