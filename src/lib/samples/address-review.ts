/**
 * Amostras, mesmo endereço com CPF diferente (ACA-3064, regra do Luis 31/12). Só com ACADEMIA_CONTRA_ABUSO=1 e o SQL 64b.
 * Endereço = CEP + número (só letras e dígitos). Outra criadora (outro CPF) já pediu amostra para o mesmo endereço:
 * - libera sozinho só se as DUAS têm dois perfis válidos (a de agora pela Academia; a outra pelo que ficou gravado no pedido dela);
 * - ou se a equipe já liberou esta criadora para este endereço;
 * - senão fica pendente para a equipe (painel /admin/amostras-conferencia). Nunca recusa sozinho.
 * Limitação: prédio com vários apartamentos (mesmo número, complemento diferente) também cai na conferência.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";

export const REVIEW_MESSAGE =
  "Recebemos seu pedido de amostras. A equipe faz uma conferência rápida do endereço e te avisa; depois é só voltar e finalizar.";

export const numberKey = (value: unknown) => String(value ?? "").toLowerCase().replace(/[^0-9a-z]/g, "");
const NUMBER_SQL = (column: string) => `regexp_replace(lower(coalesce(${column}, '')), '[^0-9a-z]', '', 'g')`;
const CEP_SQL = (column: string) => `regexp_replace(coalesce(${column}, ''), '\\D', '', 'g')`;

export type ReviewInput = { partnerId: string; cpf: string; cep: string; number: string; twoValidProfiles: boolean };

/** "livre" = pode gravar o pedido; "pendente" = ficou (ou já estava) na fila da equipe. Erro de banco lança. */
export async function checkAddressReview(run: SqlRunner, input: ReviewInput): Promise<"livre" | "pendente"> {
  const cep = input.cep.replace(/\D/g, "");
  const number = numberKey(input.number);
  if (cep.length !== 8 || !number) return "livre";

  const others = await run(
    `SELECT DISTINCT s.partner_id, s.two_valid_profiles
       FROM creator_sample_orders s
       JOIN orders o ON o.id = s.order_id
       JOIN addresses a ON a.id = o.shipping_address_id
      WHERE s.cancelled_at IS NULL AND o.status <> 'cancelled'
        AND s.partner_id <> $1 AND s.cpf <> $2
        AND ${CEP_SQL("a.cep")} = $3 AND ${NUMBER_SQL("a.number")} = $4`,
    [input.partnerId, input.cpf, cep, number]
  );
  if (others.length === 0) return "livre";
  if (input.twoValidProfiles && others.every((row) => row.two_valid_profiles === true)) return "livre";

  const [released] = await run(
    `SELECT 1 AS ok FROM creator_sample_reviews WHERE partner_id = $1 AND cep = $2 AND number_key = $3 AND status = 'liberado' LIMIT 1`,
    [input.partnerId, cep, number]
  );
  if (released) return "livre";

  // Uma pendência por criadora e endereço: pedir de novo não duplica a fila.
  await run(
    `INSERT INTO creator_sample_reviews (partner_id, cpf, cep, number_key, other_partner_id)
     SELECT $1, $2, $3, $4, $5
      WHERE NOT EXISTS (SELECT 1 FROM creator_sample_reviews WHERE partner_id = $1 AND cep = $3 AND number_key = $4 AND status = 'pendente')`,
    [input.partnerId, input.cpf, cep, number, String(others[0].partner_id)]
  );
  return "pendente";
}

export type PendingReview = { id: string; partnerId: string; cpfEnd: string; cep: string; number: string; otherPartnerId: string | null; createdAt: string };

/** Painel: pendências mais antigas primeiro. CPF só com o final. Sem o SQL 64b: null. */
export async function listPendingReviews(run: SqlRunner): Promise<PendingReview[] | null> {
  const [table] = await run(`SELECT to_regclass('public.creator_sample_reviews') IS NOT NULL AS ok`, []);
  if (table?.ok !== true) return null;

  const rows = await run(
    `SELECT id, partner_id, right(cpf, 2) AS cpf_end, cep, number_key, other_partner_id,
            to_char(created_at AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') AS created_at
       FROM creator_sample_reviews WHERE status = 'pendente' ORDER BY created_at LIMIT 200`,
    []
  );
  return rows.map((row) => ({
    id: String(row.id),
    partnerId: String(row.partner_id),
    cpfEnd: String(row.cpf_end),
    cep: String(row.cep),
    number: String(row.number_key),
    otherPartnerId: row.other_partner_id ? String(row.other_partner_id) : null,
    createdAt: String(row.created_at),
  }));
}

/** A equipe libera: a próxima tentativa da criadora para este endereço passa. true = liberou agora. */
export async function releaseReview(run: SqlRunner, id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const rows = await run(
    `UPDATE creator_sample_reviews SET status = 'liberado', released_at = now() WHERE id = $1::uuid AND status = 'pendente' RETURNING id`,
    [id]
  );
  return rows.length > 0;
}
