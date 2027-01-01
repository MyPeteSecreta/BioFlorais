"use client";

/**
 * "Flormed Pet + Floral Pet" aberto na página do floral pet em gotas (#120, Mestre 01/01/2027).
 *  - Fica DEPOIS dos botões de compra do avulso: "Adicionar à sacola" continua em primeiro lugar e igual.
 *  - É o combo que já existe (BIO_V42_FLORMED_FLORAL): fotos, preço riscado (soma dos dois), preço do combo, economia em reais,
 *    preço no Pix, frete econômico grátis e um botão que põe o combo na sacola.
 *  - Preços: os do catálogo que o servidor entrega à página; a conta é a mesma do servidor (comboV42PriceCents) e a sacola e o
 *    pedido recalculam tudo no servidor (calculateSelectedOffers). Nada de preço escrito à mão, nada de percentual na tela.
 *  - Sem promessa de saúde: só o nome dos produtos e o que o Flormed é (floral em gotas, na bisnaga, sem álcool).
 */

import { comboV42Numbers, type ComboV42Item, type ComboV42View } from "@/components/product/ComboSuggestionsV42";
import { pixPrice } from "@/lib/product-conversion";
import { useCart } from "@/components/cart/CartProvider";
import FotoLeve from "@/components/ui/FotoLeve";

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Props = {
  combo: ComboV42View;
  items: Readonly<Record<string, ComboV42Item>>;
  /** Produtos do combo (posição 0 = Flormed Pet, posição 1 = o floral da página). */
  slugs: string[];
  added: boolean;
  onTake: () => void;
};

export default function FlormedPairHighlight({ combo, items, slugs, added, onTake }: Props) {
  const { regularCents, priceCents, savingCents } = comboV42Numbers(slugs, combo.percent, items);
  const pix = pixPrice(priceCents);
  // Celular com itens na sacola: o carrinho flutuante (GlobalCartButton, ~88 px à direita) passaria por cima; mesma folga dos outros blocos.
  const { itemCount } = useCart();
  const cartButtonSpace = itemCount > 0 ? "py-3 pl-3 pr-[88px] sm:p-4" : "p-3 sm:p-4";

  return (
    <section className={`mt-4 rounded-2xl border-2 border-[#c39745] bg-[#fffaf1] ${cartButtonSpace}`} data-testid="combo-flormed-par" aria-labelledby="combo-flormed-par-titulo">
      {/* Celular: fotos em cima e o nome na largura toda (ao lado, o texto ficava espremido com o carrinho flutuante). */}
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
        <span className="flex shrink-0 -space-x-3">
          {slugs.map((slug, i) =>
            items[slug]?.image ? (
              <FotoLeve key={`${slug}-${i}`} src={items[slug].image!} alt={items[slug].label} size={64} className="h-14 w-14 rounded-full border-2 border-white bg-[#f6efe6] object-cover sm:h-16 sm:w-16" />
            ) : (
              <span key={`${slug}-${i}`} className="h-14 w-14 rounded-full border-2 border-white bg-[#f6efe6] sm:h-16 sm:w-16" />
            )
          )}
        </span>
        <span className="min-w-0">
          <span id="combo-flormed-par-titulo" className="block text-[17px] font-extrabold leading-snug text-[#422347] sm:text-lg">
            Combo Flormed Pet + Floral Pet
          </span>
          <span className="block text-sm leading-snug text-[#5d465b]">{slugs.map((slug) => items[slug]?.label ?? slug).join(" + ")}</span>
        </span>
      </div>

      <p className="mt-2 text-sm leading-snug text-[#5d465b]" data-testid="combo-flormed-par-explica">
        Flormed Pet: floral em gotas, na bisnaga, sem álcool.
      </p>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <s className="text-sm font-bold text-[#8d7789]" data-testid="combo-flormed-par-riscado">{brl(regularCents)}</s>
        <span className="text-2xl font-extrabold text-[#55245f]" data-testid="combo-flormed-par-preco">{brl(priceCents)}</span>
        {pix ? <span className="text-sm font-bold text-[#1f6b3a]" data-testid="combo-flormed-par-pix">{brl(pix.priceCents)} no Pix</span> : null}
      </div>
      <p className="mt-0.5 text-sm font-bold leading-snug text-[#774716]" data-testid="combo-flormed-par-economia">
        Economize {brl(savingCents)} · <span className="text-[#57315c]">frete econômico grátis</span>
      </p>

      <button
        type="button"
        onClick={onTake}
        className="mt-3 min-h-[48px] w-full rounded-full bg-[#a0742b] px-6 py-3 text-base font-extrabold text-white transition hover:bg-[#8b6524] active:scale-[0.98]"
        data-testid="combo-flormed-par-levar"
      >
        {added ? "Adicionado ✓" : "Levar o combo"}
      </button>
    </section>
  );
}
