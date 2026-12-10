/**
 * "Mais procurados" na home (conversão, 10/12): logo abaixo da primeira tela, 4 produtos com foto, preço, preço no Pix e "Adicionar".
 * Quem chega do anúncio vê produto e preço sem rolar a página inteira. Lista fixa e curta: para trocar, mude HOME_BEST_SELLERS.
 * Nome do bloco é "Mais procurados" (e não "Mais vendidos") até a contagem de vendas ser conferida no painel.
 */

import Image from "next/image";
import Link from "next/link";

import QuickBuy from "@/components/product/QuickBuy";
import { getProduct } from "@/lib/catalog/bio-products";
import { getProductMainImage, imageExists } from "@/lib/catalog/product-images.server";

export const HOME_BEST_SELLERS = [
  "pet-floral-em-gotas-s-o-s",
  "pet-floral-em-gotas-ansiedade",
  "pet-floral-em-gotas-latido-excessivo",
  "adulto-floral-em-gotas-sensacao-de-ansiedade",
] as const;

export function homeBestSellerProducts() {
  return HOME_BEST_SELLERS.flatMap((slug) => {
    const product = getProduct(slug);

    return product && product.priceCents ? [product] : [];
  });
}

export default function HomeBestSellers() {
  const products = homeBestSellerProducts();

  if (products.length === 0) return null;

  return (
    <section className="bg-[#fffdf9] px-5 pb-6 pt-2 lg:px-10 lg:py-12" data-testid="mais-procurados">
      <div className="mx-auto max-w-[1440px]">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#a0742b]">Para comprar agora</p>
        <h2 className="mt-1 font-serif text-[28px] font-semibold leading-[1.02] tracking-[-0.035em] text-[#422347] lg:text-5xl">Mais procurados</h2>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
          {products.map((product) => {
            const href = `/produto/${product.slug}`;
            const main = getProductMainImage(product);
            const image = main && imageExists(main) ? main : null;

            return (
              <div key={product.slug} className="flex flex-col rounded-[22px] border border-[#eadfd9] bg-white p-2.5 shadow-sm">
                <Link href={href} className="relative block aspect-square overflow-hidden rounded-[16px] bg-[#f7efe9]">
                  {image ? (
                    <Image src={image} alt={`Floral ${product.name} ${product.line}`} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover" />
                  ) : null}
                </Link>
                <div className="[&_[data-testid=compra-rapida]]:flex-col [&_[data-testid=compra-rapida]]:items-stretch [&_[data-testid=compra-rapida-adicionar]]:w-full">
                  <QuickBuy
                    productSlug={product.slug}
                    name={product.name}
                    image={image}
                    priceCents={product.priceCents}
                    href={href}
                    eyebrow={`Floral ${product.line} · ${product.content}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
