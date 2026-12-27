/**
 * Passos da cliente no cartão B2C (Luis, 27/12, TEC-2701): 13 de 17 pedidos de cartão não pagos não tinham NENHUM registro, e não dava
 * para separar "o formulário não abriu" de "desistiu". Grava em order_events (SQL 23b, já no ar) um passo de cada tipo por pedido.
 *  - Só nomes de passo e códigos desta lista: nunca número, validade, CVV, bandeira, primeiros dígitos, nome, e-mail ou texto livre.
 *  - O que o navegador manda e não está na lista vira "outro" ou é recusado. Registrar nunca atrapalha o pagamento.
 *  - A cliente não vê estes passos no acompanhamento; a equipe vê no histórico do pedido.
 */

export const CARD_STEP_PREFIX = "card_step_";

/** Passos que a TELA pode mandar. */
export const CARD_SCREEN_STEPS = ["opened", "ready", "timeout", "typing", "form_error", "submitted", "no_answer"] as const;
/** Falha nossa ou de rede no servidor (a recusa do banco já fica em payments). */
export type CardStep = (typeof CARD_SCREEN_STEPS)[number] | "server_error";

/** Causas documentadas do formulário do Mercado Pago (Checkout Bricks, "Possible errors"). */
export const CARD_FORM_CAUSES = [
  "fields_setup_failed", "get_payment_methods_failed", "card_token_creation_failed", "get_identification_types_failed",
  "get_card_bin_payment_methods_failed", "get_card_issuers_failed", "get_payment_installments_failed", "missing_payment_information",
  "settings_empty", "missing_amount_property", "missing_required_callbacks", "missing_container_id", "missing_locale_property",
  "incorrect_initialization",
] as const;

const SERVER_CODES = ["mp_sem_resposta", "mp_resposta_invalida", "erro_interno"] as const;
const DEVICES = ["celular", "computador"] as const;

export type CardDevice = (typeof DEVICES)[number];

export function isCardScreenStep(value: unknown): value is (typeof CARD_SCREEN_STEPS)[number] {
  return typeof value === "string" && (CARD_SCREEN_STEPS as readonly string[]).includes(value);
}

/** Código fora da lista não passa como veio: vira "outro" (ninguém consegue gravar texto livre no pedido). */
export function safeCardCode(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  const known: readonly string[] = [...CARD_FORM_CAUSES, ...SERVER_CODES];
  return typeof value === "string" && known.includes(value) ? value : "outro";
}

/** Causa do erro do formulário, já limpa. */
export function cardFormCause(error: unknown): string {
  return safeCardCode(error && typeof error === "object" ? (error as { cause?: unknown }).cause : null) ?? "outro";
}

/** O formulário inteiro falhou? Só "non_critical" garante que ele continua na tela. */
export function isCriticalFormError(error: unknown): boolean {
  return !(error && typeof error === "object" && (error as { type?: unknown }).type === "non_critical");
}

export const CARD_FORM_FAILED_MESSAGE = "Não foi possível carregar o formulário do cartão. Atualize a página ou pague com Pix.";
export const CARD_FIELDS_MESSAGE = "Não foi possível confirmar os dados do cartão. Confira o número, a validade, o CVV e as parcelas e tente de novo.";

/** Aviso para um erro que não derruba o formulário; null = nada a dizer (a cliente ainda está digitando). */
export function nonCriticalFormMessage(cause: string): string | null {
  return cause === "card_token_creation_failed" || cause === "missing_payment_information" ? CARD_FIELDS_MESSAGE : null;
}

/** Categoria da falha no servidor, sem a mensagem do erro. */
export function serverCardErrorCode(error: unknown): (typeof SERVER_CODES)[number] {
  const message = error instanceof Error ? error.message : "";
  if (error instanceof TypeError || /fetch failed|timeout|ECONN|network/i.test(message)) return "mp_sem_resposta";
  if (/Mercado Pago did not return/.test(message)) return "mp_resposta_invalida";
  return "erro_interno";
}

type SqlRunner = (text: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>;

/**
 * Grava o passo uma vez por pedido (e por código). Só pedido B2C de cartão, ainda não pago e das últimas 24 h: o endereço é público e
 * não serve para escrever em pedido antigo, pago ou de lojista. Devolve false em qualquer falha.
 */
export async function recordCardStep(run: SqlRunner, input: { orderId: string; step: CardStep; code?: unknown; device?: unknown }): Promise<boolean> {
  const device = DEVICES.includes(input.device as CardDevice) ? String(input.device) : null;
  const note = [device, safeCardCode(input.code)].filter(Boolean).join(" · ") || null;

  try {
    const rows = await run(
      `INSERT INTO order_events (order_id, event, note, created_by)
       SELECT o.id, $2::text, $3::text, 'site'
         FROM orders o
        WHERE o.id = $1::uuid AND o.payment_method = 'card' AND o.status IN ('pending', 'checkout_pending')
          AND o.b2b_client_id IS NULL AND o.b2b_offer_id IS NULL AND o.created_at > now() - interval '24 hours'
          AND NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id = o.id AND e.event = $2::text AND e.note IS NOT DISTINCT FROM $3::text)
       RETURNING id`,
      [input.orderId, `${CARD_STEP_PREFIX}${input.step}`, note]
    );
    return rows.length > 0;
  } catch (error) {
    console.error("[card-steps] não gravou", error instanceof Error ? error.name : "erro");
    return false;
  }
}
