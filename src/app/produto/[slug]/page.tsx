import type { Metadata } from "next";
import { LINE_SEO, OG_IMAGES, normalizeProductSlug, productDescription } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/seo/site-url";
import { breadcrumbJsonLd, imageAlt, jsonLdString, merchantReturnPolicyJsonLd, shippingDetailsJsonLd } from "@/lib/seo/structured-data";
import { forwardQuery } from "@/lib/forward-query";
import fs from "node:fs";
import path from "node:path";

import Image from "next/image";
import AddToCartButton from "@/components/cart/AddToCartButton";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPurchaseActions from "@/components/product/ProductPurchaseActions";
import { comboV42ViewFor } from "@/lib/commerce/combos-v42-view.server";
import CampaignPrice, { CampaignKitPriceInline, CampaignPriceInline } from "@/components/campaign/CampaignPrice";
import { bioOffers } from "@/lib/commerce/offers";
import { shortHowToUse, showsFreeShippingKit, trustBadges } from "@/lib/product-conversion";
import ViewContentEvent from "@/components/measurement/ViewContentEvent";
import { guideForProduct } from "@/lib/content/guides";
import { getProductEditorialContent } from "@/lib/content/product-content";
import { productSalesSeo, productSearchMeta } from "@/lib/seo/sales-pages";
import Link from "next/link";
import { flormedPetCounterpart } from "@/lib/catalog/flormed-pet-pairs";
import { humanFlormedCounterpart, momentLineFor } from "@/lib/content/human-floral-extras";
import { siteGtinFor } from "@/lib/catalog/ean";
import { notFound, redirect } from "next/navigation";

import {
  bioProducts,
  getProduct,
  type BioProduct,
} from "@/lib/catalog/bio-products";

const productPhysicalRoots: Record<string, string> = {
  adulto: "floral-adulto",
  pet: "floral-pet",
  infantil: "floral-infantil",
  baby: "floral-baby",
  kids: "floral-kids",
  teen: "floral-teen",
  "virtudes-divinas": "floral-virtudes",
  cosmeticos: "cosmeticos-humanos",
  "cosmeticos-pet": "cosmeticos-pet",
  "dose-unica": "dose-unica",
  "home-care": "home-care",
};

function normalizePhysicalName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function findProductFolder(product: BioProduct) {
  const root =
    product.lineSlug === "pet" &&
    product.category === "Snack Floral"
      ? "snack-flowers"
      : productPhysicalRoots[product.lineSlug];

  if (!root) {
    return null;
  }

  const rootAbsolute = path.join(
    process.cwd(),
    "public",
    "products",
    root
  );

  if (!fs.existsSync(rootAbsolute)) {
    return null;
  }

  const expectedNames =
    [
      normalizePhysicalName(
        product.name
      ),

      normalizePhysicalName(
        product.slug
          .replace(
            /^adulto-floral-em-gotas-/,
            ""
          )
          .replace(
            /^pet-floral-em-gotas-/,
            ""
          )
          .replace(
            /^pet-snack-floral-/,
            ""
          )
          .replace(
            /^baby-floral-em-gotas-/,
            ""
          )
          .replace(
            /^kids-floral-em-gotas-/,
            ""
          )
          .replace(
            /^teen-floral-em-gotas-/,
            ""
          )
          .replace(
            /^cosmeticos-(shampoo|condicionador|creme-corpo|creme-maos|sabonete-liquido)-/,
            ""
          )
          // 18/11: Pet e Home Care também (o nome "S.O.S." não bate com a pasta "rescue-sos"), sem o sufixo de tamanho.
          .replace(/^cosmeticos-pet-(shampoo|condicionador|perfume-spray|floral-de-ambiente)-/, "")
          .replace(/^home-care-sabonete-liquido-/, "")
          .replace(/-(5l|500ml)$/, "")
      ),
    ];

  const categoryFolder =
    product.lineSlug === "cosmeticos" ||
    product.lineSlug === "cosmeticos-pet"
      ? normalizePhysicalName(
          product.category
        )
      : null;

  const categoryAbsolute =
    categoryFolder
      ? path.join(
          rootAbsolute,
          categoryFolder
        )
      : null;

  const searchRoot =
    categoryAbsolute &&
    fs.existsSync(categoryAbsolute)
      ? categoryAbsolute
      : rootAbsolute;

  const expectedName =
    expectedNames[0];

  const directCandidate =
    path.join(
      searchRoot,
      expectedName
    );

  if (fs.existsSync(directCandidate)) {
    return {
      absolute: directCandidate,
      publicBase:
        `/${path
          .relative(
            path.join(
              process.cwd(),
              "public"
            ),
            directCandidate
          )
          .replace(/\\/g, "/")}`,
    };
  }

  function walk(current: string): string[] {
    const entries =
      fs.readdirSync(current, {
        withFileTypes: true,
      });

    const dirs =
      entries.filter(
        (entry) =>
          entry.isDirectory()
      );

    if (dirs.length === 0) {
      return [current];
    }

    return dirs.flatMap(
      (entry) =>
        walk(
          path.join(
            current,
            entry.name
          )
        )
    );
  }

  const leafFolders =
    walk(searchRoot);

  const matched =
    leafFolders.find(
      (folder) => {
        const folderName =
          normalizePhysicalName(
            path.basename(
              folder
            )
          );

        return (
          expectedNames.includes(
            folderName
          )
        );
      }
    );

  if (!matched) {
    return null;
  }

  const relative =
    path
      .relative(
        path.join(
          process.cwd(),
          "public"
        ),
        matched
      )
      .replace(/\\/g, "/");

  return {
    absolute: matched,
    publicBase: `/${relative}`,
  };
}

