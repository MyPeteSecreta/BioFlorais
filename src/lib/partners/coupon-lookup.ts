/**
 * Consulta do cupom da criadora na Academia (27/12): separa "código não vale" de "não consegui consultar".
 *  - A Academia responde 200 com valid:false quando o código não existe, venceu ou está inativo: a consulta FUNCIONOU.
 *  - Falha real = rede, tempo esgotado, credencial ou erro da Academia: aí o pedido avisa, e ela procura pelo código digitado.
 * Antes, os dois casos viravam falha, e um código inexistente gerava um aviso que a Academia recusa e fica preso na fila.
 */

export class PartnerCouponInvalidError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PartnerCouponInvalidError";
  }
}

/** Tamanho que a Academia aceita (validate-coupon): fora disso ela responde 400, e o código não existe mesmo. */
export const partnerCodeHasValidLength = (code: string) => code.length >= 2 && code.length <= 60;

export type PartnerLookup<T> = { partner: T | null; lookupFailed: boolean; refused: string | null };

export async function lookupPartnerCoupon<T>(resolve: () => Promise<T | null>): Promise<PartnerLookup<T>> {
  try {
    return { partner: await resolve(), lookupFailed: false, refused: null };
  } catch (error) {
    return {
      partner: null,
      lookupFailed: !(error instanceof PartnerCouponInvalidError),
      refused: error instanceof Error ? error.message : "cupom recusado",
    };
  }
}
