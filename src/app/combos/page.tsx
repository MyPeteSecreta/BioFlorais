import type { Metadata } from "next";
import Link from "next/link";

import ComboCard from "@/components/combos/ComboCard";
import { COMBOS, comboAnchor, comboProducts, combosActive } from "@/lib/commerce/combos";
import { feedImageFor } from "@/lib/feeds/items.server";
import { getProductMainImage } from "@/lib/catalog/product-images.server";

/** A data (01/12) é decidida pelo servidor a cada acesso. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Combos Promocionais | Bio Florais",
  description: "Combos Promocionais Bio Florais com preço fechado: escolha a versão do floral, do ambiente, do perfume, do shampoo ou do sabonete.",
  alternates: { canonical: "/combos" },
};

export default function CombosPage() {
  const active = combosActive();

  return (
    <main className="min-h-[70vh] bg-[#fffdf9] px-5 py-10 text-[#2f2231] lg:px-10 lg:py-14">
      <div className="mx-auto max-w-[1180px]">
        <Link href="/" className="text-sm font-bold text-[#63326d]">
          ← Voltar para Bio Florais
        </Link>
        <h1 className="mt-6 font-serif text-4xl font-semibold text-[#422347] sm:text-5xl">Combos Promocionais</h1>
        <p className="mt-3 max-w-[720px] text-base leading-7 text-[#665765]">
          Preço fechado para levar junto. Escolha a versão e adicione o combo à sacola. O preço de combo vale para o combo adicionado por esta página e não soma
          com campanha: vale o menor preço.
        </p>
        {!active && (
          <p role="status" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-950">
            Os combos começam em 01/12.
          </p>
        )}
        <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {COMBOS.map((combo) => (
            <ComboCard
              key={combo.code}
              anchor={comboAnchor(combo.code)}
              code={combo.code}
              title={combo.title}
              items={combo.items}
              priceCents={combo.priceCents}
              active={active}
              versions={combo.versions.map((version) => {
                const products = comboProducts(version);

                return {
                  key: version.key,
                  label: version.label,
                  regularCents: products.reduce((sum, product) => sum + (product.priceCents ?? 0), 0),
                  products: products.map((product) => ({
                    slug: product.slug,
                    name: product.name,
                    content: product.content,
                    // Cosméticos Pet: a foto da pasta do próprio tipo (a busca geral do site pode trazer outro tipo).
                    image: (product.lineSlug === "cosmeticos-pet" ? feedImageFor(product) : null) ?? getProductMainImage(product),
                  })),
                };
              })}
            />
          ))}
        </ul>
        <p className="mt-8 text-sm text-[#746471]">Florais não são medicamento e não substituem avaliação ou acompanhamento profissional.</p>
      </div>
    </main>
  );
}
