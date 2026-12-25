/**
 * BIO FLORAIS B2B — "Meus orçamentos" e "Meus pedidos" do VENDEDOR (itens 34 e 35 do Luis, 25/12): as listas de TODOS os
 * clientes num lugar só. Só leitura, sempre filtrada pelo vendedor da sessão.
 *
 * O orçamento da Bio já é um pedido com status 'quote' (quote-order.ts): aqui não há tabela nem SQL novo. Salvar, reabrir,
 * imprimir, enviar e converter continuam no fluxo que já existe.
 *
 * As consultas NÃO engolem erro do banco: lista vazia por falha pareceria "você não tem pedidos".
 */

import { andNotArchived } from "@/lib/b2b/archive";
import { isUuid } from "@/lib/b2b/admin-input";
import type { SqlRunner } from "@/lib/b2b/ownership";
import { isQuoteExpired } from "@/lib/b2b/quote-order";
import { progressLabel } from "@/lib/order-tracking";

export const SELLER_LIST_LIMIT = 200;

export type SellerQuote = {
  orderId: string;
  number: string;
  offerId: string;
  clientId: string;
  clientName: string;
  clientPhone: string | null;
  createdAt: string;
  expiresAt: string | null;
  expired: boolean;
  totalCents: number;
};

/** Orçamentos pendentes dos clientes que ainda são deste vendedor (os que ele consegue reabrir), do mais novo ao mais antigo. */
export async function listSellerQuotes(run: SqlRunner, responsibleId: string): Promise<SellerQuote[]> {
  if (!isUuid(responsibleId)) return [];

  const orderOk = await andNotArchived(run, "orders", "o");
  const clientOk = await andNotArchived(run, "b2b_clients", "c");
  // to_jsonb: antes do SQL 48b a coluna quote_expires_at não existe e a validade fica em branco.
  const rows = await run(
    `SELECT o.id::text AS id, o.b2b_offer_id::text AS offer_id, o.total_cents,
            c.id::text AS client_id, c.display_name, c.phone,
            to_char(o.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            to_char((to_jsonb(o) ->> 'quote_expires_at')::timestamptz AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS expires_at
       FROM orders o
       JOIN b2b_clients c ON c.id = o.b2b_client_id
      WHERE o.b2b_responsible_id = $1::uuid AND o.status = 'quote' AND o.b2b_offer_id IS NOT NULL${orderOk}${clientOk}
        AND EXISTS (SELECT 1 FROM b2b_client_relationships r
                     WHERE r.client_id = c.id AND r.responsible_id = $1::uuid AND r.active = true AND r.unlinked_at IS NULL)
      ORDER BY o.created_at DESC LIMIT ${SELLER_LIST_LIMIT}`,
    [responsibleId]
  );

  return rows.map((row) => {
    const expiresAt = row.expires_at ? String(row.expires_at) : null;

    return {
      orderId: String(row.id),
      number: String(row.id).slice(0, 8).toUpperCase(),
      offerId: String(row.offer_id),
      clientId: String(row.client_id),
      clientName: String(row.display_name ?? "Cliente"),
      clientPhone: row.phone ? String(row.phone) : null,
      createdAt: String(row.created_at),
      expiresAt,
      expired: isQuoteExpired(expiresAt),
      totalCents: Number(row.total_cents ?? 0),
    };
  });
}

export type SellerOrder = {
  orderId: string;
  number: string;
  clientName: string;
  createdAt: string;
  totalCents: number;
  statusLabel: string;
  paymentLabel: string | null;
  launched: boolean;
};

const PAYMENT_LABEL: Record<string, string> = { pix: "Pix", card: "Cartão", boleto: "Boleto" };

/** Situação para o vendedor. O boleto a prazo é separado e enviado ANTES de pago (boleto-release.ts): mostra as duas coisas. */
export function sellerOrderStatusLabel(order: { status: string; fulfillmentStatus: string; paymentMethod: string | null }): string {
  const { status, fulfillmentStatus, paymentMethod } = order;
  const label = fulfillmentStatus === "completed" ? progressLabel(status, "delivered") : progressLabel(status, fulfillmentStatus);

  if (status !== "pending" || paymentMethod !== "boleto" || label === "Cancelado") return label;
  if (fulfillmentStatus === "paid_to_prepare") return "Liberado para separação · boleto em aberto";

  return label === "Aguardando pagamento" ? label : `${label} · boleto em aberto`;
}

/** Pedidos B2B deste vendedor (lançados por ele ou feitos pelo cliente no link). Sem orçamentos e sem mostruário (não tem oferta). */
export async function listSellerOrders(run: SqlRunner, responsibleId: string): Promise<SellerOrder[]> {
  if (!isUuid(responsibleId)) return [];

  const orderOk = await andNotArchived(run, "orders", "o");
  const rows = await run(
    `SELECT o.id::text AS id, o.status, o.fulfillment_status, o.payment_method, o.total_cents, c.display_name,
            to_jsonb(o) ->> 'origin' AS origin,
            to_char(o.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
       FROM orders o
       LEFT JOIN b2b_clients c ON c.id = o.b2b_client_id
      WHERE o.b2b_responsible_id = $1::uuid AND o.b2b_offer_id IS NOT NULL
        AND o.status NOT IN ('quote', 'quote_converted', 'quote_replaced')${orderOk}
      ORDER BY o.created_at DESC LIMIT ${SELLER_LIST_LIMIT}`,
    [responsibleId]
  );

  return rows.map((row) => {
    const paymentMethod = row.payment_method ? String(row.payment_method) : null;

    return {
      orderId: String(row.id),
      number: String(row.id).slice(0, 8).toUpperCase(),
      clientName: String(row.display_name ?? "Cliente"),
      createdAt: String(row.created_at),
      totalCents: Number(row.total_cents ?? 0),
      statusLabel: sellerOrderStatusLabel({
        status: String(row.status ?? ""),
        fulfillmentStatus: String(row.fulfillment_status ?? ""),
        paymentMethod,
      }),
      paymentLabel: paymentMethod ? PAYMENT_LABEL[paymentMethod] ?? null : null,
      launched: row.origin === "vendedor",
    };
  });
}
