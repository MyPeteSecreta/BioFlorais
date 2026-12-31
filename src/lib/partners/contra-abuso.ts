/**
 * Contra abuso (ACA-3063/3064, contrato 06_CONSTRUCAO_ACADEMIA_PORTAL/CONTRATO_CONTRA_ABUSO_31_12.md). Molde: My Pet 55b0039.
 *
 * DESLIGADO por padrão: sem ACADEMIA_CONTRA_ABUSO=1 a loja fica igual à d554d0f. Só ligar DEPOIS da Academia nova no ar com o
 * SQL 16 (Academia antiga ignora selfPurchase e paga a comissão) e do sql/b2b/64b rodado neste banco.
 *
 * Compra própria: a loja só compara com o que ela mesma já tem da dona do cupom, as compras de amostra dela (CPF, e-mail e
 * celular). Criadora que nunca comprou amostra na Bio, ou que comprou com outro CPF/e-mail/celular, NÃO é reconhecida.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";

export const contraAbusoOn = () => process.env.ACADEMIA_CONTRA_ABUSO?.trim() === "1";

/** Só dígitos; celular com 55 na frente vira o número nacional (10 ou 11 dígitos). Vazio = null (nunca casa). */
export function phoneKey(value: unknown): string | null {
  let digits = String(value ?? "").replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) digits = digits.slice(2);
  return digits.length >= 10 ? digits : null;
}

export function emailKey(value: unknown): string | null {
  const email = String(value ?? "").trim().toLowerCase();
  return email.includes("@") ? email : null;
}

export function cpfKey(value: unknown): string | null {
  const cpf = String(value ?? "").replace(/\D/g, "");
  return cpf.length === 11 ? cpf : null;
}

/** Mesma regra no SQL: celular gravado só com dígitos, sem o 55. */
export const SQL_PHONE = (column: string) =>
  `(CASE WHEN length(regexp_replace(coalesce(${column}, ''), '\\D', '', 'g')) IN (12, 13) AND regexp_replace(coalesce(${column}, ''), '\\D', '', 'g') LIKE '55%'
         THEN substr(regexp_replace(coalesce(${column}, ''), '\\D', '', 'g'), 3) ELSE regexp_replace(coalesce(${column}, ''), '\\D', '', 'g') END)`;

/** Na Bio, customers.email é NOT NULL e customers.phone pode ser vazio (schema.ts); o pedido de amostra grava os dois. */
export const SAMPLE_PERSON_FROM = `creator_sample_orders s JOIN orders o ON o.id = s.order_id LEFT JOIN customers c ON c.id = o.customer_id`;

/**
 * Amostras (ACA-3064, só com a chave): mesmo CPF, e-mail OU celular divide o limite. Pedaço de SQL sobre SAMPLE_PERSON_FROM;
 * os números são os dos parâmetros ($n) de cada consulta. A leitura da cota (state.ts) e a trava da gravação (create-order.ts)
 * usam o MESMO pedaço: os dois números têm de bater.
 */
export function samePersonSql(at: { cpf: number; email: number; phone: number }): string {
  return `(s.cpf = $${at.cpf} OR lower(c.email) = $${at.email} OR ${SQL_PHONE("c.phone")} = $${at.phone})`;
}

/**
 * A compradora é a dona do cupom? Sim quando o CPF, o e-mail ou o celular dela é o de alguma compra de amostra desta criadora
 * (cancelada também conta: é a mesma pessoa). Sem a tabela de amostras: não.
 */
export async function isSelfPurchase(run: SqlRunner, partnerId: string, buyer: { cpf?: unknown; email?: unknown; phone?: unknown }): Promise<boolean> {
  const [table] = await run(`SELECT to_regclass('public.creator_sample_orders') IS NOT NULL AS ok`, []);
  if (table?.ok !== true) return false;

  const [row] = await run(
    `SELECT EXISTS (SELECT 1 FROM ${SAMPLE_PERSON_FROM} WHERE s.partner_id = $1 AND ${samePersonSql({ cpf: 2, email: 3, phone: 4 })}) AS hit`,
    [partnerId, cpfKey(buyer.cpf), emailKey(buyer.email), phoneKey(buyer.phone)]
  );
  return row?.hit === true;
}