function getProductGallery(product: BioProduct) {
  const folder =
    findProductFolder(product);

  if (!folder) {
    return [];
  }

  const files =
    fs.readdirSync(
      folder.absolute,
      {
        withFileTypes: true,
      }
    )
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(jpg|jpeg|png|webp|avif)$/i.test(
          entry.name
        )
    )
    .map(
      (entry) =>
        entry.name
    )
    .sort(
      (a, b) => {
        const aNumber =
          a.match(/^(\d+)/);

        const bNumber =
          b.match(/^(\d+)/);

        if (aNumber && bNumber) {
          const diff =
            Number(aNumber[1]) -
            Number(bNumber[1]);

          if (diff !== 0) {
            return diff;
          }
        }

        if (aNumber && !bNumber) return -1;
        if (!aNumber && bNumber) return 1;

        return a.localeCompare(
          b,
          "pt-BR",
          {
            numeric: true,
            sensitivity: "base",
          }
        );
      }
    );

  return files.map(
    (file) =>
      `${folder.publicBase}/${file}`
  );
}
function getPetPerfume500Gallery() {
  const folderAbsolute =
    path.join(
      process.cwd(),
      "public",
      "products",
      "cosmeticos-pet",
      "perfume-spray",
      "perfume500"
    );

  if (
    !fs.existsSync(
      folderAbsolute
    )
  ) {
    return [];
  }

  function collect(
    current: string
  ): string[] {
    const entries =
      fs.readdirSync(
        current,
        {
          withFileTypes: true,
        }
      );

    return entries.flatMap(
      (entry) => {
        const absolute =
          path.join(
            current,
            entry.name
          );

        if (
          entry.isDirectory()
        ) {
          return collect(
            absolute
          );
        }

        if (
          entry.isFile() &&
          /\.(jpg|jpeg|png|webp|avif)$/i.test(
            entry.name
          )
        ) {
          return [
            "/" +
            path
              .relative(
                path.join(
                  process.cwd(),
                  "public"
                ),
                absolute
              )
              .replace(
                /\\/g,
                "/"
              ),
          ];
        }

        return [];
      }
    );
  }

  return collect(
    folderAbsolute
  ).sort(
    (a, b) =>
      a.localeCompare(
        b,
        "pt-BR",
        {
          numeric: true,
          sensitivity: "base",
        }
      )
  );
}

function imageExists(
  publicPath: string
) {
  const cleanPath =
    publicPath.replace(
      /^\//,
      ""
    );

  return fs.existsSync(
    path.join(
      process.cwd(),
      "public",
      cleanPath
    )
  );
}

function isPairCategory(
  category: string
) {
  const normalized =
    category
      .trim()
      .toLowerCase();

  return (
    normalized ===
      "shampoo" ||
    normalized ===
      "condicionador"
  );
}

