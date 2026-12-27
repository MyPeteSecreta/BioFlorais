/**
 * Erros do formulário do cartão do Mercado Pago (Luis, 27/12, TEC-2701): separa o que derruba o formulário do que é só aviso.
 * O código que sai daqui ainda passa pela lista fechada de src/lib/checkout/etapas.ts antes de ser gravado.
 */

/** Causa documentada do erro (Checkout Bricks, "Possible errors"); "outro" quando não vem como código. */
export function cardFormCause(error: unknown): string {
  const cause = error && typeof error === "object" ? (error as { cause?: unknown }).cause : null;

  return typeof cause === "string" && /^[a-z_]{1,60}$/.test(cause) ? cause : "outro";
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
