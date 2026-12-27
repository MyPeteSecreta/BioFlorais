/**
 * Medidas das etapas da compra (TEC-2702, 27/12), com os mesmos nomes nas 3 lojas: mostram em que ponto o cliente para, sem saber quem é.
 * Guarda SÓ: loja, etapa, código de lista fechada, faixa da largura da tela, número do pedido (se já existir), a hora do servidor e a
 * `visita`: número aleatório que vive só na sessão do navegador (some ao fechar a aba), sem ligação com a pessoa.
 * Nunca nome, e-mail, telefone, CPF, endereço, dado do cartão, código Pix, texto de erro, IP ou endereço da página.
 *
 * DESLIGADO por padrão. Ligar: rodar o SQL (sql/checkout_etapas.sql) e pôr NEXT_PUBLIC_CHECKOUT_ETAPAS_ON=1 na Vercel com novo deploy.
 * Só B2C: o checkout do lojista não entra, para não misturar os números.
 */

export const CHECKOUT_SHOP = "bio";

export const checkoutEtapasOn = () => process.env.NEXT_PUBLIC_CHECKOUT_ETAPAS_ON === "1";

/** Etapas que a TELA pode mandar. "pago" fica de fora: só o servidor grava, na confirmação do pagamento. */
export const SCREEN_STEPS = [
  "checkout_aberto",
  "botao_visivel",
  "dados_ok",
  "entrega_ok",
  "forma_escolhida",
  "pedido_criado",
  "cartao_aberto",
  "cartao_pronto",
  "cartao_enviado",
  "cartao_recusado",
  "erro_tecnico",
  "pix_gerado",
  "pix_copiado",
] as const;

export type ScreenStep = (typeof SCREEN_STEPS)[number];

const METHOD_CODES = ["pix", "cartao"] as const;

/** Motivos de recusa documentados pelo Mercado Pago (API de Orders; os cc_rejected_* são da API antiga). */
const REFUSAL_CODES = [
  "bad_filled_card_data",
  "card_disabled",
  "insufficient_amount",
  "card_insufficient_amount",
  "required_call_for_authorize",
  "invalid_installments",
  "max_attempts_exceeded",
  "high_risk",
  "rejected_by_issuer",
  "amount_limit_exceeded",
  "invalid_card_token",
  "rejected_high_risk",
  "bad_filled_security_code",
  "bad_filled_date",
  "too_many_attempts",
  "cc_rejected_high_risk",
  "cc_rejected_insufficient_amount",
  "cc_rejected_other_reason",
  "cc_rejected_duplicated_payment",
] as const;

const ERROR_CODES = [
  "rede",
  "pedido_falhou",
  "pix_falhou",
  "cartao_falhou",
  "mp_resposta_invalida",
  "formulario_nao_abriu",
  // Causas documentadas do formulário do Mercado Pago (Checkout Bricks, "Possible errors").
  "fields_setup_failed",
  "get_payment_methods_failed",
  "card_token_creation_failed",
  "get_identification_types_failed",
  "get_card_bin_payment_methods_failed",
  "get_card_issuers_failed",
  "get_payment_installments_failed",
  "missing_payment_information",
] as const;

/** Código limpo: null nas etapas sem código; fora da lista vira "outro" (ninguém grava texto livre). */
export function cleanStepCode(step: ScreenStep, value: unknown): string | null {
  const known: readonly string[] | null =
    step === "forma_escolhida" ? METHOD_CODES : step === "cartao_recusado" ? REFUSAL_CODES : step === "erro_tecnico" ? ERROR_CODES : null;

  if (!known) return null;

  return typeof value === "string" && known.includes(value) ? value : "outro";
}

export const SCREEN_RANGES = ["ate_374", "375_429", "430_767", "768_mais"] as const;

export function screenRange(width: number): (typeof SCREEN_RANGES)[number] {
  if (width < 375) return "ate_374";
  if (width < 430) return "375_429";
  if (width < 768) return "430_767";

  return "768_mais";
}

