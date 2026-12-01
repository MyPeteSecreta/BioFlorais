"use client";

import { useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { formatBRL } from "@/lib/format-brl";

export type ComboCardVersion = {
  key: string;
  label: string;
  /** Soma dos preços do site (para o preço riscado). */
  regularCents: number;
  products: Array<{ slug: string; name: string; content: string; image: string | null }>;
};

/** Um combo: a cliente escolhe a versão e leva os produtos para a sacola com o preço do combo. */
export default function ComboCard({
  anchor,
  code,
  title,
  items,
  priceCents,
  versions,
  active,
}: {
  /** Destino do link do cartão na página inicial (/combos#...). */
  anchor: string;
  code: string;
  title: string;
  items: string;
  priceCents: number;
  versions: ComboCardVersion[];
  /** false antes de 01/12: mostra o combo, sem vender. */
  active: boolean;
}) {
  const { addBundle } = useCart();
  const [selected, setSelected] = useState(versions[0]?.key ?? "");
  const [added, setAdded] = useState(false);
  const version = versions.find((item) => item.key === selected) ?? versions[0];

  if (!version) return null;

  return (
    <li id={anchor} className="flex scroll-mt-6 flex-col rounded-[24px] border border-[#eadfd9] bg-white p-5 shadow-sm" data-testid="combo">
      <h2 className="font-serif text-2xl font-semibold text-[#422347]">{title}</h2>
      <p className="mt-1 text-sm text-[#746471]">{items}</p>

      <div className="mt-4 flex justify-center gap-3">
        {version.products.map((product) => (
          <div key={product.slug} className="flex h-40 flex-1 items-center justify-center rounded-2xl bg-[#fbf5f1] p-2">
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.image} alt={`${product.name} ${product.content}`} loading="lazy" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-center text-xs text-[#9c8c98]">{product.name}</span>
            )}
          </div>
        ))}
      </div>

      <label className="mt-4 block text-sm font-extrabold text-[#422347]">
        Escolha a versão
        <select value={version.key} onChange={(event) => setSelected(event.target.value)} className="mt-1 w-full rounded-2xl border border-[#d9c7dc] bg-white px-4 py-3 text-base font-bold">
          {versions.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <p className="mt-4 flex items-baseline gap-3">
        {version.regularCents > priceCents && <s className="text-base text-[#9b8c98]">{formatBRL(version.regularCents)}</s>}
        <strong className="text-3xl font-extrabold text-[#55245f]">{formatBRL(priceCents)}</strong>
      </p>

      <div className="mt-auto pt-4">
        <button
          type="button"
          disabled={!active}
          onClick={() => {
            addBundle({ code, products: version.products.map((product) => ({ productSlug: product.slug, name: product.name, image: product.image })) });
            setAdded(true);
            window.setTimeout(() => setAdded(false), 2500);
          }}
          className="w-full rounded-full bg-[#63326d] px-5 py-3 text-base font-extrabold text-white disabled:opacity-50"
        >
          {!active ? "Disponível a partir de 01/12" : added ? "Combo na sacola ✓" : "Adicionar o combo"}
        </button>
      </div>
    </li>
  );
}
