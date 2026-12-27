import { NextResponse } from "next/server";

import {
  bioProducts,
} from "@/lib/catalog/bio-products";

import {
  calculateSelectedOffers,
} from "@/lib/commerce/offers";
import { activeCampaign, campaignUnitPriceCents } from "@/lib/campaign/esquenta-black";
import { campaignSelectedOffers } from "@/lib/campaign/campaign-offers";
import { cupomXComboOn, withoutComboV42 } from "@/lib/commerce/combo-vs-coupon";
import { cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";

interface RequestItem {
  productSlug: string;
  qty: number;
}

interface RequestOffer {
  code: string;
  productSlugs: string[];
  qty: number;
}

interface QuoteRequest {
  items?: RequestItem[];
  offers?: RequestOffer[];
}

type ResolvedLine = { productSlug: string; name: string; category: string; qty: number; sitePriceCents: number; unitPriceCents: number };

/** Lado do cupom: as mesmas contas da sacola, sem os combos V4.2. A tela compara com a MESMA função do pedido. */
function couponScenarioOf(
  items: ResolvedLine[],
  offers: RequestOffer[],
  campaign: ReturnType<typeof activeCampaign>,
  grossSubtotalCents: number,
  promotionDiscountCents: number
) {
  const plain = withoutComboV42(offers);
  const lines = (site: boolean) =>
    items.map((item) => ({ productSlug: item.productSlug, name: item.name, category: item.category, qty: item.qty, unitPriceCents: site ? item.sitePriceCents : item.unitPriceCents }));
  const result = calculateSelectedOffers(lines(false), campaignSelectedOffers(plain, campaign));
  const offerDiscountCents = money(result.offerDiscountCents);
  const siteOfferDiscountCents = campaign ? money(calculateSelectedOffers(lines(true), plain).offerDiscountCents) : offerDiscountCents;

  return {
    offerDiscountCents,
    totalCents: money(grossSubtotalCents - offerDiscountCents - promotionDiscountCents),
    siteTotalCents: money(grossSubtotalCents - siteOfferDiscountCents),
    offerBreakdown: result.breakdown,
    comboFreeShipping: false,
    comboNoCoupon: false,
  };
}

function money(value: number) {
  return Math.max(
    0,
    Math.round(value)
  );
}

export async function POST(
  request: Request
) {
  try {
    const body =
      (await request.json()) as QuoteRequest;

    const requestedItems =
      Array.isArray(body.items)
        ? body.items
        : [];

    const requestedOffers =
      Array.isArray(body.offers)
        ? body.offers
        : [];

    if (
      requestedItems.length === 0
    ) {
      return NextResponse.json({
        items: [],
        grossSubtotalCents: 0,
        offerDiscountCents: 0,
        promotionDiscountCents: 0,
        couponDiscountCents: 0,
        creditUsedCents: 0,
        shippingOriginalCents: 0,
        shippingSubsidyCents: 0,
        freeShippingDiscountCents: 0,
        totalCents: 0,
        siteTotalCents: 0,
        campaign: null,
        offerBreakdown: [],
      });
    }

    // Esquenta/Black (src/lib/campaign/esquenta-black.ts): a hora do servidor decide.
    const campaign = activeCampaign(Date.now());

    const catalogBySlug =
      new Map(
        bioProducts.map(
          (product) => [
            product.slug,
            product,
          ]
        )
      );

    const resolvedItems =
      requestedItems.map(
        (requested) => {
          const product =
            catalogBySlug.get(
              requested.productSlug
            );

          if (!product) {
            throw new Error(
              `Produto inválido: ${requested.productSlug}`
            );
          }

          if (
            !Number.isInteger(
              requested.qty
            ) ||
            requested.qty <= 0
          ) {
            throw new Error(
              `Quantidade inválida: ${requested.productSlug}`
            );
          }

          if (
            product.priceCents == null
          ) {
            throw new Error(
              `Produto sem preço: ${requested.productSlug}`
            );
          }

          return {
            productSlug:
              product.slug,
            name:
              product.name,
            category:
              product.category ?? "",
            qty:
              requested.qty,
            sitePriceCents:
              product.priceCents,
            unitPriceCents:
              campaignUnitPriceCents(product.priceCents, campaign, product.slug),
            image:
              product.image ?? null,
          };
        }
      );

    const grossSubtotalCents =
      resolvedItems.reduce(
        (sum, item) =>
          sum +
          item.sitePriceCents *
            item.qty,
        0
      );

    const campaignSubtotalCents =
      resolvedItems.reduce(
        (sum, item) =>
          sum +
          item.unitPriceCents *
            item.qty,
        0
      );

    const offerResult =
      calculateSelectedOffers(
        resolvedItems.map(
          (item) => ({
            productSlug:
              item.productSlug,
            name:
              item.name,
            category:
              item.category,
            qty:
              item.qty,
            unitPriceCents:
              item.unitPriceCents,
          })
        ),
        // Combo × campanha: vale o maior (o combo que não vence não soma com o preço da campanha).
        campaignSelectedOffers(requestedOffers, campaign)
      );

    const offerDiscountCents =
      money(
        offerResult.offerDiscountCents
      );

    /*
     * As próximas camadas permanecem
     * explicitamente separadas.
     *
     * Ainda NÃO estamos implantando
     * promoção, cupom, crédito ou frete
     * nesta etapa.
     */

    const promotionDiscountCents =
      grossSubtotalCents -
      campaignSubtotalCents;

    // Sem campanha: ofertas sobre o preço do site (siteTotalCents). Os cupons (comercial e criadora) somam em cascata sobre
    // totalCents, o preço já promocional (item 23, 08/12).
    const siteOfferDiscountCents = campaign
      ? money(
          calculateSelectedOffers(
            resolvedItems.map((item) => ({
              productSlug: item.productSlug,
              name: item.name,
              category: item.category,
              qty: item.qty,
              unitPriceCents: item.sitePriceCents,
            })),
            requestedOffers
          ).offerDiscountCents
        )
      : offerDiscountCents;
    const siteTotalCents = money(grossSubtotalCents - siteOfferDiscountCents);

    const couponDiscountCents = 0;
    const creditUsedCents = 0;

    const shippingOriginalCents = 0;
    const shippingSubsidyCents = 0;
    const freeShippingDiscountCents = 0;

    const totalCents =
      money(
        grossSubtotalCents -
          offerDiscountCents -
          promotionDiscountCents -
          couponDiscountCents -
          creditUsedCents +
          shippingOriginalCents -
          shippingSubsidyCents -
          freeShippingDiscountCents
      );

    return NextResponse.json({
      items:
        resolvedItems,
      grossSubtotalCents,
      offerDiscountCents,
      promotionDiscountCents,
      couponDiscountCents,
      creditUsedCents,
      shippingOriginalCents,
      shippingSubsidyCents,
      freeShippingDiscountCents,
      totalCents,
      siteTotalCents,
      campaign: campaign
        ? { key: campaign.key, percent: campaign.percent, priceLabel: campaign.priceLabel }
        : null,
      offerBreakdown:
        offerResult.breakdown ?? [],
      // Combos V4.2: frete econômico grátis próprio e cupom que não soma (a mesma conta do pedido).
      comboFreeShipping: Boolean(offerResult.comboFreeShipping),
      comboNoCoupon: Boolean(offerResult.comboNoCoupon),
      // Cupom × combo (COM-011, chave cupomXComboOn): o lado do cupom = a mesma sacola SEM os combos V4.2 (kits de hoje ficam).
      couponScenario: cupomXComboOn() && offerResult.comboNoCoupon ? couponScenarioOf(resolvedItems, requestedOffers, campaign, grossSubtotalCents, promotionDiscountCents) : null,
      // Cupom único (COM-026): a tela segue esta marca, não uma variável dela. Só vem com a chave ligada.
      ...(cupomUnicoOn() ? { singleCoupon: true } : {}),
    });
  } catch (error) {
    console.error(
      "[BIO CART QUOTE]",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível calcular a sacola.",
      },
      {
        status: 400,
      }
    );
  }
}
