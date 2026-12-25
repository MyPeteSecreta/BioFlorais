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
