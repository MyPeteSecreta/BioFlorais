"use client";

/**
 * Aviso depois de adicionar à sacola (conversão, 10/12): "Adicionado ✓", o nome do produto, "Ver sacola" (abre o /carrinho, com o
 * "falta R$ X para o frete grátis") e "Continuar comprando". Some sozinho em 6 s. Antes só o número da sacola mudava.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { CART_ADDED_EVENT, cartAddedText, hideCartAddedOn, type CartAddedDetail } from "./cart-added";

export default function CartAddedToast() {
  const pathname = usePathname() ?? "";
  const [detail, setDetail] = useState<CartAddedDetail | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onAdded = (event: Event) => {
      const next = (event as CustomEvent<CartAddedDetail>).detail;

      if (!next) return;

      setDetail(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDetail(null), 6000);
    };

    window.addEventListener(CART_ADDED_EVENT, onAdded);

    return () => {
      window.removeEventListener(CART_ADDED_EVENT, onAdded);
      window.clearTimeout(timer.current);
    };
  }, []);

  if (!detail || hideCartAddedOn(pathname)) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="aviso-adicionado"
      className="fixed inset-x-3 top-3 z-[95] mx-auto max-w-[460px] rounded-2xl border border-[#d9c7dc] bg-white p-4 shadow-[0_14px_40px_rgba(60,35,45,0.22)]"
    >
      <p className="flex items-center gap-2 text-sm font-extrabold text-[#1f6b3a]">
        <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1f6b3a] text-xs text-white">
          ✓
        </span>
        Adicionado à sacola
      </p>
      <p className="mt-1 text-sm leading-5 text-[#422347]">{cartAddedText(detail)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          href="/carrinho"
          onClick={() => setDetail(null)}
          className="rounded-full bg-[#63326d] px-4 py-3 text-center text-sm font-extrabold text-white transition hover:bg-[#55245f]"
          data-testid="aviso-ver-sacola"
        >
          Ver sacola
        </Link>
        <button
          type="button"
          onClick={() => setDetail(null)}
          className="rounded-full border border-[#63326d] bg-white px-4 py-3 text-sm font-extrabold text-[#63326d] transition hover:bg-[#faf6f8]"
        >
          Continuar comprando
        </button>
      </div>
    </div>
  );
}
