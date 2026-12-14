/**
 * Tempos-limite do pagamento B2C (Luis 07/12, pedido #C22E9091): nada de tela em branco ou "Gerando seu Pix..." sem fim.
 *  - Cartão: o quadro do Mercado Pago (CardPayment) não avisa quando o script dele não carrega (bloqueador, antivírus, rede):
 *    sem onReady em 15 s, a tela mostra CARD_FORM_TIMEOUT_MESSAGE.
 *  - Pix: a tela espera no máximo 25 s pela rota; a rota corta a chamada ao Mercado Pago em 20 s (para responder antes da tela).
 * Puro: vale para o navegador e para o servidor.
 */

export const CARD_FORM_TIMEOUT_MS = 15_000;
export const CARD_FORM_TIMEOUT_MESSAGE =
  "O formulário do cartão não carregou neste navegador. Desative o bloqueador de anúncios ou tente outro navegador. Se preferir, pague com Pix.";

export const PIX_SCREEN_TIMEOUT_MS = 25_000;
export const PIX_PROVIDER_TIMEOUT_MS = 20_000;
export const PIX_TIMEOUT_MESSAGE =
  "O Pix demorou demais para ser gerado. Toque em \"Tentar gerar Pix novamente\" ou, se preferir, pague com cartão.";

/** Criar o pedido e cotar o frete (12/12): sem tempo-limite, a tela ficava em "Criando pedido..." ou "Calculando o frete..." sem fim. */
export const ORDER_SCREEN_TIMEOUT_MS = 45_000;
export const SHIPPING_SCREEN_TIMEOUT_MS = 25_000;
/** A rota pode ter criado o pedido mesmo sem a resposta chegar: criar pedido não cobra, por isso a frase diz só o que é certo. */
export const ORDER_NO_ANSWER_MESSAGE =
  "Não recebemos a resposta do pedido. Nada foi cobrado. Confira sua internet e toque em continuar de novo. Se repetir, fale com a gente no WhatsApp (21) 3955-3713.";
export const SHIPPING_NO_ANSWER_MESSAGE =
  "Não foi possível calcular o frete agora. Confira sua internet e digite o CEP de novo.";

/** Frase para a cliente: tempo-limite e queda de rede (TypeError do fetch) viram `noAnswer`; o resto mantém a mensagem da loja. */
export function requestErrorMessage(error: unknown, noAnswer: string): string {
  if (isTimeoutError(error) || error instanceof TypeError) return noAnswer;
  return error instanceof Error && error.message ? error.message : noAnswer;
}

/** A falha foi por tempo-limite (AbortController/AbortSignal.timeout)? */
export function isTimeoutError(error: unknown): boolean {
  const name = error && typeof error === "object" && "name" in error ? String((error as { name?: unknown }).name) : "";
  return name === "AbortError" || name === "TimeoutError";
}

/** fetch com tempo-limite; `outer` (opcional) também cancela (p.ex. a tela saiu do Pix). */
export async function fetchWithTimeout(input: string, init: RequestInit, timeoutMs: number, outer?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("tempo-limite", "TimeoutError")), timeoutMs);
  const onOuter = () => controller.abort(outer?.reason);
  outer?.addEventListener("abort", onOuter, { once: true });

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    // Alguns navegadores lançam AbortError mesmo com o motivo "TimeoutError": trate pelo motivo também.
    if (controller.signal.aborted && isTimeoutError(controller.signal.reason)) {
      throw new DOMException("tempo-limite", "TimeoutError");
    }
    throw error;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", onOuter);
  }
}

/** Lê o JSON sem estourar com resposta vazia ou HTML (erro da Vercel, proxy). */
export async function readJsonSafe<T = Record<string, unknown>>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
