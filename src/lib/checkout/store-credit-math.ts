/**
 * Crédito +25% da Academia Angel Blanc no site da Bio (plano de 10/12): a criadora troca saldo por um código CRED… que vale
 * 125% do saldo usado. Funções puras (servidor e checkout fazem a mesma conta).
 *
 * Regras (Mestre/Luis, Rodada 2 de 10/12):
 *  - crédito NÃO junta com cupom (comercial nem de criadora); a promoção do site continua valendo;
 *  - o crédito paga produtos E frete; a NF mostra o crédito como desconto;
 *  - Pix: o desconto normal do Pix vale sobre os produtos; se o crédito cobre o resto, o pedido sai com total 0;
 *  - o que sobrar do crédito volta ao saldo da criadora (a Academia faz a conta com o valor usado).
 */

import { pixDiscountCents } from "@/lib/checkout/benefits";

/** Código gerado pela Academia: CRED + 6 a 12 letras/números. */
export function isStoreCreditCode(code: unknown): boolean {
  return typeof code === "string" && /^CRED[A-Z0-9]{6,12}$/.test(code.trim().toUpperCase());
}

export function normalizeStoreCreditCode(code: unknown): string {
  return typeof code === "string" ? code.trim().toUpperCase() : "";
}

export type StoreCreditSplit = {
  /** Quanto do crédito este pedido usa (produtos + frete). É o "usedCents" da baixa. */
  creditCents: number;
  /** Desconto do Pix (0 no cartão ou quando o crédito cobre tudo sem Pix). */
  paymentMethodDiscountCents: number;
  /** O que a cliente ainda paga (0 = pedido pago só com o crédito). */
  totalCents: number;
  coversAll: boolean;
};

/**
 * @param merchandiseCents produtos depois das promoções (sem cupom, sem Pix)
 * @param shippingCents frete cobrado da cliente
 * @param creditValueCents quanto o código vale (resposta "consultar" da Academia)
 * @param paymentMethod forma escolhida no checkout ("pix" tem desconto)
 */
export function splitStoreCredit(input: {
  merchandiseCents: number;
  shippingCents: number;
  creditValueCents: number;
  paymentMethod: string | null | undefined;
}): StoreCreditSplit {
  const merchandise = Math.max(0, Math.round(input.merchandiseCents));
  const shipping = Math.max(0, Math.round(input.shippingCents));
  const value = Math.max(0, Math.round(input.creditValueCents));
  const base = merchandise + shipping;

  // Crédito cobre tudo sem precisar do Pix: usa só o necessário, sem forma de pagamento.
  if (value >= base) {
    return { creditCents: base, paymentMethodDiscountCents: 0, totalCents: 0, coversAll: true };
  }

  const pix = input.paymentMethod === "pix" ? pixDiscountCents(merchandise) : 0;
  const due = Math.max(0, merchandise - pix + shipping);
  const creditCents = Math.min(value, due);

  return {
    creditCents,
    paymentMethodDiscountCents: pix,
    totalCents: due - creditCents,
    coversAll: due - creditCents === 0,
  };
}
