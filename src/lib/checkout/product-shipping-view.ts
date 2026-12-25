/**
 * Frete mostrado na página do produto (B2C): aplica a regra única do checkout (shipping-b2c.ts) sobre a cotação cheia, para a página,
 * a sacola e o checkout mostrarem o MESMO valor. Só apresentação: quem cobra continua sendo o servidor.
 */

import { computeB2CShipping, ufFromCep } from "@/lib/checkout/shipping-b2c";

export type ProductShippingOption = { serviceName: string; priceCents: number; etaDays: number };
export type ProductShippingLine = { serviceName: string; etaDays: number; customerCents: number; free: boolean };

export function productShippingView(input: { options: ProductShippingOption[]; cep: string; subtotalCents: number }): { cheapest: ProductShippingLine; fastest: ProductShippingLine | null } | null {
  const options = input.options.filter((option) => Number.isFinite(option.priceCents));

  if (options.length === 0) return null;

  const cheapest = [...options].sort((a, b) => a.priceCents - b.priceCents)[0];
  const fastest = [...options].sort((a, b) => a.etaDays - b.etaDays || a.priceCents - b.priceCents)[0];
  const uf = ufFromCep(input.cep);
  const line = (option: ProductShippingOption): ProductShippingLine => {
    const rule = computeB2CShipping({ subtotalCents: input.subtotalCents, optionCostCents: option.priceCents, cheapestCostCents: cheapest.priceCents, uf });

    return { serviceName: option.serviceName, etaDays: option.etaDays, customerCents: rule.customerCents, free: rule.customerCents === 0 };
  };

  return { cheapest: line(cheapest), fastest: fastest.serviceName !== cheapest.serviceName ? line(fastest) : null };
}

/**
 * O que vai para a cotação quando o cliente olha a página com a sacola cheia: a sacola + a quantidade escolhida deste produto
 * (como fica depois de "Adicionar à sacola"). Assim o peso do frete e a base dos R$ 70 são os da compra real (V4.2, 25/12).
 */
export function mergeWithCart(cartItems: ReadonlyArray<{ productSlug: string; qty: number }>, productSlug: string, qty: number): Array<{ productSlug: string; qty: number }> {
  const merged = cartItems.filter((item) => item.qty > 0).map((item) => ({ productSlug: item.productSlug, qty: item.qty }));
  const current = merged.find((item) => item.productSlug === productSlug);

  if (current) current.qty += qty;
  else merged.push({ productSlug, qty });

  return merged;
}

/**
 * "Levando 2: frete grátis": só com 1 unidade escolhida, quando a compra (sacola + 1) ainda não chega a R$ 70 e com mais uma unidade
 * chega. Segue o VALOR REAL: 2 florais de 35,90 (71,80) mostram; 2 Flormed de 29,90 (59,80) e Flormed + floral (65,80) não. Nunca 3:
 * com OUTRO produto na sacola, "levando 2" viraria 3 itens, então a frase some (o valor do frete continua certo).
 */
export function showTakeTwoFree(input: { baseCents: number; unitPriceCents: number | null; qty: number; thresholdCents: number; otherItemsInCart?: boolean }): boolean {
  const unit = input.unitPriceCents ?? 0;

  return input.qty === 1 && !input.otherItemsInCart && unit > 0 && input.baseCents < input.thresholdCents && input.baseCents + unit >= input.thresholdCents;
}