function comboPrice(
  values:
    Array<
      number | null
    >
) {
  if (
    values.some(
      (value) =>
        value === null
    )
  ) {
    return null;
  }

  const total =
    values.reduce<number>(
      (
        sum,
        value
      ) =>
        sum +
        (
          value ??
          0
        ),
      0
    );

  return Math.round(
    total *
    0.9
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  // Apresentações maiores (-5l, perfume -500ml) redirecionam para a página base: metadata/canonical da base.
  const slug = normalizeProductSlug(rawSlug);
  const product = getProduct(slug);

  if (!product) notFound();

  const prefix = /^floral/i.test(product.category) ? "Floral" : product.category;
  const base = `${prefix} ${product.name}`;
  // Não repete a linha quando o nome já a contém (ex.: Virtudes Divinas Amor).
  // Páginas de venda com título e descrição de busca próprios (SEO Bio, 24/12): src/lib/seo/sales-pages.ts.
  const sales = productSearchMeta(product.slug);
  const title = sales?.title ?? (base.toLowerCase().includes(product.line.toLowerCase()) ? `${base} | Bio Florais` : `${base} · ${product.line} | Bio Florais`);
  const description = sales?.description ?? productDescription(
    { name: product.name, content: product.content, line: product.line, category: product.category },
    getProductEditorialContent(product.slug)?.about
  );
  // Imagem REAL da galeria (nunca o campo vazio product.image); sem galeria, a arte da linha.
  const image = getProductGallery(product)[0] ?? LINE_SEO[product.lineSlug]?.ogImage ?? OG_IMAGES.home;

  return {
    title,
    description,
    alternates: { canonical: `/produto/${product.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/produto/${product.slug}`,
      siteName: "Bio Florais",
      locale: "pt_BR",
      images: [{ url: image, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params:
    Promise<{
      slug: string;
    }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const {
    slug,
  } =
    await params;
  const query = await searchParams;

  if (
    slug.startsWith("cosmeticos-pet-") &&
    slug.endsWith("-5l")
  ) {
    redirect(forwardQuery(`/produto/${slug.slice(0, -3)}`, query));
  }

  if (
    slug.startsWith(
      "cosmeticos-pet-perfume-spray-"
    ) &&
    slug.endsWith("-500ml")
  ) {
    // 25/12: abre a página já no tamanho de 500 ml (o preço da vitrine do Google e da Meta é o do 500 ml).
    redirect(forwardQuery(`/produto/${slug.slice(0, -6)}`, { ...query, tamanho: "500ml" }));
  }

  const product =
    getProduct(slug);

  if (!product) {
    notFound();
  }

  const isPair =
    isPairCategory(
      product.category
    );

  const hasPet5lMatrix =
    isPair &&
    product.lineSlug === "cosmeticos-pet";

  // Cosméticos (humano): Shampoo e Condicionador 300 ml + Combo. Antes só a linha Pet tinha a tabela de
  // variações; aqui o produto era "par" (preço do cabeçalho escondido) e caía no botão sem preço.
  const hasHumanPairMatrix =
    isPair &&
    product.lineSlug === "cosmeticos";

  const isPetPerfume =
    product.lineSlug ===
      "cosmeticos-pet" &&
    product.category ===
      "Perfume Spray" &&
    !product.slug.endsWith(
      "-500ml"
    );

  const perfume500 =
    isPetPerfume
      ? bioProducts.find(
          (candidate) =>
            candidate.slug ===
            `${product.slug}-500ml`
        )
      : undefined;

  // Tamanho aberto: com ?tamanho=500ml, volume, preço do topo, dados estruturados e medição são os do 500 ml.
  const shown = perfume500 && query.tamanho === "500ml" ? perfume500 : product;
  const shownPath = `/produto/${product.slug}${shown === product ? "" : "?tamanho=500ml"}`;

  const pairProducts =
    isPair
      ? bioProducts.filter(
          (candidate) =>
            candidate.lineSlug ===
              product.lineSlug &&
            candidate.name ===
              product.name &&
            isPairCategory(
              candidate.category
            )
        )
      : [
          product,
        ];

  const shampoo500 =
    pairProducts.find(
      (item) =>
        item.category
          .toLowerCase() ===
          "shampoo" &&
        !item.slug.endsWith("-5l")
    );

  const conditioner500 =
    pairProducts.find(
      (item) =>
        item.category
          .toLowerCase() ===
          "condicionador" &&
        !item.slug.endsWith("-5l")
    );

  const shampoo5l =
    pairProducts.find(
      (item) =>
        item.category
          .toLowerCase() ===
          "shampoo" &&
        item.slug.endsWith("-5l")
    );

  const conditioner5l =
    pairProducts.find(
      (item) =>
        item.category
          .toLowerCase() ===
          "condicionador" &&
        item.slug.endsWith("-5l")
    );

  const kitPrice500 =
    shampoo500 &&
    conditioner500
      ? comboPrice([
          shampoo500.priceCents,
          conditioner500.priceCents,
        ])
      : null;

  // Itens dos kits (para o preço do kit na campanha: vale o maior desconto).
  const kitItems500 = shampoo500 && conditioner500 && shampoo500.priceCents && conditioner500.priceCents
    ? [{ slug: shampoo500.slug, priceCents: shampoo500.priceCents }, { slug: conditioner500.slug, priceCents: conditioner500.priceCents }]
    : [];
  const kitItems5l = shampoo5l && conditioner5l && shampoo5l.priceCents && conditioner5l.priceCents
    ? [{ slug: shampoo5l.slug, priceCents: shampoo5l.priceCents }, { slug: conditioner5l.slug, priceCents: conditioner5l.priceCents }]
    : [];

  const kitPrice5l =
    shampoo5l &&
    conditioner5l
      ? comboPrice([
          shampoo5l.priceCents,
          conditioner5l.priceCents,
        ])
      : null;

  const galleryProduct =
    shampoo500 ??
    product;

  const baseGallery =
    getProductGallery(
      galleryProduct
    );

  const gallery =
    isPetPerfume
      ? Array.from(
          new Set([
            ...baseGallery,
            ...getPetPerfume500Gallery(),
          ])
        )
      : baseGallery;

  const mainImage =
    gallery[0] ??
    shampoo500?.image ??
    product.image;

  const hasImage =
    Boolean(mainImage) &&
    imageExists(mainImage);

  const editorial =
    getProductEditorialContent(
      product.slug
    );

  // Floral Pet em gotas <-> Flormed Pet (24/12): a outra versão aparece no topo e primeiro nas sugestões.
  // Página humana (BIO-2601, 26/12): floral adulto com Flormed do mesmo nome mostra "Também em Flormed" no mesmo lugar.
  const counterpartSlug = flormedPetCounterpart(product.slug) ?? humanFlormedCounterpart(product.slug);
  const useMoment = momentLineFor(product.slug);
  const counterpart = counterpartSlug ? getProduct(counterpartSlug) ?? null : null;

  const related =
    [
      ...(counterpart ? [counterpart] : []),
      ...bioProducts.filter(
        (candidate) =>
          candidate.lineSlug ===
            product.lineSlug &&
          candidate.name !==
            product.name &&
          candidate.slug !==
            counterpart?.slug
      ),
    ]
      .slice(
        0,
        4
      );

  // Product + Offer (schema.org): availability InStock fixo (catálogo estático, aprovado pela mestre).
  const siteUrl = getSiteUrl();
  const absolute = (url: string) => (/^https?:/i.test(url) ? url : `${siteUrl}${url.startsWith("/") ? "" : "/"}${url}`);
  const jsonLdImages = gallery.slice(0, 5).map(absolute);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: productDescription(
      { name: product.name, content: shown.content, line: product.line, category: product.category },
      editorial?.about
    ),
    sku: shown.slug,
    // EAN do mesmo produto mostrado (igual ao feed); sem EAN confirmado, o campo não aparece.
    ...(siteGtinFor(shown.slug) ? { gtin13: siteGtinFor(shown.slug) } : {}),
    url: `${siteUrl}${shownPath}`,
    brand: { "@type": "Brand", name: "Bio Florais" },
    ...(jsonLdImages.length > 0 ? { image: jsonLdImages } : {}),
    ...(shown.priceCents && shown.priceCents > 0
      ? {
          offers: {
            "@type": "Offer",
            url: `${siteUrl}${shownPath}`,
            priceCurrency: "BRL",
            price: (shown.priceCents / 100).toFixed(2),
            availability: "https://schema.org/InStock",
            // Mesmos textos de /frete-e-entrega e /trocas-e-devolucoes (sem prazo de entrega inventado).
            shippingDetails: shippingDetailsJsonLd(shown.priceCents),
            hasMerchantReturnPolicy: merchantReturnPolicyJsonLd(siteUrl),
          },
        }
      : {}),
  };

  // Abertura e perguntas frequentes das páginas de venda (SEO Bio, 24/12).
  const sales = productSalesSeo(product.slug);
  const faqLd = sales
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        inLanguage: "pt-BR",
        mainEntity: sales.faq.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
      }
    : null;

  const breadcrumbLd = breadcrumbJsonLd(siteUrl, [
    { name: "Início", path: "/" },
    { name: product.line, path: `/linha/${product.lineSlug}` },
    { name: product.name, path: `/produto/${product.slug}` },
  ]);
  const altName = imageAlt({ name: product.name, lineName: product.line, category: product.category });

  return (
    <main
      className="
        min-h-screen
        bg-[#fffdf9]
        pb-[88px]
        text-[#2f2231]
        lg:pb-0
      "
    >
      <ViewContentEvent slug={shown.slug} name={shown.name} priceCents={shown.priceCents} />
      <script
        type="application/ld+json"
        // "<" escapado: o JSON nunca fecha a tag <script>.
        dangerouslySetInnerHTML={{ __html: jsonLdString(productJsonLd) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbLd) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqLd) }} />}
      <header
        className="
          border-b
          border-[#eadfd9]
          bg-white
        "
      >
        <div
          className="
            mx-auto
            flex
            max-w-[1440px]
            items-center
            justify-between
            px-5
            py-3
            lg:px-10
            lg:py-5
          "
        >
          <Link
            href="/"
            className="
              font-serif
              text-2xl
              font-semibold
              text-[#55245f]
            "
          >
            Bio Florais
          </Link>

          <Link
            href={
              `/linha/${product.lineSlug}`
            }
            className="
              text-sm
              font-bold
              text-[#63326d]
            "
          >
            Voltar para {
              product.line
            }
          </Link>
        </div>
      </header>

      <section
        className="
          mx-auto
          grid
          max-w-[1280px]
          grid-cols-[minmax(0,1fr)]
          gap-4
          px-5
          py-4
          lg:grid-cols-2
          lg:gap-8
          lg:px-10
          lg:py-10
        "
      >
        <div className="min-w-0">
          <ProductGallery
            images={
              gallery.length > 0
                ? gallery
                : hasImage && mainImage
                  ? [mainImage]
                  : []
            }
            productName={
              altName
            }
          />
          {Boolean(shampoo5l || conditioner5l) && (
            <p className="mt-2 text-center text-xs font-bold text-[#746471]" data-testid="aviso-foto-500ml">
              Foto do frasco de 500 ml. O tamanho de 5 L é vendido em galão.
            </p>
          )}
          {perfume500 && getPetPerfume500Gallery().length === 0 && (
            <p className="mt-2 text-center text-xs font-bold text-[#746471]" data-testid="aviso-foto-120ml">
              Foto do frasco de 120 ml.
            </p>
          )}
        </div>

        <div
          className="
            flex
            flex-col
            justify-center
          "
        >
          <p
            className="
              text-xs
              font-extrabold
              uppercase
              tracking-[0.2em]
              text-[#a0742b]
            "
          >
            {
              product.line
            }
          </p>

          <h1
            className="
              mt-2
              font-serif
              text-4xl
              font-semibold
              leading-[1.04]
              tracking-[-0.04em]
              text-[#422347]
              sm:text-5xl
              lg:mt-4
              lg:text-6xl
            "
          >
            {
              product.name
            }
          </h1>

          {sales && (
            <p className="mt-3 max-w-[620px] text-base leading-7 text-[#5f4f5d]" data-testid="abertura-venda">
              {sales.intro}
            </p>
          )}

          {guideForProduct(product.slug) && (
            <Link href={`/guia/${guideForProduct(product.slug)!.slug}`} className="mt-2 text-sm font-bold text-[#63326d] underline underline-offset-4" data-testid="link-guia">
              Como usar e perguntas frequentes
            </Link>
          )}

          {useMoment && (
            <p className="mt-2 max-w-[620px] text-base font-semibold leading-7 text-[#63326d]" data-testid="momento-de-uso">
              {useMoment}
            </p>
          )}

          {counterpart && (
            <Link
              href={`/produto/${counterpart.slug}`}
              className="mt-3 inline-flex w-fit items-center gap-2 rounded-full border border-[#d9c7cf] bg-[#faf5ef] px-4 py-2 text-sm font-bold text-[#63326d] hover:bg-[#f3e9e1]"
              data-testid="link-outra-versao-pet"
            >
              {/flormed/.test(counterpart.slug)
                ? `Também em Flormed: bisnaga de 31 g, sem álcool (${counterpart.name})`
                : `Também em gotas: frasco de 31 ml (Floral Pet ${counterpart.name})`}
            </Link>
          )}

          {!isPair && (
            <>
              {
                shown.content &&
                (
                  <p
                    className="
                      mt-1
                      text-base
                      text-[#746471]
                      lg:mt-4
                      lg:text-lg
                    "
                  >
                    {
                      shown.content
                    }
                  </p>
                )
              }

              <CampaignPrice
                priceCents={shown.priceCents}
                slug={shown.slug}
                withPix
                testId="preco-produto"
                className="mt-3 text-4xl font-extrabold text-[#55245f] lg:mt-7"
              />
            </>
          )}



          {hasHumanPairMatrix ? (
            <div className="mt-7 overflow-hidden rounded-[24px] border border-[#ddcfda] bg-white" data-testid="variacoes-cosmeticos">
              {(
                [
                  { key: "shampoo", label: "Shampoo", item: shampoo500 },
                  { key: "condicionador", label: "Condicionador", item: conditioner500 },
                ] as const
              )
                .filter((row) => row.item)
                .map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-4 border-b border-[#eadfd9] p-4">
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#422347]">{row.label}</p>
                    {row.item?.content && (
                      <p className="text-xs font-bold text-[#8d7789]">{row.item.content.replace(/(\d)([A-Za-z])/, "$1 $2")}</p>
                    )}
                  </div>

                  {row.item ? (
                    <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
                      <p className="text-xl font-extrabold text-[#55245f]"><CampaignPriceInline priceCents={row.item.priceCents} slug={row.item.slug} /></p>

                      <AddToCartButton
                        mode="product"
                        product={{
                          productSlug: row.item.slug,
                          name: row.item.name,
                          image: row.item.image ?? null,
                        }}
                        className="rounded-full bg-[#63326d] px-5 py-2.5 text-sm font-extrabold text-white"
                      >
                        Escolher
                      </AddToCartButton>
                    </div>
                  ) : (
                    <p className="text-sm text-[#9b8c98]">Indisponível</p>
                  )}
                </div>
              ))}

              {shampoo500 && conditioner500 && kitPrice500 !== null && (
              <div className="flex items-center justify-between gap-4 bg-[#fff8e8] p-4">
                <div className="min-w-0">
                  <p className="font-extrabold text-[#422347]">Combo</p>
                  <p className="text-xs font-bold text-[#9b6c24]">Shampoo + Condicionador</p>
                  <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#9b6c24]">10% de desconto</p>
                </div>

                {(
                  <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <p className="text-xl font-extrabold text-[#55245f]"><CampaignKitPriceInline comboCents={kitPrice500} comboPercent={bioOffers.BIO_SHAMPOO_CONDICIONADOR_10.discountPercent} items={kitItems500} /></p>

                    <AddToCartButton
                      mode="combo"
                      shampoo={{ productSlug: shampoo500.slug, name: shampoo500.name, image: shampoo500.image ?? null }}
                      conditioner={{ productSlug: conditioner500.slug, name: conditioner500.name, image: conditioner500.image ?? null }}
                      className="rounded-full bg-[#63326d] px-5 py-2.5 text-sm font-extrabold text-white"
                    >
                      Escolher
                    </AddToCartButton>
                  </div>
                )}
              </div>
              )}
            </div>
          ) : hasPet5lMatrix ? (
            <div className="mt-7">
              <div
                className="
                  overflow-hidden
                  rounded-[24px]
                  border
                  border-[#ddcfda]
                  bg-white
                "
              >
                <div
                  className="
                    grid
                    grid-cols-[1.15fr_1fr_1fr]
                    border-b
                    border-[#eadfd9]
                    bg-[#faf6ee]
                  "
                >
                  <div className="p-4">
                    <p
                      className="
                        text-xs
                        font-extrabold
                        uppercase
                        tracking-[0.14em]
                        text-[#8d7789]
                      "
                    >
                      Produto
                    </p>
                  </div>

                  <div
                    className="
                      border-l
                      border-[#eadfd9]
                      p-4
                      text-center
                    "
                  >
                    <p
                      className="
                        text-sm
                        font-extrabold
                        uppercase
                        tracking-[0.12em]
                        text-[#55245f]
                      "
                    >
                      500 ml
                    </p>
                  </div>

                  <div
                    className="
                      border-l
                      border-[#eadfd9]
                      bg-[#fff8e8]
                      p-4
                      text-center
                    "
                  >
                    <p
                      className="
                        text-sm
                        font-extrabold
                        uppercase
                        tracking-[0.12em]
                        text-[#9b6c24]
                      "
                    >
                      5 L
                    </p>
                  </div>
                </div>

                {/* SHAMPOO */}
                <div
                  className="
                    grid
                    grid-cols-[1.15fr_1fr_1fr]
                    border-b
                    border-[#eadfd9]
                  "
                >
                  <div
                    className="
                      flex
                      items-center
                      p-4
                    "
                  >
                    <p
                      className="
                        font-extrabold
                        text-[#422347]
                      "
                    >
                      Shampoo
                    </p>
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#eadfd9]
                      p-4
                    "
                  >
                    {shampoo500 ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignPriceInline priceCents={shampoo500.priceCents} slug={shampoo500.slug} />
                        </p>

                        <AddToCartButton
                          mode="product"
                          product={{
                            productSlug:
                              shampoo500.slug,
                            name:
                              shampoo500.name,
                            image:
                              shampoo500.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#eadfd9]
                      bg-[#fffdf8]
                      p-4
                    "
                  >
                    {shampoo5l ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignPriceInline priceCents={shampoo5l.priceCents} slug={shampoo5l.slug} />
                        </p>

                        <AddToCartButton
                          mode="product"
                          product={{
                            productSlug:
                              shampoo5l.slug,
                            name:
                              shampoo5l.name,
                            image:
                              shampoo5l.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>
                </div>

                {/* CONDICIONADOR */}
                <div
                  className="
                    grid
                    grid-cols-[1.15fr_1fr_1fr]
                    border-b
                    border-[#eadfd9]
                  "
                >
                  <div
                    className="
                      flex
                      items-center
                      p-4
                    "
                  >
                    <p
                      className="
                        font-extrabold
                        text-[#422347]
                      "
                    >
                      Condicionador
                    </p>
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#eadfd9]
                      p-4
                    "
                  >
                    {conditioner500 ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignPriceInline priceCents={conditioner500.priceCents} slug={conditioner500.slug} />
                        </p>

                        <AddToCartButton
                          mode="product"
                          product={{
                            productSlug:
                              conditioner500.slug,
                            name:
                              conditioner500.name,
                            image:
                              conditioner500.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#eadfd9]
                      bg-[#fffdf8]
                      p-4
                    "
                  >
                    {conditioner5l ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignPriceInline priceCents={conditioner5l.priceCents} slug={conditioner5l.slug} />
                        </p>

                        <AddToCartButton
                          mode="product"
                          product={{
                            productSlug:
                              conditioner5l.slug,
                            name:
                              conditioner5l.name,
                            image:
                              conditioner5l.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>
                </div>

                {/* COMBO */}
                <div
                  className="
                    grid
                    grid-cols-[1.15fr_1fr_1fr]
                    bg-[#fff8e8]
                  "
                >
                  <div
                    className="
                      flex
                      flex-col
                      justify-center
                      p-4
                    "
                  >
                    <p
                      className="
                        font-extrabold
                        text-[#422347]
                      "
                    >
                      Combo
                    </p>

                    <p
                      className="
                        mt-1
                        text-xs
                        font-bold
                        text-[#9b6c24]
                      "
                    >
                      Shampoo + Condicionador
                    </p>

                    <p
                      className="
                        mt-1
                        text-xs
                        font-extrabold
                        uppercase
                        tracking-[0.08em]
                        text-[#9b6c24]
                      "
                    >
                      10% de desconto
                    </p>
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#dec68f]
                      p-4
                    "
                  >
                    {shampoo500 &&
                    conditioner500 ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignKitPriceInline comboCents={kitPrice500} comboPercent={bioOffers.BIO_SHAMPOO_CONDICIONADOR_10.discountPercent} items={kitItems500} />
                        </p>

                        <AddToCartButton
                          mode="combo"
                          shampoo={{
                            productSlug:
                              shampoo500.slug,
                            name:
                              shampoo500.name,
                            image:
                              shampoo500.image ??
                              null,
                          }}
                          conditioner={{
                            productSlug:
                              conditioner500.slug,
                            name:
                              conditioner500.name,
                            image:
                              conditioner500.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>

                  <div
                    className="
                      flex
                      flex-col
                      items-center
                      justify-center
                      gap-3
                      border-l
                      border-[#dec68f]
                      p-4
                    "
                  >
                    {shampoo5l &&
                    conditioner5l ? (
                      <>
                        <p
                          className="
                            text-xl
                            font-extrabold
                            text-[#55245f]
                          "
                        >
                          <CampaignKitPriceInline comboCents={kitPrice5l} comboPercent={bioOffers.BIO_SHAMPOO_CONDICIONADOR_10.discountPercent} items={kitItems5l} />
                        </p>

                        <AddToCartButton
                          mode="combo"
                          shampoo={{
                            productSlug:
                              shampoo5l.slug,
                            name:
                              shampoo5l.name,
                            image:
                              shampoo5l.image ??
                              null,
                          }}
                          conditioner={{
                            productSlug:
                              conditioner5l.slug,
                            name:
                              conditioner5l.name,
                            image:
                              conditioner5l.image ??
                              null,
                          }}
                          className="
                            rounded-full
                            bg-[#63326d]
                            px-5
                            py-2.5
                            text-sm
                            font-extrabold
                            text-white
                          "
                        >
                          Escolher
                        </AddToCartButton>
                      </>
                    ) : (
                      <p className="text-sm text-[#9b8c98]">
                        Indisponível
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : isPetPerfume &&
            perfume500 ? (
            <div
              className="
                mt-7
                grid
                gap-4
                sm:grid-cols-2
              "
            >
              <div
                className="
                  rounded-[22px]
                  border
                  border-[#ddcfda]
                  bg-white
                  p-5
                "
              >
                <p
                  className="
                    text-xs
                    font-extrabold
                    uppercase
                    tracking-[0.14em]
                    text-[#a0742b]
                  "
                >
                  Perfume 120 ml
                </p>

                <p
                  className="
                    mt-3
                    text-3xl
                    font-extrabold
                    text-[#55245f]
                  "
                >
                  <CampaignPriceInline priceCents={product.priceCents} slug={product.slug} />
                </p>

                <AddToCartButton
                  mode="product"
                  product={{
                    productSlug:
                      product.slug,
                    name:
                      product.name,
                    image:
                      mainImage ||
                      product.image ||
                      null,
                  }}
                  className="
                    mt-5
                    w-full
                    rounded-full
                    bg-[#63326d]
                    px-5
                    py-3
                    text-sm
                    font-extrabold
                    text-white
                  "
                >
                  Escolher
                </AddToCartButton>
              </div>

              <div
                className={`rounded-[22px] border border-[#c99c45] bg-[#fff8e8] p-5${shown === perfume500 ? " order-first" : ""}`}
              >
                <p
                  className="
                    text-xs
                    font-extrabold
                    uppercase
                    tracking-[0.14em]
                    text-[#9b6c24]
                  "
                >
                  Perfume 500 ml
                </p>

                <p
                  className="
                    mt-3
                    text-3xl
                    font-extrabold
                    text-[#55245f]
                  "
                >
                  <CampaignPriceInline priceCents={perfume500.priceCents} slug={perfume500.slug} />
                </p>

                <AddToCartButton
                  mode="product"
                  product={{
                    productSlug:
                      perfume500.slug,
                    name:
                      perfume500.name,
                    image:
                      perfume500.image ??
                      null,
                  }}
                  className="
                    mt-5
                    w-full
                    rounded-full
                    bg-[#63326d]
                    px-5
                    py-3
                    text-sm
                    font-extrabold
                    text-white
                  "
                >
                  Escolher
                </AddToCartButton>
              </div>
            </div>
          ) : (
            <ProductPurchaseActions
              priceCents={product.priceCents}
              badges={trustBadges({ lineSlug: product.lineSlug, category: product.category })}
              howToUse={shortHowToUse(editorial?.howToUse)}
              showKit={showsFreeShippingKit(product)}
              combosV42={comboV42ViewFor(product.slug)}
              product={{
                productSlug:
                  product.slug,
                name:
                  product.name,
                image:
                  mainImage ||
                  product.image ||
                  null,
              }}
            />
          )}
        </div>
      </section>
      <section
        className="
          mx-auto
          max-w-[1280px]
          px-5
          pb-9
          lg:px-10
          lg:pb-10
        "
      >
        <div
          className="
            mt-8
            overflow-hidden
            rounded-[28px]
            border
            border-[#eadfd9]
            bg-white
          "
        >
          <div
            className="
              border-b
              border-[#eee4de]
              px-6
              py-6
            "
          >
            <p
              className="
                text-xs
                font-extrabold
                uppercase
                tracking-[0.18em]
                text-[#a0742b]
              "
            >
              Saiba mais
            </p>

            <h2
              className="
                mt-1
                font-serif
                text-3xl
                font-semibold
                text-[#422347]
              "
            >
              Informações do produto
            </h2>
          </div>

          {editorial ? (
            <div
              className="
                divide-y
                divide-[#eee4de]
              "
            >
              <section
                className="
                  px-6
                  py-6
                "
              >
                <h3
                  className="
                    text-lg
                    font-extrabold
                    text-[#422347]
                  "
                >
                  Sobre
                </h3>

                <p
                  className="
                    mt-3
                    leading-7
                    text-[#756674]
                  "
                >
                  {editorial.about}
                </p>
              </section>

              {editorial.indication && (
                <section
                  className="
                    px-6
                    py-4
                  "
                >
                  <h3
                    className="
                      text-lg
                      font-extrabold
                      text-[#422347]
                    "
                  >
                    Indicação
                  </h3>

                  <p
                    className="
                      mt-3
                      leading-7
                      text-[#756674]
                    "
                  >
                    {editorial.indication}
                  </p>
                </section>
              )}

              {editorial.howToUse && (
                <section
                  className="
                    px-6
                    py-4
                  "
                >
                  <h3
                    id="como-usar"
                    className="
                      scroll-mt-24
                      text-lg
                      font-extrabold
                      text-[#422347]
                    "
                  >
                    Como usar
                  </h3>

                  <p
                    className="
                      mt-3
                      leading-7
                      text-[#756674]
                    "
                  >
                    {editorial.howToUse}
                  </p>
                </section>
              )}

              {editorial.ingredients && (
                <section
                  className="
                    px-6
                    py-4
                  "
                >
                  <h3
                    className="
                      text-lg
                      font-extrabold
                      text-[#422347]
                    "
                  >
                    Ingredientes
                  </h3>

                  <p
                    className="
                      mt-3
                      text-sm
                      leading-6
                      text-[#756674]
                    "
                  >
                    {editorial.ingredients}
                  </p>
                </section>
              )}

              {editorial.importantNote && (
                <section
                  className="
                    bg-[#faf6ee]
                    px-6
                    py-4
                  "
                >
                  <h3
                    className="
                      text-base
                      font-extrabold
                      text-[#422347]
                    "
                  >
                    Importante
                  </h3>

                  <p
                    className="
                      mt-2
                      text-sm
                      leading-6
                      text-[#756674]
                    "
                  >
                    {editorial.importantNote}
                  </p>
                </section>
              )}
            </div>
          ) : (
            <div
              className="
                px-6
                py-7
              "
            >
              <p
                className="
                  leading-7
                  text-[#756674]
                "
              >
                Estamos preparando as informações completas desta versão.
              </p>
            </div>
          )}
        </div>
      </section>

      {sales && (
        <section className="mx-auto max-w-[920px] px-5 py-12 lg:px-10" data-testid="perguntas-venda">
          <h2 className="font-serif text-3xl font-semibold text-[#422347]">Perguntas frequentes</h2>
          <div className="mt-5 space-y-5">
            {sales.faq.map((item) => (
              <div key={item.question}>
                <h3 className="text-lg font-extrabold text-[#422347]">{item.question}</h3>
                <p className="mt-1 leading-7 text-[#756674]">{item.answer}</p>
              </div>
            ))}
          </div>
          <h2 className="mt-10 font-serif text-2xl font-semibold text-[#422347]">Veja também</h2>
          <ul className="mt-3 space-y-2">
            {sales.links.map((item) => (
              <li key={item.path}>
                <Link href={item.path} className="font-bold text-[#63326d] underline underline-offset-4">
                  {item.label}
                </Link>
                <span className="text-[#746471]">: {item.about}</span>
              </li>
            ))}
          </ul>
        </section>
      )}


      {related.length >
        0 && (
        <section
          className="
            border-t
            border-[#eadfd9]
            bg-[#faf5ef]
            px-5
            py-14
            lg:px-10
          "
        >
          <div
            className="
              mx-auto
              max-w-[1280px]
            "
          >
            <p
              className="
                text-xs
                font-extrabold
                uppercase
                tracking-[0.2em]
                text-[#a0742b]
              "
            >
              Você também pode gostar
            </p>

            <h2
              className="
                mt-3
                font-serif
                text-4xl
                font-semibold
                text-[#422347]
              "
            >
              Complete seu cuidado.
            </h2>

            <div
              className="
                mt-7
                grid
                gap-5
                sm:grid-cols-2
                lg:grid-cols-4
              "
            >
              {related.map(
                (
                  item
                ) => {
                  const relatedGallery =
                    getProductGallery(
                      item
                    );

                  const relatedImage =
                    relatedGallery[0] ??
                    item.image;

                  const hasRelatedImage =
                    Boolean(
                      relatedImage
                    ) &&
                    imageExists(
                      relatedImage
                    );

                  return (
                    <Link
                      key={
                        item.slug
                      }
                      href={
                        `/produto/${item.slug}`
                      }
                      className="
                        overflow-hidden
                        rounded-[20px]
                        border
                        border-[#eadfd9]
                        bg-white
                      "
                    >
                      <div
                        className="
                          relative
                          aspect-[4/5]
                          overflow-hidden
                          rounded-t-[20px]
                          bg-transparent
                        "
                      >
                        {hasRelatedImage ? (
                          <Image
                            src={
                              relatedImage
                            }
                            alt={imageAlt({ name: item.name, lineName: item.line, category: item.category })}
                            fill
                            sizes="
                              (max-width: 640px)
                              50vw,
                              25vw
                            "
                            className="
                              object-cover
                            "
                          />
                        ) : (
                          <div
                            className="
                              flex
                              h-full
                              items-center
                              justify-center
                              text-xs
                              font-bold
                              text-[#a08c9e]
                            "
                          >
                            Foto em preparação
                          </div>
                        )}
                      </div>

                      <div
                        className="
                          p-4
                        "
                      >
                        <p
                          className="
                            font-bold
                            text-[#422347]
                          "
                        >
                          {
                            item.name
                          }
                        </p>

                        <p
                          className="
                            mt-2
                            text-sm
                            font-extrabold
                            text-[#63326d]
                          "
                        >
                          <CampaignPriceInline priceCents={item.priceCents} slug={item.slug} />
                        </p>
                      </div>
                    </Link>
                  );
                }
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}









