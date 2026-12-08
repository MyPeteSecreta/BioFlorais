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
