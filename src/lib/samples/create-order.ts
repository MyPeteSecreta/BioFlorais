/**
 * Grava o pedido de amostra. Numa transação só: trava a criadora e o CPF, confere que nenhum pedido novo dos dois entrou desde a
 * leitura da cota (seenOrders) e grava cliente, endereço, pedido, itens e creator_sample_orders num comando único. Ou entra
 * tudo, ou nada. Sem cupom, CRED ou promoção: o desconto é zero e não há campo para eles.
 */

import { randomUUID } from "node:crypto";

import { neon } from "@neondatabase/serverless";

import { contraAbusoOn, emailKey, phoneKey, SAMPLE_PERSON_FROM, samePersonSql } from "@/lib/partners/contra-abuso";
import { SAMPLE_ORIGIN } from "@/lib/samples/state";

export type TxRunner = (queries: Array<[text: string, params: unknown[]]>) => Promise<Array<Array<Record<string, unknown>>>>;

export const appTxRunner: TxRunner = async (queries) => {
  const sql = neon(process.env.DATABASE_URL!);
  return (await sql.transaction(queries.map(([text, params]) => sql.query(text, params)), { isolationLevel: "ReadCommitted" })) as Array<
    Array<Record<string, unknown>>
  >;
};

export type SampleOrderInput = {
  passId: string;
  partnerId: string;
  seenOrders: number;
  buyer: { name: string; email: string; phone: string; cpf: string };
  address: { cep: string; street: string; number: string; complement: string | null; district: string; city: string; state: string };
  lines: Array<{ productId: string; qty: number; unitPriceCents: number; name: string }>;
  subtotalCents: number;
  shipping: { serviceName: string; priceCents: number };
  paymentMethod: "pix" | "card";
  installments: number;
  /** Resposta da Academia (contrato contra abuso, parte 2). Só gravado com ACADEMIA_CONTRA_ABUSO=1 e o SQL 64b. */
  twoValidProfiles?: boolean;
};

/** Id do pedido, ou null quando outro pedido da mesma criadora/CPF entrou antes (refazer a cotação). */
export async function createSampleOrder(tx: TxRunner, input: SampleOrderInput): Promise<string | null> {
  const orderId = randomUUID();
  const { buyer, address, shipping } = input;
  const adjustments = JSON.stringify({
    version: 1,
    creatorSample: true,
    observation: "AMOSTRA DE CRIADORA",
    paymentMethod: input.paymentMethod,
    installments: input.installments,
  });
  // Sempre na mesma ordem, para dois pedidos cruzados não travarem um ao outro.
  // Com a chave (ACA-3064): mesmo e-mail ou celular também divide o limite, então também trava (e conta) por eles.
  const extra = contraAbusoOn();
  const email = extra ? emailKey(buyer.email) : null;
  const phone = extra ? phoneKey(buyer.phone) : null;
  const locks = [
    `amostra:cpf:${buyer.cpf}`,
    `amostra:parceira:${input.partnerId}`,
    ...(email ? [`amostra:email:${email}`] : []),
    ...(phone ? [`amostra:fone:${phone}`] : []),
  ].sort();
  // O MESMO número que loadSampleState leu (state.ts): sem a chave, a conta de antes; com ela, também por e-mail e celular.
  const gate = extra
    ? `SELECT count(*) FROM ${SAMPLE_PERSON_FROM} WHERE s.partner_id = $1 OR ${samePersonSql({ cpf: 2, email: 23, phone: 24 })}`
    : "SELECT count(*) FROM creator_sample_orders WHERE partner_id = $1 OR cpf = $2";

  const results = await tx([
    ...locks.map((key): [string, unknown[]] => ["SELECT pg_advisory_xact_lock(hashtext($1))", [key]]),
    [
      `WITH gate AS (
         SELECT 1 WHERE (${gate}) = $3::int
       ), c AS (
         INSERT INTO customers (person_type, name, email, phone, cpf) SELECT 'pf', $4, $5, $6, $2 FROM gate RETURNING id
       ), a AS (
         INSERT INTO addresses (customer_id, cep, street, number, complement, district, city, state)
         SELECT id, $7, $8, $9, $10, $11, $12, $13 FROM c RETURNING id, customer_id
       ), o AS (
         INSERT INTO orders (id, customer_id, shipping_address_id, shipping_service_name, status, fulfillment_status, subtotal_cents,
                             discount_cents, shipping_cents, shipping_cost_cents, total_cents, payment_method,
                             payment_method_discount_cents, commercial_adjustments_json, origin)
         SELECT $14::uuid, customer_id, id, $15, 'pending', 'awaiting_payment', $16::int, 0, $17::int, $17::int, $16::int + $17::int, $18, 0, $19, $20
           FROM a RETURNING id
       ), i AS (
         INSERT INTO order_items (order_id, product_id, qty, unit_price_cents, paid_qty, bonus_qty, physical_qty, product_name_snapshot)
         SELECT o.id, l.product_id, l.qty, l.price, l.qty, 0, l.qty, l.name
           FROM o, jsonb_to_recordset($21::jsonb) AS l(product_id uuid, qty int, price int, name text) RETURNING 1
       ), s AS (
         INSERT INTO creator_sample_orders (order_id, pass_id, partner_id, cpf${extra ? ", two_valid_profiles" : ""})
         SELECT id, $22, $1, $2${extra ? ", $25::boolean" : ""} FROM o RETURNING 1
       )
       SELECT id FROM o`,
      [
        input.partnerId, buyer.cpf, input.seenOrders, buyer.name, buyer.email, buyer.phone,
        address.cep, address.street, address.number, address.complement, address.district, address.city, address.state,
        orderId, shipping.serviceName, input.subtotalCents, shipping.priceCents, input.paymentMethod, adjustments, SAMPLE_ORIGIN,
        JSON.stringify(input.lines.map((line) => ({ product_id: line.productId, qty: line.qty, price: line.unitPriceCents, name: line.name }))),
        input.passId,
        ...(extra ? [email, phone, input.twoValidProfiles === true] : []),
      ],
    ],
  ]);

  return results.at(-1)?.[0]?.id ? orderId : null;
}
