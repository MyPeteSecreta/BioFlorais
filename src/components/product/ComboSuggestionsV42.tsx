"use client";

/**
 * "Veja mais 3 sugestões para você" (combos V4.2, Luis 25/12): fica abaixo do preço no Pix e acima da quantidade.
 * Apresentações: A (faixa que abre), B (lista aberta), C (abas). Com o teste DESLIGADO (COMBOS_V42_TESTE_ABC_ON = false), todos veem a A.
 * O preço mostrado aqui é a mesma conta do servidor (comboV42PriceCents); a sacola e o pedido recalculam no servidor.
 */

import { useEffect, useState } from "react";
import { COMBO_COUPON_FIXED_TEXT } from "@/lib/commerce/combo-vs-coupon";

import { useCart } from "@/components/cart/CartProvider";
import FotoLeve from "@/components/ui/FotoLeve";
import { COMBOS_V42_PRESENTATIONS, COMBOS_V42_TESTE_ABC_ON, comboV42PriceCents, type ComboV42Presentation } from "@/lib/commerce/combos-v42";

export type ComboV42Item = { slug: string; label: string; image: string | null; priceCents: number };
export type ComboV42View = {
  code: string;
  title: string;
  percent: number;
  slugs: string[];
  swaps: string[][];
};

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Conta de uma combinação (para a tela; o servidor refaz a mesma conta). */
export function comboV42Numbers(slugs: readonly string[], percent: number, items: Readonly<Record<string, ComboV42Item>>) {
  const regularCents = slugs.reduce((sum, slug) => sum + (items[slug]?.priceCents ?? 0), 0);
  const priceCents = comboV42PriceCents(regularCents, percent);

  return { regularCents, priceCents, savingCents: regularCents - priceCents };
}

const STORAGE_KEY = "bio_combos_v42_apresentacao";

/** A apresentação do visitante: com o teste desligado, sempre A; ligado, sorteada uma vez e guardada no navegador. */
function usePresentation(): ComboV42Presentation {
  const [presentation, setPresentation] = useState<ComboV42Presentation>("A");

  useEffect(() => {
    if (!COMBOS_V42_TESTE_ABC_ON) return;

    try {
      const forced = new URLSearchParams(window.location.search).get("combos")?.toUpperCase();
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const chosen = (COMBOS_V42_PRESENTATIONS as readonly string[]).includes(forced ?? "")
        ? (forced as ComboV42Presentation)
        : (COMBOS_V42_PRESENTATIONS as readonly string[]).includes(saved ?? "")
          ? (saved as ComboV42Presentation)
          : COMBOS_V42_PRESENTATIONS[Math.floor(Math.random() * COMBOS_V42_PRESENTATIONS.length)];

      window.localStorage.setItem(STORAGE_KEY, chosen);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPresentation(chosen);
    } catch {
      // sem armazenamento: fica a A
    }
  }, []);

  return presentation;
}

type Props = {
  combos: ComboV42View[];
  items: Readonly<Record<string, ComboV42Item>>;
  /** Índice do combo escolhido (null = avulso). */
  picked: number | null;
  /** Mostra a frase de combos e cupons não cumulativos (chave cupom × combo). */
  couponNote?: boolean;
  /** true = a lista já vem aberta (página do Flormed Pet, #120 01/01/2027); false = fechada até tocar em "Ver". */
  startOpen?: boolean;
  /** Produtos escolhidos em cada combo (depois de trocar versões). */
  choices: string[][];
  onPick: (index: number | null) => void;
  onSwap: (comboIndex: number, slotIndex: number, slug: string) => void;
};

