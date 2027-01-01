"use client";

/**
 * "Frete e prazo para o seu CEP", junto da compra: usa a mesma cotação da sacola (/api/shipping/quote) e a MESMA regra do checkout
 * (src/lib/checkout/shipping-b2c.ts). Mostra o que o cliente paga de verdade, nunca a cotação cheia (V4.2, 25/12: a página mostrava
 * R$ 10,45 e a sacola cobrava R$ 6,79 no mesmo CEP). A conta é a da compra real: a quantidade escolhida MAIS o que já está na sacola
 * (peso do frete e base dos R$ 70 pelo /api/cart/quote, a mesma conta da sacola). Mudou a quantidade ou a sacola: recalcula sozinho.
 * Se falhar, não atrapalha: o frete continua sendo calculado na sacola e no checkout.
 */

import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { B2C_FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/checkout/benefits";
import { freeShippingBaseCents } from "@/lib/checkout/shipping-b2c";
import { mergeWithCart, productShippingView, showTakeTwoFree, type ProductShippingOption } from "@/lib/checkout/product-shipping-view";
import { formatCep, onlyCepDigits, readCepFromCheckoutDraft, saveCepToCheckoutDraft } from "@/lib/checkout-draft-cep";
import { funnelStep } from "@/lib/funnel-client";

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

type Props = {
  productSlug: string;
  /** Preço praticado de 1 unidade (com campanha), o mesmo que conta para o frete grátis de R$ 70. */
  unitPriceCents: number | null;
  qty: number;
  /** Combo V4.2 escolhido na página (ainda não na sacola): a cotação do servidor diz o frete (grátis próprio do combo). */
  combo?: { code: string; productSlugs: string[]; qty: number } | null;
};

type Result = { cep: string; list: ProductShippingOption[]; baseCents: number; withCart: boolean };

export default function ProductShippingEstimate({ productSlug, unitPriceCents, qty, combo = null }: Props) {
  const { items: cartItems, offers } = useCart();
  const [cep, setCep] = useState("");
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastCep = useRef<string | null>(null);
  const requestId = useRef(0);
  const cartKey = JSON.stringify(cartItems.map((item) => [item.productSlug, item.qty]));
  const comboKey = combo ? JSON.stringify([combo.code, combo.productSlugs, combo.qty]) : "";

  // CEP já digitado na sacola ou no checkout: vem preenchido.
  useEffect(() => {
    try {
      const saved = readCepFromCheckoutDraft(window.sessionStorage);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved.length === 8) setCep(formatCep(saved));
    } catch {
      // sem armazenamento
    }
  }, []);

  function onChange(value: string) {
    setCep(formatCep(onlyCepDigits(value)));
  }

  async function calculate(cepDigits?: string) {
    const digits = cepDigits ?? onlyCepDigits(cep);

    if (digits.length !== 8) {
      setError("Informe o CEP com 8 números.");
      return;
    }

    const id = ++requestId.current;
    setBusy(true);
    setError(null);
    setOptions(null);

    try {
      let items = [{ productSlug, qty }];
      let baseCents = (unitPriceCents ?? 0) * qty;
      let withCart = false;

      if (combo || cartItems.some((item) => item.qty > 0)) {
        const merged = combo
          ? combo.productSlugs.reduce<Array<{ productSlug: string; qty: number }>>((list, slug) => mergeWithCart(list, slug, combo.qty), cartItems.filter((item) => item.qty > 0))
          : mergeWithCart(cartItems, productSlug, qty);
        const sentOffers = [...offers.map((offer) => ({ code: offer.code, productSlugs: offer.productSlugs, qty: offer.qty })), ...(combo ? [combo] : [])];
        const quoteResponse = await fetch("/api/cart/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: merged, offers: sentOffers }),
        });
        const quote = await quoteResponse.json().catch(() => ({}));

        // Sem a conta da sacola, fica a do produto sozinho (nunca promete frete grátis que a sacola não dá).
        if (quoteResponse.ok && Number.isFinite(quote.grossSubtotalCents)) {
          items = merged;
          baseCents = freeShippingBaseCents(quote.grossSubtotalCents, quote.promotionDiscountCents ?? 0, Boolean(quote.comboFreeShipping));
          withCart = true;
        }
      }

      const response = await fetch("/api/shipping/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cepDestino: digits, items }) });
      const data = await response.json().catch(() => ({}));

      if (id !== requestId.current) return;

      if (!response.ok || !Array.isArray(data.options) || data.options.length === 0) {
        setError("Não conseguimos calcular agora. Você vê o frete e o prazo no carrinho.");
        return;
      }

      lastCep.current = digits;
      setOptions({ cep: digits, list: data.options as ProductShippingOption[], baseCents, withCart });
      funnelStep("frete"); // contagem interna anônima (só com a chave; o CEP nunca é enviado)

      try {
        saveCepToCheckoutDraft(window.sessionStorage, digits);
      } catch {
        // sem armazenamento: a sacola pede o CEP de novo
      }
    } catch {
      if (id === requestId.current) setError("Sem conexão. Você vê o frete e o prazo no carrinho.");
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }

  // Mudou a quantidade, o produto ou a sacola: a cotação antiga não vale mais; se já havia CEP, recalcula sozinho.
  useEffect(() => {
    if (lastCep.current) {
      void calculate(lastCep.current);
    } else {
      setOptions(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productSlug, qty, cartKey, comboKey]);

  const view = options ? productShippingView({ options: options.list, cep: options.cep, subtotalCents: options.baseCents }) : null;
  // Só a conta com 2 unidades (nunca 3), pelo valor real: no Flormed, 2 não chegam a R$ 70 e a frase não aparece.
  const twoAreFree = options ? showTakeTwoFree({ baseCents: options.baseCents, unitPriceCents, qty, thresholdCents: B2C_FREE_SHIPPING_THRESHOLD_CENTS, otherItemsInCart: cartItems.some((item) => item.productSlug !== productSlug && item.qty > 0) }) : false;
  const days = (n: number) => (n === 1 ? "1 dia útil" : `${n} dias úteis`);


  return (
    <div className="mt-4 rounded-2xl border border-[#eadfd9] bg-white p-4" data-testid="frete-prazo">
      <p className="text-sm font-extrabold text-[#422347]">Frete e prazo para o seu CEP</p>
      <div className="mt-2 flex gap-2">
        <input
          value={cep}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void calculate();
            }
          }}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          aria-label="CEP de entrega"
          className="min-w-0 flex-1 rounded-xl border border-[#d9c7dc] bg-[#fffdf9] px-3 py-3 text-base"
          data-testid="frete-cep"
        />
        <button type="button" onClick={() => void calculate()} disabled={busy} className="rounded-xl bg-[#63326d] px-5 text-sm font-extrabold text-white disabled:opacity-60" data-testid="frete-calcular">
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
            Valor para {qty} {qty === 1 ? "unidade" : "unidades"}{options?.withCart ? " junto com o que já está na sua sacola" : ""}. Frete grátis nas compras a partir de R$ 70 (modalidade econômica). O prazo conta depois da confirmação do pagamento.
          </li>
        </ul>
      )}
    </div>
  );
}