/** O que aconteceu com o cartão, pela resposta da nossa rota: recusa do banco ou falha técnica. Só devolve códigos. */
export function cardFailure(httpStatus: number, data: unknown): { step: "cartao_recusado" | "erro_tecnico"; code: string } {
  const body = (data && typeof data === "object" ? data : {}) as {
    statusDetail?: unknown;
    details?: { status_detail?: unknown; transactions?: { payments?: Array<{ status_detail?: unknown }> }; errors?: Array<{ code?: unknown }> };
  };
  const detail =
    body.statusDetail ?? body.details?.transactions?.payments?.[0]?.status_detail ?? body.details?.status_detail ?? body.details?.errors?.[0]?.code;
  const known = typeof detail === "string" && (REFUSAL_CODES as readonly string[]).includes(detail);

  // 402 = o Mercado Pago recusou o pagamento; 2xx sem aprovação também é recusa.
  if (known || httpStatus === 402 || (httpStatus >= 200 && httpStatus < 300)) {
    return { step: "cartao_recusado", code: cleanStepCode("cartao_recusado", detail) ?? "outro" };
  }

  return { step: "erro_tecnico", code: httpStatus === 502 ? "mp_resposta_invalida" : "cartao_falhou" };
}

type SqlRunner = (text: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Grava uma etapa vinda da tela. Pedido só entra se existir, for do B2C e tiver menos de 24 h. Falha (ou tabela ausente) = false. */
export async function recordScreenStep(run: SqlRunner, input: { etapa?: unknown; codigo?: unknown; tela?: unknown; visita?: unknown; pedidoId?: unknown }): Promise<boolean> {
  if (typeof input.etapa !== "string" || !(SCREEN_STEPS as readonly string[]).includes(input.etapa)) return false;

  const hasOrder = input.pedidoId !== undefined && input.pedidoId !== null && input.pedidoId !== "";

  if (hasOrder && (typeof input.pedidoId !== "string" || !UUID.test(input.pedidoId))) return false;

  const step = input.etapa as ScreenStep;
  const range = (SCREEN_RANGES as readonly unknown[]).includes(input.tela) ? input.tela : null;
  const visit = typeof input.visita === "string" && UUID.test(input.visita) ? input.visita.toLowerCase() : null;

  try {
    const rows = await run(
      `INSERT INTO checkout_etapas (loja, etapa, codigo, tela, pedido_id, visita)
       SELECT $1::text, $2::text, $3::text, $4::text, $5::uuid, $6::text
        WHERE $5::uuid IS NULL
           OR EXISTS (SELECT 1 FROM orders o
                       WHERE o.id = $5::uuid AND o.b2b_client_id IS NULL AND o.b2b_offer_id IS NULL
                         AND o.created_at > now() - interval '24 hours')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [CHECKOUT_SHOP, step, cleanStepCode(step, input.codigo), range, hasOrder ? input.pedidoId : null, visit]
    );

    return rows.length > 0;
  } catch {
    return false;
  }
}

/** "pago", só pelo servidor e uma vez por pedido: exige o pedido pago no banco e já acompanhado desde a criação (pedido_criado). */
export async function recordPaidStep(run: SqlRunner, orderId: string): Promise<boolean> {
  try {
    const rows = await run(
      `INSERT INTO checkout_etapas (loja, etapa, pedido_id, visita)
       SELECT $1::text, 'pago', o.id,
              (SELECT v.visita FROM checkout_etapas v WHERE v.pedido_id = o.id AND v.etapa = 'pedido_criado' LIMIT 1)
         FROM orders o
        WHERE o.id = $2::uuid AND o.status = 'paid'
          AND EXISTS (SELECT 1 FROM checkout_etapas e WHERE e.pedido_id = o.id AND e.etapa = 'pedido_criado')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [CHECKOUT_SHOP, orderId]
    );

    return rows.length > 0;
  } catch {
    return false;
  }
}