export default function ComboSuggestionsV42({ combos, items, picked, choices, onPick, onSwap, couponNote = false, startOpen = false }: Props) {
  const presentation = usePresentation();
  const [open, setOpen] = useState(startOpen);
  // Celular: com itens na sacola, o botão flutuante do carrinho (GlobalCartButton, fixo à direita, ~88 px de largura) passa por cima da
  // ponta direita dos cartões ao rolar e cobria o "+ frete grátis". Só aqui, só no celular e só com o botão na tela: espaço à direita.
  const { itemCount } = useCart();
  const cartButtonSpace = itemCount > 0 ? "pl-3 pr-[88px] sm:px-3" : "px-3";
  const [tab, setTab] = useState(0);
  const maxPercent = Math.max(...combos.map((combo) => combo.percent));
  const count = combos.length;

  const title = (
    <span className="block">
      <span className="block text-base font-extrabold leading-snug text-[#422347] sm:text-[17px]">Veja mais {count} sugestões para você</span>
      <span className="block text-[13px] font-semibold leading-snug text-[#6c5b69] sm:text-sm">Combos com até {maxPercent}% de desconto e frete econômico grátis</span>
    </span>
  );

  function row(index: number) {
    const combo = combos[index];
    const slugs = choices[index] ?? combo.slugs;
    const { regularCents, priceCents, savingCents } = comboV42Numbers(slugs, combo.percent, items);
    const selected = picked === index;

    return (
      <button
        key={combo.code}
        type="button"
        onClick={() => onPick(selected ? null : index)}
        aria-pressed={selected}
        className={`flex min-h-[56px] w-full flex-col gap-2 rounded-2xl border ${cartButtonSpace} py-3 text-left transition sm:flex-row sm:items-center sm:gap-3 ${selected ? "border-[#63326d] bg-[#f7eff8] ring-2 ring-[#63326d]/30" : "border-[#e4d6df] bg-white hover:border-[#a0742b]"}`}
        data-testid={`combo-v42-${combo.code}`}
      >
        {/* Celular: fotos em cima (com o selo de escolha à direita); nome, preço e economia embaixo, na largura toda. Computador: em linha. */}
        <span className="flex w-full items-center justify-between gap-2 sm:w-auto sm:shrink-0">
          <span className="flex shrink-0 -space-x-2">
            {slugs.map((slug, i) =>
              items[slug]?.image ? (
                <FotoLeve key={`${slug}-${i}`} src={items[slug].image!} alt="" size={44} className="h-10 w-10 rounded-full border-2 border-white bg-[#f6efe6] object-cover sm:h-11 sm:w-11" loading="lazy" />
              ) : (
                <span key={`${slug}-${i}`} className="h-10 w-10 rounded-full border-2 border-white bg-[#f6efe6] sm:h-11 sm:w-11" />
              )
            )}
          </span>
          <span
            className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-extrabold sm:hidden ${selected ? "bg-[#63326d] text-white" : "border border-[#c39745] text-[#8b6524]"}`}
            aria-hidden="true"
          >
            {selected ? "✓ Escolhido" : "Escolher"}
          </span>
        </span>
        <span className="block w-full min-w-0 sm:flex-1">
          <span className="block text-base font-extrabold leading-snug text-[#422347] sm:text-[15px]">
            {selected ? <span className="hidden sm:inline">✓ </span> : null}
            {combo.title}
          </span>
          <span className="block text-sm leading-snug text-[#5d465b] sm:text-[13px] sm:text-[#6c5b69]">{slugs.map((slug) => items[slug]?.label ?? slug).join(" + ")}</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:hidden">
            <s className="text-sm font-bold text-[#8d7789]">{brl(regularCents)}</s>
            <span className="text-xl font-extrabold text-[#55245f]" data-testid="combo-v42-preco-celular">
              {brl(priceCents)}
            </span>
          </span>
          <span className="mt-0.5 block text-sm font-bold leading-snug text-[#774716] sm:text-[13px]" data-testid="combo-v42-economia">
            −{combo.percent}% · Economize {brl(savingCents)} <span className="font-extrabold text-[#57315c]">+ frete grátis</span>
          </span>
        </span>
        <span className="hidden shrink-0 text-right sm:block">
          <s className="block text-[13px] font-bold text-[#8d7789]">{brl(regularCents)}</s>
          <span className="block text-lg font-extrabold text-[#55245f]" data-testid="combo-v42-preco">
            {brl(priceCents)}
          </span>
        </span>
      </button>
    );
  }

  const list = presentation === "C" ? (
    <div className="mt-2">
      <div className="mb-2 flex flex-wrap gap-2">
        {combos.map((combo, index) => (
          <button key={combo.code} type="button" onClick={() => setTab(index)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${tab === index ? "border-[#63326d] bg-[#63326d] text-white" : "border-[#d9c7dc] bg-white text-[#63326d]"}`}>
            {combo.title}
          </button>
        ))}
      </div>
      {row(tab)}
    </div>
  ) : (
    <div className="mt-2 grid gap-2">{combos.map((_, index) => row(index))}</div>
  );

  const chosen = picked !== null ? combos[picked] : null;

  return (
    <div className="mb-4 rounded-2xl border border-[#e8d9c4] bg-[#fffaf1] p-3" data-testid="combos-v42" data-apresentacao={presentation}>
      {presentation === "A" ? (
        <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 text-left" data-testid="combos-v42-abrir">
          {title}
          <span className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-[#c39745] px-4 py-2 text-sm font-extrabold text-[#8b6524]">{open ? "Fechar" : "Ver ›"}</span>
        </button>
      ) : (
        title
      )}

      {presentation !== "A" || open ? list : null}

      {chosen && picked !== null ? (
        <div className="mt-3 rounded-2xl bg-white p-3 text-sm" data-testid="combo-v42-escolhido">
          <details>
            <summary className="inline-flex min-h-[44px] cursor-pointer items-center font-bold text-[#63326d] underline">Trocar versões</summary>
            <div className="mt-2 grid gap-2">
              {chosen.swaps.map((options, slot) =>
                slot === 0 || options.length < 2 ? null : (
                  <label key={slot} className="grid gap-1 text-xs font-bold text-[#5d465b]">
                    Item {slot + 1}
                    <select
                      value={(choices[picked] ?? chosen.slugs)[slot]}
                      onChange={(event) => onSwap(picked, slot, event.target.value)}
                      className="min-h-[44px] rounded-xl border border-[#d9c7dc] bg-white px-3 py-2 text-base font-semibold text-[#422347] sm:text-sm"
                      data-testid={`combo-v42-troca-${slot}`}
                    >
                      {options.map((slug) => (
                        <option key={slug} value={slug}>
                          {items[slug]?.label ?? slug}
                        </option>
                      ))}
                    </select>
                  </label>
                )
              )}
            </div>
          </details>
          <button type="button" onClick={() => onPick(null)} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-bold text-[#63326d] underline" data-testid="combo-v42-avulso">
            Voltar ao avulso
          </button>
        </div>
      ) : null}
      {/* Complemento V4.3 (COM-012): discreto, abaixo das sugestões; só com a comparação cupom × combo ligada. */}
      {couponNote ? <p className="mt-2 text-[11px] leading-4 text-[#422347]/60" data-testid="combos-v42-nao-cumulativo">{COMBO_COUPON_FIXED_TEXT}</p> : null}
    </div>
  );
}
