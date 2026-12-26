"use client";

/**
 * "Leve 2 florais com frete grátis" (BIO-2602, Luis 26/12/2026): o combo "Dois florais" sai de dentro de "Veja mais sugestões"
 * e fica SEMPRE à vista, logo depois do preço e antes do botão, nos florais humanos que têm esse combo aprovado.
 *  - Duas fotos, preço riscado (soma dos dois), preço do combo, economia em reais, preço no Pix, frete econômico grátis e "Levar os 2".
 *  - O 2º floral pode ser trocado na hora entre as versões permitidas (swaps do combo); sem escolher, vale a sugestão.
 *  - Preços: os do catálogo, que o servidor entrega à página; a conta é a mesma do servidor (comboV42PriceCents) e a sacola e o
 *    pedido recalculam tudo no servidor (calculateSelectedOffers). Nada de preço escrito à mão.
 *  - Sem promessa de saúde: só o nome dos produtos.
 */

import { comboV42Numbers, type ComboV42Item, type ComboV42View } from "@/components/product/ComboSuggestionsV42";
import { pixPrice } from "@/lib/product-conversion";
import { useCart } from "@/components/cart/CartProvider";

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Props = {
  combo: ComboV42View;
  items: Readonly<Record<string, ComboV42Item>>;
  /** Produtos escolhidos (posição 0 = o floral da página). */
  slugs: string[];
  added: boolean;
  onSwap: (slot: number, slug: string) => void;
  onTake: () => void;
};

export default function TwoFloralsHighlight({ combo, items, slugs, added, onSwap, onTake }: Props) {
  const { regularCents, priceCents, savingCents } = comboV42Numbers(slugs, combo.percent, items);
  const pix = pixPrice(priceCents);
  const options = combo.swaps[1] ?? [];
  // Celular com itens na sacola: o carrinho flutuante (GlobalCartButton, fixo à direita, ~88 px) encostava no bloco ao rolar.
  // Mesma solução de "Veja mais sugestões": espaço à direita só no celular e só com o carrinho na tela; o carrinho continua visível.
  const { itemCount } = useCart();
  const cartButtonSpace = itemCount > 0 ? "py-3 pl-3 pr-[88px] sm:p-4" : "p-3 sm:p-4";

  return (
    <section className={`mb-4 rounded-2xl border-2 border-[#c39745] bg-[#fffaf1] ${cartButtonSpace}`} data-testid="dois-florais" aria-labelledby="dois-florais-titulo">
      <div className="flex items-center gap-3">
        <span className="flex shrink-0 -space-x-3">
          {slugs.map((slug, i) =>
            items[slug]?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${slug}-${i}`} src={items[slug].image!} alt={items[slug].label} className="h-14 w-14 rounded-full border-2 border-white bg-[#f6efe6] object-cover sm:h-16 sm:w-16" />
            ) : (
              <span key={`${slug}-${i}`} className="h-14 w-14 rounded-full border-2 border-white bg-[#f6efe6] sm:h-16 sm:w-16" />
            )
          )}
        </span>
        <span className="min-w-0">
          <span id="dois-florais-titulo" className="block text-[17px] font-extrabold leading-snug text-[#422347] sm:text-lg">
            Leve 2 florais com frete grátis
          </span>
          <span className="block text-sm leading-snug text-[#5d465b]">{slugs.map((slug) => items[slug]?.label ?? slug).join(" + ")}</span>
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <s className="text-sm font-bold text-[#8d7789]" data-testid="dois-florais-riscado">{brl(regularCents)}</s>
        <span className="text-2xl font-extrabold text-[#55245f]" data-testid="dois-florais-preco">{brl(priceCents)}</span>
        {pix ? <span className="text-sm font-bold text-[#1f6b3a]" data-testid="dois-florais-pix">{brl(pix.priceCents)} no Pix</span> : null}
      </div>
      <p className="mt-0.5 text-sm font-bold leading-snug text-[#774716]" data-testid="dois-florais-economia">
        Economize {brl(savingCents)} · <span className="text-[#57315c]">frete econômico grátis</span>
      </p>

      {options.length > 1 ? (
        <label className="mt-2 grid gap-1 text-sm font-bold text-[#5d465b]">
          Escolha o 2º floral
          <select
            value={slugs[1]}
            onChange={(event) => onSwap(1, event.target.value)}
            className="min-h-[44px] rounded-xl border border-[#d9c7dc] bg-white px-3 py-2 text-base font-semibold text-[#422347]"
            data-testid="dois-florais-troca"
          >
            {options.map((slug) => (
              <option key={slug} value={slug}>
                {items[slug]?.label ?? slug}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <button
        type="button"
        onClick={onTake}
        className="mt-3 min-h-[48px] w-full rounded-full bg-[#a0742b] px-6 py-3 text-base font-extrabold text-white transition hover:bg-[#8b6524] active:scale-[0.98]"
        data-testid="dois-florais-levar"
      >
        {added ? "Adicionado ✓" : "Levar os 2"}
      </button>
    </section>
  );
}
