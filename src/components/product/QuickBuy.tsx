"use client";

/**
 * Compra rápida (conversão, 10/12): nome, preço (com a campanha, se houver), preço no Pix e "Adicionar" num cartão de lista
 * (página da linha e "Mais procurados" da home). Sem preço cadastrado: só "Ver produto". Kit de shampoo + condicionador: "Ver opções"
 * (a escolha da versão fica na página do produto). Adiciona pelo mesmo addProduct da página de produto (mesmos eventos de medição).
 */

import Link from "next/link";
import { useState } from "react";

import { useCampaign } from "@/components/campaign/useCampaign";
import { useCart } from "@/components/cart/CartProvider";
import { campaignUnitPriceCents } from "@/lib/campaign/esquenta-black";
import { formatBRL } from "@/lib/format-brl";
import { pixPrice } from "@/lib/product-conversion";

type Props = {
  productSlug: string;
  name: string;
  image?: string | null;
  priceCents: number | null;
  href: string;
  /** Linha pequena acima do nome (ex.: "Shampoo + Condicionador"). */
  eyebrow?: string | null;
  /** Shampoo + condicionador: não adiciona direto, leva à página para escolher. */
  chooseOnPage?: boolean;
};

export default function QuickBuy({ productSlug, name, image = null, priceCents, href, eyebrow = null, chooseOnPage = false }: Props) {
  const { addProduct } = useCart();
  const phase = useCampaign();
  const [added, setAdded] = useState(false);

  const salePriceCents = priceCents ? campaignUnitPriceCents(priceCents, phase, productSlug) : null;
  const pix = pixPrice(salePriceCents);
  const canAdd = Boolean(salePriceCents) && !chooseOnPage;

  function handleAdd() {
    addProduct({ productSlug, name, image });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  }

  return (
    <div className="flex items-end justify-between gap-3 px-1 pt-3" data-testid="compra-rapida">
      <div className="min-w-0">
        {eyebrow ? <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#a0742b]">{eyebrow}</p> : null}
        <Link href={href} className="block text-[15px] font-bold leading-5 text-[#422347] hover:underline">
          {name}
        </Link>
        {salePriceCents ? (
          <p className="mt-1 text-sm">
            {phase && priceCents && salePriceCents < priceCents ? (
              <s className="mr-1.5 text-xs font-bold text-[#8d7789]">{formatBRL(priceCents)}</s>
            ) : null}
            <span className="font-extrabold text-[#422347]" data-testid="compra-rapida-preco">
              {formatBRL(salePriceCents)}
            </span>
            {pix ? (
              <span className="ml-2 text-xs font-extrabold text-[#1f6b3a]" data-testid="compra-rapida-pix">
                {formatBRL(pix.priceCents)} no Pix
              </span>
            ) : null}
          </p>
        ) : null}
      </div>

      {canAdd ? (
        <button
          type="button"
          onClick={handleAdd}
          className="shrink-0 rounded-full bg-[#63326d] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#55245f]"
          data-testid="compra-rapida-adicionar"
        >
          {added ? "Adicionado ✓" : "Adicionar"}
        </button>
      ) : (
        <Link href={href} className="shrink-0 rounded-full border border-[#63326d] px-4 py-2.5 text-xs font-extrabold text-[#63326d] transition hover:bg-[#faf6f8]">
          {chooseOnPage ? "Ver opções" : "Ver produto"}
        </Link>
      )}
    </div>
  );
}
