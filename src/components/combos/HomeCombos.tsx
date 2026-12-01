import Image from "next/image";
import Link from "next/link";

import { getProductMainImage } from "@/lib/catalog/product-images.server";
import { COMBOS, comboAnchor, comboProducts, comboRegularCents, combosActive } from "@/lib/commerce/combos";
import { feedImageFor } from "@/lib/feeds/items.server";
import { formatBRL } from "@/lib/format-brl";

/**
 * Destaque "Combos Promocionais" da página inicial (Luis, 01/12). Preços, versões e datas vêm de lib/commerce/combos.ts.
 *  - Desligado (combosActive), não aparece.
 *  - As fotos são da primeira versão de cada combo, a mesma que já abre escolhida em /combos.
 *  - Feito no servidor, sem script: no celular, os cartões rolam para o lado só com CSS. O "relative" do cartão segura os
 *    textos sr-only dentro da rolagem (sem ele, a página inteira fica mais larga que a tela).
 */
export default function HomeCombos() {
  if (!combosActive()) return null;

  const combos = COMBOS.filter((combo) => combo.versions.length > 0);

  return (
    <section aria-labelledby="combos-promocionais" className="bg-[#4c2854] py-6 text-white lg:py-14" data-testid="home-combos">
      <div className="mx-auto max-w-[1440px]">
        <div className="px-5 lg:flex lg:items-end lg:justify-between lg:gap-8 lg:px-10">
          <div>
            <h2 id="combos-promocionais" className="font-serif text-[28px] font-semibold leading-none tracking-[-0.03em] lg:text-5xl">
              Combos Promocionais
            </h2>
            <p className="mt-2 text-sm leading-5 text-[#eadfea] lg:mt-3 lg:text-lg">Leve junto por um preço especial.</p>
          </div>
          <Link
            href="/combos"
            className="hidden shrink-0 rounded-full bg-[#f4dfc5] px-8 py-4 text-sm font-extrabold text-[#3d2840] transition hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white lg:inline-flex"
          >
            Ver todos os combos
          </Link>
        </div>

        <ul className="mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mt-8 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-10 [&::-webkit-scrollbar]:hidden">
          {combos.map((combo) => {
            const regularCents = comboRegularCents(combo);

            return (
              <li key={combo.code} className="flex w-[248px] shrink-0 snap-start lg:w-auto">
                <Link
                  href={`/combos#${comboAnchor(combo.code)}`}
                  className="relative flex w-full flex-col rounded-[22px] bg-white p-3 text-[#422347] transition hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#f4dfc5] lg:p-4"
                >
                  <div className="flex h-32 gap-2 lg:h-44">
                    {comboProducts(combo.versions[0]).map((product) => {
                      const image = feedImageFor(product) ?? getProductMainImage(product);

                      return image ? (
                        <div key={product.slug} className="relative h-full flex-1">
                          <Image src={image} alt={`${product.category} ${product.name} ${product.content}`} fill sizes="(min-width: 1024px) 130px, 110px" className="object-contain" />
                        </div>
                      ) : null;
                    })}
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold leading-6 lg:mt-3">{combo.title}</h3>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    {regularCents !== null && regularCents > combo.priceCents && (
                      <s className="text-sm text-[#6f5f6c]">
                        <span className="sr-only">Preço dos produtos separados: </span>
                        {formatBRL(regularCents)}
                      </s>
                    )}
                    <strong className="text-2xl font-extrabold text-[#55245f]">
                      <span className="sr-only">Preço do combo: </span>
                      {formatBRL(combo.priceCents)}
                    </strong>
                  </p>
                  <p className="mt-1 text-xs leading-[18px] text-[#665765]">{combo.items}</p>
                  <span className="mt-auto pt-3">
                    <span data-botao-compra className="flex min-h-[44px] items-center justify-center rounded-full bg-[#63326d] px-4 text-sm font-extrabold text-white">Escolher versão</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 px-5 lg:hidden">
          <Link
            href="/combos"
            className="flex min-h-[48px] items-center justify-center rounded-full bg-[#f4dfc5] px-6 text-base font-extrabold text-[#3d2840] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Ver todos os combos
          </Link>
        </div>
      </div>
    </section>
  );
}
