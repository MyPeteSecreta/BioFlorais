"use client";

/**
 * "Frete e prazo para o seu CEP", junto da compra: usa a mesma cotação da sacola (/api/shipping/quote), para a QUANTIDADE escolhida,
 * e a MESMA regra do checkout (src/lib/checkout/shipping-b2c.ts). Mostra o que o cliente paga de verdade, nunca a cotação cheia
 * (V4.2, 25/12: a página mostrava R$ 10,45 e a sacola cobrava R$ 6,79 no mesmo CEP). Se falhar, não atrapalha: o frete continua
 * sendo calculado na sacola e no checkout.
 */

import { useEffect, useState } from "react";

import { B2C_FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/checkout/benefits";
import { productShippingView, type ProductShippingOption } from "@/lib/checkout/product-shipping-view";

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type Props = {
  productSlug: string;
  /** Preço praticado de 1 unidade (com campanha), o mesmo que conta para o frete grátis de R$ 70. */
  unitPriceCents: number | null;
  qty: number;
};

export default function ProductShippingEstimate({ productSlug, unitPriceCents, qty }: Props) {
  const [cep, setCep] = useState("");
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<{ cep: string; list: ProductShippingOption[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Mudou a quantidade ou o produto: a cotação antiga não vale mais.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOptions(null);
  }, [productSlug, qty]);

  function onChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 8);

    setCep(digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits);
  }

  async function calculate() {
    const digits = cep.replace(/\D/g, "");

    if (digits.length !== 8) {
      setError("Informe o CEP com 8 números.");
      return;
    }

    setBusy(true);
    setError(null);
    setOptions(null);

    try {
      const response = await fetch("/api/shipping/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cepDestino: digits, items: [{ productSlug, qty }] }) });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !Array.isArray(data.options) || data.options.length === 0) {
        setError("Não conseguimos calcular agora. Você vê o frete e o prazo no carrinho.");
        return;
      }

      setOptions({ cep: digits, list: data.options as ProductShippingOption[] });
    } catch {
      setError("Sem conexão. Você vê o frete e o prazo no carrinho.");
    } finally {
      setBusy(false);
    }
  }

  const view = options ? productShippingView({ options: options.list, cep: options.cep, subtotalCents: (unitPriceCents ?? 0) * qty }) : null;
  // Só a conta com 2 unidades (nunca 3): no Flormed, 2 não chegam a R$ 70 e a frase não aparece.
  const twoAreFree = qty === 1 && (unitPriceCents ?? 0) * 2 >= B2C_FREE_SHIPPING_THRESHOLD_CENTS;
  const days = (n: number) => (n === 1 ? "1 dia útil" : `${n} dias úteis`);

  return (
    <div className="mt-4 rounded-2xl border border-[#eadfd9] bg-white p-4" data-testid="frete-prazo">
      <p className="text-sm font-extrabold text-[#422347]">Frete e prazo para o seu CEP</p>
      <div className="mt-2 flex gap-2">
        <input
          value={cep}
          onChange={(event) => onChange(event.target.value)}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          aria-label="CEP de entrega"
          className="min-w-0 flex-1 rounded-xl border border-[#d9c7dc] bg-[#fffdf9] px-3 py-3 text-base"
          data-testid="frete-cep"
        />
        <button type="button" onClick={calculate} disabled={busy} className="rounded-xl bg-[#63326d] px-5 text-sm font-extrabold text-white disabled:opacity-60" data-testid="frete-calcular">
          {busy ? "…" : "Calcular"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-bold text-[#8a4b12]">
          {error}
        </p>
      )}
      {view && (
        <ul className="mt-3 grid gap-1 text-sm text-[#422347]" data-testid="frete-resultado">
          <li>
            <strong>{view.cheapest.free ? "Frete grátis" : brl(view.cheapest.customerCents)}</strong> · {view.cheapest.serviceName}, entrega em até {days(view.cheapest.etaDays)}
          </li>
          {view.fastest && (
            <li>
              <strong>{brl(view.fastest.customerCents)}</strong> · {view.fastest.serviceName}, mais rápido: até {days(view.fastest.etaDays)}
            </li>
          )}
          {!view.cheapest.free && twoAreFree && (
            <li className="font-extrabold text-[#2f6b3a]" data-testid="frete-gratis-levando">
              Levando 2: frete grátis (modalidade econômica)
            </li>
          )}
          <li className="text-xs text-[#746471]">
            Valor para {qty} {qty === 1 ? "unidade" : "unidades"}. Frete grátis nas compras a partir de R$ 70 (modalidade econômica). O prazo conta depois da confirmação do pagamento.
          </li>
        </ul>
      )}
    </div>
  );
}
