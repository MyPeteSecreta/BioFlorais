import { recoveryCouponOwnerError } from "@/lib/recovery-offer";
import { scheduleOrderEmail } from "@/lib/order-emails-server";
import { activeCampaign, campaignUnitPriceCents, decideCampaignCoupons, creatorCouponBaseCents } from "@/lib/campaign/esquenta-black";
import { campaignSelectedOffers } from "@/lib/campaign/campaign-offers";
import { scenarioTotals, withoutComboV42, type ScenarioInput } from "@/lib/commerce/combo-vs-coupon";
import { chooseSingleCouponForOrder, refuseDifferentTotal, refuseTwoCoupons, type SingleCouponChoice } from "@/lib/commerce/single-coupon";
import { cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";
import type { OfferInputLine, OfferResult } from "@/lib/commerce/offers";
import { pixDiscountCents } from "@/lib/checkout/benefits";
import { isValidCnpj, isValidCpf } from "@/lib/checkout/document";
import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  and,
  eq,
  inArray,
  sql,
} from "drizzle-orm";

import { OPPREF_COOKIE, readOppRefCookie } from "@/lib/ads-tag";
import { attachOppref } from "@/lib/ads-tag-server";
import { ATTRIBUTION_COOKIE, attachAttribution, attributionFromRequest } from "@/lib/attribution-server";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { contraAbusoOn, isSelfPurchase } from "@/lib/partners/contra-abuso";
import { captureMetaCapi } from "@/lib/meta-capi";
import { validateComplement, validateOrderNote } from "@/lib/order-note";
import { attachOrderNote } from "@/lib/order-note-server";
import { db } from "@/lib/db/client";
import { PARTNER_EVENT_PARKED_UNTIL } from "@/lib/partners/confirm-paid";
import { comboWonOrderCreatedPayload } from "@/lib/partners/combo-won";

import { validatePartnerCoupon } from "@/lib/partners/academia";
import { lookupPartnerCoupon, partnerCodeHasValidLength, PartnerCouponInvalidError } from "@/lib/partners/coupon-lookup";
import { storeCreditRequest, storeCreditRefusalMessage } from "@/lib/partners/store-credit-api";
import { enqueueStoreCreditEvent } from "@/lib/partners/store-credit";
import { isStoreCreditCode, normalizeStoreCreditCode, splitStoreCredit } from "@/lib/checkout/store-credit-math";
import { finalizeMercadoPagoPaid } from "@/lib/payments/finalize-mercadopago-paid";
import { randomUUID } from "node:crypto";
import { computeB2CShipping, freeShippingBaseCents, ufFromCep } from "@/lib/checkout/shipping-b2c";

import {
  melhorEnvioProvider,
} from "@/lib/shipping/melhorenvio";

import {
  calculateSelectedOffers,
  type SelectedOfferInput,
} from "@/lib/commerce/offers";

import {
  addresses,
  couponRedemptions,
  coupons,
  customers,
  orderItems,
  orders,
  partnerEventOutbox,
  products,
} from "@/lib/db/schema";

type RequestBody = {
  customer?: {
    personType?: "pf" | "pj";
    name?: string;
    email?: string;
    phone?: string;
    cpf?: string;
    cnpj?: string;
    stateRegistration?: string;
  };

  address?: {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    district?: string;
    city?: string;
    state?: string;
  };

  items?: Array<{
    productSlug?: string;
    qty?: number;
  }>;

  /*
   * O navegador informa somente a oferta escolhida.
   * PreÃ§o e percentual nunca vÃªm do cliente.
   */
  offers?: SelectedOfferInput[];

  /*
   * O navegador escolhe a modalidade.
   * O preco sera recalculado no servidor.
   */
  shippingServiceId?: string | number | null;
  shippingServiceName?: string | null;

  couponCode?: string | null;
  partnerCouponCode?: string | null;

  /* Crédito +25% da Academia (código CRED…, 10/12): não junta com cupom; a promoção continua. */
  storeCreditCode?: string | null;

  /* Cupom único: o total que a cliente viu. Só serve para recusar diferença; o valor cobrado é sempre o do servidor. */
  expectedTotalCents?: number | null;

  /* Observações do cliente (até 500 caracteres): gravadas no pedido e enviadas ao Omie. */
  orderNote?: string | null;
};

function clean(
  value?: string | null
) {
  return value?.trim() ?? "";
}

function onlyDigits(
  value?: string | null
) {
  return clean(value).replace(/\D/g, "");
}

// Cupom de 1 uso por e-mail ja usado: mensagem direta ao cliente (400), nao o erro generico.
class CouponAlreadyUsedError extends Error {
  constructor(message = "Este cupom já foi usado neste e-mail.") {
    super(message);
  }
}

async function resolveCoupon(
  codeInput: string | null | undefined,
  subtotalCents: number,
  customerEmail: string
) {
  const code =
    clean(codeInput).toUpperCase();

  if (!code) {
    return null;
  }

  const rows =
    await db
      .select()
      .from(coupons)
      .where(
        // B2B: cupom scope='b2b' nunca vale no B2C.
        and(
          eq(coupons.code, code),
          eq(coupons.scope, "b2c")
        )
      )
      .limit(1);

  const coupon = rows[0];

  if (!coupon) {
    throw new Error(
      `Cupom ${code} nao encontrado.`
    );
  }

  const couponType =
    coupon.couponType === "partner"
      ? "partner"
      : "normal";

  if (couponType !== "normal") {
    throw new Error(
      "O cupom informado nao e um cupom comercial."
    );
  }

  // Cupom de recuperação (VOLTA-…): pessoal, só para o e-mail que recebeu a oferta (src/lib/recovery-offer.ts).
  const ownerError = await recoveryCouponOwnerError(getAppSqlRunner(), code, customerEmail);

  if (ownerError) {
    throw new CouponAlreadyUsedError(ownerError);
  }

  if (!coupon.active) {
    throw new Error(
      `Cupom ${code} esta inativo.`
    );
  }

  const now = new Date();

  if (
    coupon.startsAt &&
    coupon.startsAt > now
  ) {
    throw new Error(
      `Cupom ${code} ainda nao esta vigente.`
    );
  }

  if (
    coupon.expiresAt &&
    coupon.expiresAt < now
  ) {
    throw new Error(
      `Cupom ${code} expirou.`
    );
  }

  if (
    coupon.maxUses !== null &&
    coupon.usedCount >= coupon.maxUses
  ) {
    throw new Error(
      `Cupom ${code} atingiu o limite de usos.`
    );
  }

  if (
    subtotalCents <
    coupon.minSubtotalCents
  ) {
    throw new Error(
      `Cupom ${code} exige subtotal minimo maior.`
    );
  }

  if (
    coupon.onePerCustomer &&
    customerEmail
  ) {
    const previousRedemption =
      await db
        .select({
          id:
            couponRedemptions.id,
        })
        .from(couponRedemptions)
        .where(
          and(
            eq(
              couponRedemptions.couponId,
              coupon.id
            ),
            eq(
              couponRedemptions.customerEmail,
              customerEmail
            )
          )
        )
        .limit(1);

    if (previousRedemption.length > 0) {
      throw new CouponAlreadyUsedError();
    }
  }

  let discountCents = 0;

  if (
    coupon.discountType === "percentage"
  ) {
    discountCents =
      Math.round(
        subtotalCents *
          (coupon.discountValue / 100)
      );
  } else {
    discountCents =
      coupon.discountValue;
  }

  discountCents =
    Math.max(
      0,
      Math.min(
        subtotalCents,
        discountCents
      )
    );

  return {
    id: coupon.id,
    code,
    couponType: "normal" as const,
    // Regra do cupom: o pedido recalcula sobre a base do cenário escolhido (decideCampaignCoupons).
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountCents,
  };
}

async function resolvePartnerCoupon(
  codeInput: string | null | undefined,
  subtotalCents: number
) {
  const code =
    clean(codeInput).toUpperCase();

  if (!code) {
    return null;
  }

  const validated =
    partnerCodeHasValidLength(code)
      ? await validatePartnerCoupon(
          code,
          subtotalCents
        )
      : null;

  if (!validated) {
    throw new PartnerCouponInvalidError(
      `Cupom UGC/parceira ${code} invalido ou indisponivel.`
    );
  }

  const discountCents =
    Math.max(
      0,
      Math.min(
        subtotalCents,
        Math.round(
          subtotalCents *
            (validated.discountPercent / 100)
        )
      )
    );

  return {
    partnerCouponId:
      validated.partnerCouponId,

    code: validated.code,
    couponType: "partner" as const,
    partnerId: validated.partnerId,

    discountPercent:
      validated.discountPercent,

    commissionPercent:
      validated.commissionPercent,

    campaign:
      validated.campaign,
    startsAt:
      validated.startsAt,
    expiresAt:
      validated.expiresAt,
    discountCents,
  };
}

/**
 * Cupom único (COM-011 a 014 e COM-026): sem cupom (com os combos) × só a criadora × só a loja, cada lado com o seu frete, o Pix
 * e os outros itens; vale o menor valor final (single-coupon.ts). Cupom inválido ou esgotado não derruba o pedido nem o outro
 * cupom. Criadora UGC: identificada quando o cupom dela não entra; o aviso à Academia sai por combo-won.ts.
 */
async function decideSingleCouponForOrder(input: {
  selectedOffers: SelectedOfferInput[];
  offerLines: (withCampaign: boolean) => OfferInputLine[];
  campaign: ReturnType<typeof activeCampaign>;
  subtotalCents: number;
  offerResult: OfferResult;
  campaignOfferResult: OfferResult | null;
  combo: boolean;
  comboFreeShipping: boolean;
  email: string;
  informedCouponCode: string | null;
  informedPartnerCouponCode: string | null;
  shipping: NonNullable<ScenarioInput["shipping"]>;
  paymentMethod: string;
}) {
  const { campaign, subtotalCents } = input;
  const plainOffers = withoutComboV42(input.selectedOffers);
  const plainResult = calculateSelectedOffers(input.offerLines(false), plainOffers);
  const plainCampaignResult = campaign ? calculateSelectedOffers(input.offerLines(true), campaignSelectedOffers(plainOffers, campaign)) : null;

  const side = (
    result: OfferResult,
    campaignResult: OfferResult | null,
    comboFreeShipping: boolean,
    commercial: ScenarioInput["commercial"],
    partnerDiscountPercent: number | null
  ) =>
    scenarioTotals({
      grossSubtotalCents: campaign && campaignResult ? campaignResult.grossSubtotalCents : subtotalCents,
      promotionDiscountCents: 0,
      comboFreeShipping,
      siteSubtotalCents: subtotalCents,
      siteOfferDiscountCents: result.offerDiscountCents,
      campaignSubtotalCents: campaign && campaignResult ? campaignResult.grossSubtotalCents : null,
      campaignOfferDiscountCents: campaign && campaignResult ? campaignResult.offerDiscountCents : null,
      commercial,
      partnerDiscountPercent,
      shipping: input.shipping,
      paymentMethod: input.paymentMethod,
    });

  const couponBaseCents =
    campaign && plainCampaignResult
      ? Math.max(0, plainCampaignResult.grossSubtotalCents - plainCampaignResult.offerDiscountCents)
      : Math.max(0, subtotalCents - plainResult.offerDiscountCents);

  const choice: SingleCouponChoice = await chooseSingleCouponForOrder({
    combo: input.combo,
    typedPartnerCode: input.informedPartnerCouponCode,
    resolveCommercial: () => resolveCoupon(input.informedCouponCode, couponBaseCents, input.email),
    // Código inexistente ou vencido não é falha de consulta: não vira aviso à Academia (coupon-lookup.ts).
    lookupPartner: () => lookupPartnerCoupon(() => resolvePartnerCoupon(input.informedPartnerCouponCode, creatorCouponBaseCents(couponBaseCents, null))),
    totals: (kind, commercial, partnerPercent) =>
      kind === "none"
        ? side(input.offerResult, input.campaignOfferResult, input.comboFreeShipping, null, null)
        : side(plainResult, plainCampaignResult, false, commercial, partnerPercent),
  });

  return { choice, plainResult, plainCampaignResult };
}

export async function POST(
  request: NextRequest
) {
  // Código de saldo já segurado na Academia para um pedido que ainda não terminou de ser gravado.
  let heldStoreCredit: { code: string; orderId: string } | null = null;

  try {
    const body =
      (await request.json()) as RequestBody;

    /*
     * Crédito +25% da Academia (plano de 10/12): o código CRED… pode vir no campo próprio ou digitado no campo de cupom.
     * Crédito NÃO junta com cupom (comercial nem de criadora): os cupons saem; a promoção do site continua.
     */
    const storeCreditCode =
      [body.storeCreditCode, body.couponCode, body.partnerCouponCode]
        .map(normalizeStoreCreditCode)
        .find((code) => isStoreCreditCode(code)) ?? null;

    if (storeCreditCode) {
      body.couponCode = null;
      body.partnerCouponCode = null;
    }

    // Cupom único (COM-2703, chave cupomUnicoOn): dois códigos juntos são recusados antes de consultar ou gravar qualquer coisa.
    const singleCouponOn = cupomUnicoOn();
    const twoCoupons = singleCouponOn ? refuseTwoCoupons(body.couponCode, body.partnerCouponCode) : null;

    if (twoCoupons) return NextResponse.json(twoCoupons, { status: 409 });

    const customer =
      body.customer;

    const address =
      body.address;

    const requestedItems =
      body.items ?? [];

    if (!customer) {
      return NextResponse.json(
        {
          error:
            "Dados do cliente nÃ£o informados.",
        },
        { status: 400 }
      );
    }

    const personType =
      customer.personType === "pj"
        ? "pj"
        : "pf";

    const name =
      clean(customer.name);

    const email =
      clean(customer.email)
        .toLowerCase();

    const phone =
      onlyDigits(customer.phone);

    const cpf =
      onlyDigits(customer.cpf);

    const cnpj =
      onlyDigits(customer.cnpj);

    if (!name) {
      return NextResponse.json(
        {
          error:
            "Informe o nome do cliente.",
        },
        { status: 400 }
      );
    }

    if (
      !email ||
      !email.includes("@")
    ) {
      return NextResponse.json(
        {
          error:
            "Informe um e-mail vÃ¡lido.",
        },
        { status: 400 }
      );
    }

    if (
      personType === "pf" &&
      !isValidCpf(cpf)
    ) {
      return NextResponse.json(
        {
          error:
            "Informe um CPF vÃ¡lido.",
        },
        { status: 400 }
      );
    }

    if (
      personType === "pj" &&
      !isValidCnpj(cnpj)
    ) {
      return NextResponse.json(
        {
          error:
            "Informe um CNPJ vÃ¡lido.",
        },
        { status: 400 }
      );
    }

    if (!address) {
      return NextResponse.json(
        {
          error:
            "EndereÃ§o nÃ£o informado.",
        },
        { status: 400 }
      );
    }

    const cep =
      onlyDigits(address.cep);

    const street =
      clean(address.street);

    const number =
      clean(address.number);

    const district =
      clean(address.district);

    const city =
      clean(address.city);

    const state =
      clean(address.state)
        .toUpperCase();

    if (
      cep.length !== 8 ||
      !street ||
      !number ||
      !district ||
      !city ||
      state.length !== 2
    ) {
      return NextResponse.json(
        {
          error:
            "Preencha corretamente o endereÃ§o de entrega.",
        },
        { status: 400 }
      );
    }

    // Complemento curto e limpo (limite do Omie) e observações do pedido: mensagem clara, sem quebrar o envio ao Omie depois.
    const complementCheck = validateComplement(address.complement);

    if (!complementCheck.ok) {
      return NextResponse.json({ error: complementCheck.error, field: "complement" }, { status: 400 });
    }

    const noteCheck = validateOrderNote(body.orderNote);

    if (!noteCheck.ok) {
      return NextResponse.json({ error: noteCheck.error, field: "orderNote" }, { status: 400 });
    }

    if (
      !Array.isArray(requestedItems) ||
      requestedItems.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "O pedido nÃ£o possui produtos.",
        },
        { status: 400 }
      );
    }

    const normalizedItems =
      requestedItems.map(
        (item) => ({
          productSlug:
            clean(item.productSlug),

          qty:
            Number.isInteger(
              item.qty
            ) &&
            Number(item.qty) > 0
              ? Number(item.qty)
              : 0,
        })
      );

    if (
      normalizedItems.some(
        (item) =>
          !item.productSlug ||
          item.qty <= 0
      )
    ) {
      return NextResponse.json(
        {
          error:
            "HÃ¡ produtos invÃ¡lidos no pedido.",
        },
        { status: 400 }
      );
    }

    const slugs =
      [
        ...new Set(
          normalizedItems.map(
            (item) =>
              item.productSlug
          )
        ),
      ];

    const dbProducts =
      await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          priceCents: products.priceCents,
          weightGrams: products.weightGrams,
          lengthCm: products.lengthCm,
          widthCm: products.widthCm,
          heightCm: products.heightCm,
          category: products.category,
          active: products.active,
        })
        .from(products)
        .where(
          inArray(
            products.slug,
            slugs
          )
        );

    if (
      dbProducts.length !==
      slugs.length
    ) {
      return NextResponse.json(
        {
          error:
            "Um ou mais produtos nÃ£o foram encontrados.",
        },
        { status: 400 }
      );
    }

    const productMap =
      new Map(
        dbProducts.map(
          (product) => [
            product.slug,
            product,
          ]
        )
      );

    const finalItems =
      normalizedItems.map(
        (item) => {
          const product =
            productMap.get(
              item.productSlug
            );

          if (
            !product ||
            !product.active
          ) {
            throw new Error(
              `Produto indisponÃ­vel: ${item.productSlug}`
            );
          }

          return {
            product,
            qty:
              item.qty,
          };
        }
      );

    /*
     * ======================================================
     * ORDEM COMERCIAL BIO
     *
     * 1. preÃ§os-base Neon
     * 2. ofertas/combos
     * 3. promoÃ§Ãµes
     * 4. cupom
     * 5. crÃ©dito UGC
     * 6. frete
     * 7. pagamento
     * ======================================================
     */

    const selectedOffers =
      Array.isArray(body.offers)
        ? body.offers
        : [];

    // Esquenta/Black (src/lib/campaign/esquenta-black.ts): a hora do servidor decide.
    const campaign = activeCampaign(Date.now());

    const offerLines = (withCampaign: boolean) =>
      finalItems.map(({ product, qty }) => ({
        productSlug: product.slug,
        name: product.name,
        category: product.category,
        qty,
        unitPriceCents: withCampaign ? campaignUnitPriceCents(product.priceCents, campaign, product.slug) : product.priceCents,
      }));

    let offerResult =
      calculateSelectedOffers(
        offerLines(false),

        selectedOffers
      );

    // Combo × campanha: vale o maior (offerBeatsCampaign); o combo que não vence fica de fora do preço da campanha.
    let campaignOfferResult = campaign ? calculateSelectedOffers(offerLines(true), campaignSelectedOffers(selectedOffers, campaign)) : null;
    // Combos V4.2 (25/12): frete econômico grátis próprio e cupom que NÃO soma (prévia, até decisão do Luis).
    const comboV42Result = campaign ? campaignOfferResult : offerResult;
    let comboFreeShipping = Boolean(comboV42Result?.comboFreeShipping);
    // Cupom único (COM-011 e COM-2703): com combo e o cupom da cliente, o servidor compara os dois quando houver frete (abaixo).
    // Cupom sem combo segue o caminho de sempre.
    const informedCouponCode = body.couponCode ?? null;
    const informedPartnerCouponCode = body.partnerCouponCode ?? null;
    const hasComboV42 = Boolean(comboV42Result?.comboNoCoupon);
    const informedCoupons = [informedCouponCode, informedPartnerCouponCode].filter((code) => clean(code)).length;
    const compareSingleCoupon = singleCouponOn && hasComboV42 && informedCoupons > 0;
    let singleCouponChoice: SingleCouponChoice | null = null;
    let comboVsCoupon: Record<string, unknown> | null = null;

    if (comboV42Result?.comboNoCoupon) {
      body.couponCode = null;
      body.partnerCouponCode = null;
    }

    /*
     * SUBTOTAL Ã‰ SEMPRE BRUTO.
     */
    const subtotalCents =
      offerResult
        .grossSubtotalCents;

    let offerDiscountCents =
      offerResult
        .offerDiscountCents;

    /*
     * Camadas preparadas.
     * Ainda sem regra ativa nesta etapa.
     */
    let promotionDiscountCents = 0;
    let creditCents = 0;

    /*
     * ======================================================
     * FRETE AUTORITATIVO BIO
     *
     * O navegador NAO informa preco.
     * O servidor consulta novamente o Melhor Envio.
     * ======================================================
     */

    const shippingItems =
      finalItems.map(
        ({ product, qty }) => {

          if (
            !product.weightGrams ||
            !product.lengthCm ||
            !product.widthCm ||
            !product.heightCm
          ) {
            throw new Error(
              `Peso ou dimensoes nao cadastrados para ${product.slug}.`
            );
          }

          return {
            productSlug:
              product.slug,

            qty,

            weightGrams:
              product.weightGrams,

            lengthCm:
              product.lengthCm,

            widthCm:
              product.widthCm,

            heightCm:
              product.heightCm,
          };
        }
      );

    const shippingOptions =
      await melhorEnvioProvider.calculate(
        cep,
        shippingItems
      );

    if (
      !Array.isArray(shippingOptions) ||
      shippingOptions.length === 0
    ) {
      throw new Error(
        "Nenhuma modalidade de frete disponivel para este CEP."
      );
    }

    const requestedShippingId =
      clean(
        body.shippingServiceId === null ||
        body.shippingServiceId === undefined
          ? ""
          : String(body.shippingServiceId)
      );

    const requestedShippingName =
      clean(
        body.shippingServiceName
      ).toLowerCase();

    if (
      !requestedShippingId &&
      !requestedShippingName
    ) {
      throw new Error(
        "Selecione uma modalidade de entrega."
      );
    }

    /*
     * O provider pode representar a modalidade por id
     * ou pelo nome. Comparamos ambos sem confiar em preco.
     */
    const selectedShipping =
      shippingOptions.find(
        (option) => {

          const optionRecord =
            option as unknown as Record<
              string,
              unknown
            >;

          const optionId =
            clean(
              optionRecord.id === null ||
              optionRecord.id === undefined
                ? ""
                : String(optionRecord.id)
            );

          const optionName =
            clean(
              optionRecord.name === null ||
              optionRecord.name === undefined
                ? ""
                : String(optionRecord.name)
            ).toLowerCase();

          const optionServiceName =
            clean(
              optionRecord.serviceName === null ||
              optionRecord.serviceName === undefined
                ? ""
                : String(optionRecord.serviceName)
            ).toLowerCase();

          return (
            (
              requestedShippingId &&
              optionId === requestedShippingId
            ) ||
            (
              requestedShippingName &&
              (
                optionName === requestedShippingName ||
                optionServiceName === requestedShippingName
              )
            )
          );
        }
      );

    if (!selectedShipping) {
      throw new Error(
        "A modalidade de frete selecionada nao esta mais disponivel."
      );
    }

    function readShippingPriceCents(
      option: unknown
    ) {
      const record =
        option as Record<
          string,
          unknown
        >;

      /*
       * O provider Bio pode devolver preco ja em centavos
       * ou valor decimal. Primeiro priorizamos priceCents.
       */
      const centsCandidate =
        Number(
          record.priceCents
        );

      if (
        Number.isInteger(centsCandidate) &&
        centsCandidate >= 0
      ) {
        return centsCandidate;
      }

      const raw =
        record.price ??
        record.customPrice ??
        record.value;

      const numeric =
        typeof raw === "string"
          ? Number(
              raw
                .replace(",", ".")
            )
          : Number(raw);

      if (
        !Number.isFinite(numeric) ||
        numeric < 0
      ) {
        throw new Error(
          "O Melhor Envio retornou uma modalidade sem preco valido."
        );
      }

      return Math.round(
        numeric * 100
      );
    }

    const pricedShippingOptions =
      shippingOptions.map(
        (option) => ({
          option,
          fullPriceCents:
            readShippingPriceCents(
              option
            ),
        })
      );

    const cheapestShippingCents =
      Math.min(
        ...pricedShippingOptions.map(
          (item) =>
            item.fullPriceCents
        )
      );

    const shippingCostCents =
      readShippingPriceCents(
        selectedShipping
      );

    /*
     * Regra comercial Bio (decisão do Luis; ver src/lib/checkout/shipping-b2c.ts, a mesma conta do checkout):
     *
     * a partir de R$ 70 em produtos:
     * - modalidade mais barata = gratis;
     * - demais modalidades recebem beneficio
     *   de 50% do valor cheio da mais barata.
     *
     * abaixo de R$ 70: o cliente paga 65% da cotacao (subsidio de 35%) e a
     * modalidade mais barata NUNCA passa do teto do estado (R$ 9,90 ou R$ 15,90),
     * o mesmo valor publicado no Google Merchant.
     *
     * O limite usa o valor da mercadoria antes
     * dos cupons e do Pix, mas AGORA ao preço PRATICADO
     * (com o desconto do Esquenta/Black; Luis, 22/11).
     */
    if (compareSingleCoupon) {
      const result = await decideSingleCouponForOrder({
        selectedOffers, offerLines, campaign, subtotalCents, offerResult, campaignOfferResult, email,
        combo: hasComboV42, comboFreeShipping,
        informedCouponCode, informedPartnerCouponCode,
        shipping: { optionCostCents: shippingCostCents, cheapestCostCents: cheapestShippingCents, uf: ufFromCep(cep) ?? state },
        paymentMethod: String((body as { paymentMethod?: unknown }).paymentMethod ?? ""),
      });

      singleCouponChoice = result.choice;
      comboVsCoupon = result.choice.record;

      const winner = result.choice.decision.winner;

      // O cupom só segue se vencer o combo; se perdeu, não é gasto.
      body.couponCode = winner === "commercial" ? informedCouponCode : null;
      body.partnerCouponCode = winner === "partner" ? informedPartnerCouponCode : null;

      if (winner !== "none") {
        // O cupom vence: a sacola segue SEM os combos V4.2 (frete pela regra geral).
        offerResult = result.plainResult;
        campaignOfferResult = result.plainCampaignResult;
        comboFreeShipping = false;
        offerDiscountCents = result.plainResult.offerDiscountCents;
      }
    }

    const b2cShipping = computeB2CShipping({
      subtotalCents: freeShippingBaseCents(campaign && campaignOfferResult ? campaignOfferResult.grossSubtotalCents : subtotalCents, 0, comboFreeShipping),
      optionCostCents: shippingCostCents,
      cheapestCostCents: cheapestShippingCents,
      uf: ufFromCep(cep) ?? state,
    });

    const freeShippingDiscountCents = b2cShipping.free ? b2cShipping.benefitCents : 0;
    const shippingSubsidyCents = b2cShipping.free ? 0 : b2cShipping.benefitCents;
    const shippingCents = b2cShipping.customerCents;

    /*
     * Cupons x Esquenta/Black (decideCampaignCoupons, regra do Luis 05/11; o checkout faz a mesma conta):
     *  - cupom comercial / de campanha (GPT10, FLORESCE20...) SOMA com a campanha, sobre o preço já com desconto;
     *  - cupom da criadora (Academia) também SOMA (item 23, Luis 08/12, como Secreta e My Pet): em cascata, sobre o preço já
     *    promocional e depois do comercial. Comissão = (produtos − todos os descontos) × percentual, antes do Pix e sem frete.
     *  - 1 cupom comercial por compra (+ no máximo 1 da criadora, como nas outras marcas).
     */
    const siteCouponBaseCents =
      Math.max(
        0,
        subtotalCents -
          offerResult.offerDiscountCents
      );

    const campaignCouponBaseCents =
      campaign && campaignOfferResult
        ? Math.max(0, campaignOfferResult.grossSubtotalCents - campaignOfferResult.offerDiscountCents)
        : siteCouponBaseCents;

    /*
     * Cupom comercial primeiro: validade e mínimo sobre o valor que o cliente vê (com a campanha, quando houver).
     */
    const commercialCoupon =
      await resolveCoupon(
        body.couponCode,
        campaignCouponBaseCents,
        email
      );

    /*
     * Cupom UGC depois do comercial: validado sobre o preço já promocional menos o comercial (cascata; creatorCouponBaseCents).
     */
    const partnerCoupon =
      await resolvePartnerCoupon(
        body.partnerCouponCode,
        creatorCouponBaseCents(campaignCouponBaseCents, commercialCoupon)
      );

    const couponDecision = decideCampaignCoupons({
      siteSubtotalCents: subtotalCents,
      siteOfferDiscountCents: offerResult.offerDiscountCents,
      campaignSubtotalCents: campaign && campaignOfferResult ? campaignOfferResult.grossSubtotalCents : null,
      campaignOfferDiscountCents: campaign && campaignOfferResult ? campaignOfferResult.offerDiscountCents : null,
      commercial: commercialCoupon,
      partnerDiscountPercent: partnerCoupon ? partnerCoupon.discountPercent : null,
    });

    const campaignApplied = couponDecision.campaignApplied;

    promotionDiscountCents = couponDecision.promotionDiscountCents;
    offerDiscountCents = couponDecision.offerDiscountCents;

    const couponDiscountCents =
      commercialCoupon ? couponDecision.commercialCouponCents : 0;

    const partnerCouponBaseCents =
      couponDecision.partnerBaseCents;

    const partnerCouponDiscountCents =
      partnerCoupon ? couponDecision.partnerCouponCents : 0;

    // Campo legado (antes a campanha podia vencer a criadora): desde 23/11 o cupom soma e este valor é sempre false.
    const partnerDiscountOverridden =
      Boolean(partnerCoupon) && couponDecision.partnerDiscountOverridden;

    const partnerCommissionPercent =
      partnerCoupon
        ? partnerCoupon.commissionPercent
        : null;

    /*
     * Base da comissao:
     * mercadoria liquida dos descontos.
     * Frete nao participa.
     */
    const partnerCommissionBaseCents =
      Math.max(
        0,
        partnerCouponBaseCents -
          partnerCouponDiscountCents
      );

    const partnerCommissionCents =
      partnerCoupon &&
      partnerCommissionPercent !== null
        ? Math.round(
            partnerCommissionBaseCents *
              (partnerCommissionPercent / 100)
          )
        : 0;

    // Forma de pagamento escolhida no checkout: Pix tem desconto (4%) sobre os PRODUTOS, depois dos cupons; o frete não entra.
    // Cartão não tem desconto no B2C. O percentual nunca é mostrado ao comprador; o pedido guarda o valor.
    const requestedPaymentMethod = String((body as { paymentMethod?: unknown }).paymentMethod ?? "").trim().toLowerCase();

    const merchandiseAfterDiscountsCents = Math.max(
      0,
      subtotalCents - offerDiscountCents - promotionDiscountCents - couponDiscountCents - partnerCouponDiscountCents
    );

    let paymentMethodDiscountCents = requestedPaymentMethod === "pix" ? pixDiscountCents(merchandiseAfterDiscountsCents) : 0;

    let totalCents = Math.max(0, merchandiseAfterDiscountsCents - paymentMethodDiscountCents + shippingCents);

    /*
     * Crédito +25% da Academia: paga produtos e frete (splitStoreCredit). Cobre tudo → total 0, pedido pago sem gateway
     * logo abaixo. Senão a cliente paga o resto por Pix (com o desconto normal) ou cartão. O crédito entra no desconto (NF).
     */
    let storeCreditCoversAll = false;

    if (storeCreditCode) {
      let consulted: Awaited<ReturnType<typeof storeCreditRequest>>;

      try {
        consulted = await storeCreditRequest("consultar", storeCreditCode);
      } catch (error) {
        console.error("[store-credit] consulta falhou", error instanceof Error ? error.message : error);

        return NextResponse.json({ error: "Não foi possível conferir o código de saldo agora. Tente de novo em instantes.", field: "coupon" }, { status: 400 });
      }

      if (!consulted.valid || !consulted.valueCents || consulted.valueCents <= 0) {
        return NextResponse.json({ error: storeCreditRefusalMessage(consulted.reason), field: "coupon" }, { status: 400 });
      }

      const split = splitStoreCredit({
        merchandiseCents: merchandiseAfterDiscountsCents,
        shippingCents,
        creditValueCents: consulted.valueCents,
        paymentMethod: requestedPaymentMethod,
      });

      creditCents = split.creditCents;
      paymentMethodDiscountCents = split.paymentMethodDiscountCents;
      totalCents = split.totalCents;
      storeCreditCoversAll = split.coversAll;
    }

    // Cupom único: valor diferente do que a cliente viu não vira pedido (nada foi gravado ainda; o código de saldo não foi segurado).
    if (singleCouponOn && (informedCoupons > 0 || hasComboV42 || storeCreditCode)) {
      const refused = refuseDifferentTotal({ totalCents, expectedTotalCents: body.expectedTotalCents, choice: singleCouponChoice });

      if (refused) return NextResponse.json(refused, { status: 409 });
    }

    // Pedido pago só com o crédito e sem desconto Pix: não há forma de pagamento (a coluna só aceita pix/card/boleto).
    const orderPaymentMethod =
      storeCreditCoversAll && paymentMethodDiscountCents === 0
        ? null
        : requestedPaymentMethod === "pix" || requestedPaymentMethod === "card" ? requestedPaymentMethod : null;

    const discountCents =
      offerDiscountCents +
      promotionDiscountCents +
      couponDiscountCents +
      partnerCouponDiscountCents +
      creditCents +
      paymentMethodDiscountCents;
const commercialAdjustmentsJson =
      JSON.stringify({
        storeKey: "bio",

        // API de Conversões da Meta: só com o aceite de marketing do banner (sem aceite, null e nada é enviado).
        metaCapi: captureMetaCapi(request.headers, (body as { marketingConsent?: unknown }).marketingConsent),

        offers:
          (campaignApplied && campaignOfferResult ? campaignOfferResult : offerResult).breakdown,

        // Cupom × combo (COM-011/014): lado vencedor, os dois totais e a criadora identificada quando o combo vence.
        comboVsCoupon,

        promotionDiscountCents,

        campaign: campaignApplied && campaign ? { key: campaign.key, percent: campaign.percent } : null,

        couponCode:
          commercialCoupon?.code ?? null,
        couponDiscountCents,

        partnerCouponCode:
          partnerCoupon?.code ?? null,
        partnerCouponDiscountCents,
        partnerDiscountOverridden,

        partnerId:
          partnerCoupon?.partnerId ?? null,

        partnerCommissionPercent,
        partnerCommissionBaseCents,
        partnerCommissionCents,

        creditCents,

        // Crédito +25% da Academia: código (baixa/soltura pela fila) e se pagou o pedido inteiro.
        storeCreditCode,
        storeCreditCoversAll,

        // Desconto Pix (linha própria para a conciliação e para o Omie); já está dentro do total do pedido.
        paymentMethod: orderPaymentMethod,
        paymentMethodDiscountCents,

        shippingSubsidyCents,
        freeShippingDiscountCents,
      });

    const customerRows =
      await db
        .insert(customers)
        .values({
          personType,
          name,
          email,
          phone:
            phone || null,

          cpf:
            personType === "pf"
              ? cpf
              : null,

          cnpj:
            personType === "pj"
              ? cnpj
              : null,

          stateRegistration:
            personType === "pj"
              ? clean(
                  customer.stateRegistration
                ) || null
              : null,
        })
        .returning({
          id:
            customers.id,
        });

    const customerId =
      customerRows[0]?.id;

    if (!customerId) {
      throw new Error(
        "Cliente nÃ£o pÃ´de ser criado."
      );
    }

    const addressRows =
      await db
        .insert(addresses)
        .values({
          customerId,

          cep,
          street,
          number,

          complement:
            complementCheck.value,

          district,
          city,
          state,
        })
        .returning({
          id:
            addresses.id,
        });

    const shippingAddressId =
      addressRows[0]?.id;

    if (!shippingAddressId) {
      throw new Error(
        "EndereÃ§o nÃ£o pÃ´de ser criado."
      );
    }

        // BIO_CHECKOUT_PAYMENT_METHOD_V1
    // Cartao ainda e uma tentativa de checkout neste momento.
    // Pix preserva o lifecycle existente.
    const checkoutPaymentMethod =
      String(
        (body as { paymentMethod?: unknown }).paymentMethod ?? ""
      )
        .trim()
        .toLowerCase();

    const isCardCheckout =
      checkoutPaymentMethod === "card" && !storeCreditCoversAll;

    // Crédito: o id do pedido nasce aqui para segurar o código ANTES de gravar (dois pedidos com o mesmo código: só um passa).
    const newOrderId = randomUUID();

    if (storeCreditCode) {
      let held: Awaited<ReturnType<typeof storeCreditRequest>>;

      try {
        held = await storeCreditRequest("segurar", storeCreditCode, newOrderId);
      } catch (error) {
        console.error("[store-credit] segurar falhou", error instanceof Error ? error.message : error);

        return NextResponse.json({ error: "Não foi possível usar o código de saldo agora. Tente de novo em instantes.", field: "coupon" }, { status: 400 });
      }

      if (!held.valid) {
        return NextResponse.json({ error: storeCreditRefusalMessage(held.reason), field: "coupon" }, { status: 400 });
      }

      // Se gravar o pedido falhar daqui até os itens, o catch do fim solta o código.
      heldStoreCredit = { code: storeCreditCode, orderId: newOrderId };
    }

const orderRows =
      await db
        .insert(orders)
        .values({
          id: newOrderId,
          customerId,
          shippingAddressId,

          status:
            isCardCheckout ? "checkout_pending" : "pending",

          fulfillmentStatus:
            "awaiting_payment",

          subtotalCents,

          discountCents,

          offerDiscountCents,
          promotionDiscountCents,

          couponDiscountCents,

          couponCode:
            commercialCoupon?.code ?? null,

          partnerCouponDiscountCents,

          partnerCouponCode:
            partnerCoupon?.code ?? null,

          partnerId:
            partnerCoupon?.partnerId ?? null,

          partnerCouponId:
            partnerCoupon?.partnerCouponId ?? null,

          partnerCampaignId:
            partnerCoupon?.campaign.id ?? null,

          partnerCampaignName:
            partnerCoupon?.campaign.name ?? null,

          partnerDiscountPercent:
            partnerCoupon
              ? String(partnerDiscountOverridden ? 0 : partnerCoupon.discountPercent)
              : null,

          partnerCommissionPercent:
            partnerCommissionPercent !== null
              ? String(partnerCommissionPercent)
              : null,

          partnerCommissionCents,

          partnerCommissionStatus:
            partnerCoupon
              ? "pending_payment"
              : null,

          creditCents,

          paymentMethod: orderPaymentMethod,
          paymentMethodDiscountCents,

          commercialAdjustmentsJson,

          shippingSubsidyCents,
          freeShippingDiscountCents,

          shippingCents,
          shippingCostCents,

          totalCents,
        })
        .returning({
          id:
            orders.id,

          status:
            orders.status,

          totalCents:
            orders.totalCents,
        });

    const order =
      orderRows[0];

    if (!order) {
      throw new Error(
        "Pedido nÃ£o pÃ´de ser criado."
      );
    }

    // Atribuição do anúncio (ChatGPT Ads): oppref do cookie bio_oppref (só existe com aceite de marketing). Tolera o SQL 44b ausente.
    await attachOppref(getAppSqlRunner(), order.id, readOppRefCookie(request.cookies.get(OPPREF_COOKIE)?.value, false));

    // Observações do cliente (SQL 46b): tolera a coluna ausente.
    await attachOrderNote(getAppSqlRunner(), order.id, noteCheck.value);

    // Origem da venda (utm_* e domínio do referrer do cookie bio_origem). Não depende do aceite de marketing; tolera o SQL 45b ausente.
    await attachAttribution(getAppSqlRunner(), order.id, attributionFromRequest(request.cookies.get(ATTRIBUTION_COOKIE)?.value));

    await db
      .insert(orderItems)
      .values(
        finalItems.map(
          ({
            product,
            qty,
          }) => ({
            orderId:
              order.id,

            productId:
              product.id,

            qty,

            unitPriceCents:
              product.priceCents,
          })
        )
      );

    // Pedido e itens gravados: daqui em diante o código fica com o pedido (pago → baixa; cancelado/abandonado → solta).
    heldStoreCredit = null;

    /*
     * Partner 3B:
     * persiste o fato order_created na outbox.
     * O payload e criado uma unica vez e sera reutilizado nos retries.
     */
        // BIO_CARD_DEFER_COMMERCIAL_EFFECTS_V1
    // Checkout de cartao ainda nao e pedido comercial confirmado.
    // O evento order_created da parceira sera diferido ate o
    // pagamento efetivamente transformar o checkout em pedido.
    // Item 20 (18/11): no cartão o evento também é gravado, mas ESTACIONADO (próxima tentativa em 2999, o despachante ignora);
    // confirmPartnerPaid o libera antes do "paid". Antes ele nunca era mandado e a criadora ficava sem a venda no cartão.
    if (partnerCoupon) {
      const partnerEventId =
        `bio-florais:${order.id}:order_created`;

      // ACA-3063 (só com ACADEMIA_CONTRA_ABUSO=1): a dona do cupom comprando com ele = compra própria (desconto fica, prêmio não).
      // Decidido AQUI, no pedido criado; o "paid" só copia este valor (confirm-paid.ts). Erro de leitura: sem o campo (como hoje).
      const selfPurchase = contraAbusoOn()
        ? await isSelfPurchase(getAppSqlRunner(), partnerCoupon.partnerId, { cpf, email, phone }).catch((error) => {
            console.error("[contra-abuso] compra própria não conferida", order.id, error instanceof Error ? error.message : error);
            return null;
          })
        : null;

      const partnerOrderCreatedPayload = {
        schemaVersion: 1 as const,
        eventId: partnerEventId,
        eventType: "order_created" as const,
        brand: "bio-florais" as const,
        externalOrderId: order.id,
        ...(selfPurchase === null ? {} : { selfPurchase }),

        partner: {
          partnerCouponId:
            partnerCoupon.partnerCouponId,

          partnerId:
            partnerCoupon.partnerId,

          couponCode:
            partnerCoupon.code,

          campaign: {
            id:
              partnerCoupon.campaign.id,

            name:
              partnerCoupon.campaign.name,
          },

          // Legado (sempre false desde 23/11): o percentual da criadora vai inteiro; o desconto soma com a promoção.
          discountPercent:
            partnerDiscountOverridden ? 0 : partnerCoupon.discountPercent,

          commissionPercent:
            partnerCoupon.commissionPercent,
        },

        commercial: {
          currency: "BRL" as const,

          subtotalCents,

          /*
           * Offers e promocoes sao descontos promocionais
           * de mercadoria para o contrato Partner.
           */
          promotionDiscountCents:
            offerDiscountCents +
            promotionDiscountCents,

          commercialCouponDiscountCents:
            couponDiscountCents,

          partnerDiscountCents:
            partnerCouponDiscountCents,

          shippingCents,

          /*
           * creditCents nao e mascarado como desconto Partner.
           * O contrato de credito/tender sera tratado separadamente.
           */
          totalCents:
            subtotalCents -
            offerDiscountCents -
            promotionDiscountCents -
            couponDiscountCents -
            partnerCouponDiscountCents +
            shippingCents,
        },

        orderCreatedAt:
          new Date().toISOString(),
      };

      await db
        .insert(partnerEventOutbox)
        .values({
          eventId:
            partnerEventId,

          eventType:
            "order_created",

          brand:
            "bio-florais",

          externalOrderId:
            order.id,

          partnerCouponId:
            partnerCoupon.partnerCouponId,

          payload:
            partnerOrderCreatedPayload,

          status:
            "pending",

          nextAttemptAt:
            isCardCheckout ? PARTNER_EVENT_PARKED_UNTIL : null,
        });
    } else {
      // COM-2607 (26/12): combo venceu o cupom digitado -> premiação da criadora pela Academia (chave própria, DESLIGADA).
      const comboWonPayload = comboWonOrderCreatedPayload({
        orderId: order.id,
        creator: (comboVsCoupon?.["creatorIdentified"] as Record<string, unknown> | null | undefined) ?? null,
        partnerApplied: false,
        commercial: {
          subtotalCents,
          promotionDiscountCents: offerDiscountCents + promotionDiscountCents,
          commercialCouponDiscountCents: couponDiscountCents,
          shippingCents,
        },
        orderCreatedAt: new Date().toISOString(),
      });

      if (comboWonPayload) {
        await db
          .insert(partnerEventOutbox)
          .values({
            eventId: comboWonPayload.eventId,
            eventType: "order_created",
            brand: "bio-florais",
            externalOrderId: order.id,
            partnerCouponId: comboWonPayload.creatorWhenComboWins.partnerCouponId,
            payload: comboWonPayload,
            status: "pending",
            nextAttemptAt: isCardCheckout ? PARTNER_EVENT_PARKED_UNTIL : null,
          })
          .onConflictDoNothing({ target: partnerEventOutbox.eventId });
      }
    }
    /*
     * Persistencia do uso dos cupons.
     */
        // BIO_CARD_DEFER_COUPON_REDEMPTION_V1
    // Cartao em checkout_pending nao consome cupom.
    // Pix preserva a persistencia existente.
    if (commercialCoupon && !isCardCheckout) {

      await db
        .insert(couponRedemptions)
        .values({
          couponId:
            commercialCoupon.id,

          customerEmail:
            email,

          orderId:
            order.id,

          discountCents:
            couponDiscountCents,
        });

      await db
        .update(coupons)
        .set({
          usedCount:
            sql`${coupons.usedCount} + 1`,
        })
        .where(
          eq(
            coupons.id,
            commercialCoupon.id
          )
        );
    }

    /*
     * Crédito +25% cobriu o pedido inteiro (total 0): pago na hora, sem gateway. Registro em payments (como a baixa
     * manual) e a mesma finalização dos outros pagamentos: status pago, e-mail, conversões e a baixa do crédito.
     */
    let responseStatus = order.status;

    if (storeCreditCode && storeCreditCoversAll && order.totalCents === 0) {
      const paidAt = new Date().toISOString();

      await getAppSqlRunner()(
        `INSERT INTO payments (order_id, provider, external_id, method, status, raw_payload, created_at)
         SELECT $1::uuid, 'credito_academia', $2, 'credito', 'paid', $3::jsonb, $4::timestamptz
          WHERE NOT EXISTS (SELECT 1 FROM payments WHERE order_id = $1::uuid AND provider = 'credito_academia' AND status = 'paid')`,
        [order.id, storeCreditCode, JSON.stringify({ storeCredit: true, code: storeCreditCode, creditCents }), paidAt]
      );

      try {
        await finalizeMercadoPagoPaid({ orderId: order.id, providerPaymentId: `credito:${storeCreditCode}`, paidAt });

        responseStatus = "paid";
      } catch (error) {
        // Raro (banco): o pedido fica gravado com o pagamento registrado; a baixa manual no admin conclui.
        console.error("[store-credit] pedido pago com crédito não finalizado", order.id, error instanceof Error ? error.message : error);
      }
    } else {
      // E-mail "recebemos seu pedido" (depois da resposta; nunca atrapalha o pedido).
      scheduleOrderEmail(order.id);
    }

    return NextResponse.json({
      success: true,

      order: {
        id:
          order.id,

        status:
          responseStatus,

        storeCreditCode,
        storeCreditCoversAll,

        subtotalCents,

        offerDiscountCents,
        promotionDiscountCents,

        campaign: campaignApplied && campaign ? { key: campaign.key, percent: campaign.percent } : null,

        couponCode:
          commercialCoupon?.code ?? null,
        couponDiscountCents,

        partnerCouponCode:
          partnerCoupon?.code ?? null,
        partnerCouponDiscountCents,

        partnerId:
          partnerCoupon?.partnerId ?? null,

        partnerCommissionPercent,
        partnerCommissionBaseCents,
        partnerCommissionCents,

        creditCents,

        paymentMethodDiscountCents,

        discountCents,

        offerBreakdown:
          (campaignApplied && campaignOfferResult ? campaignOfferResult : offerResult).breakdown,

        shippingSubsidyCents,
        freeShippingDiscountCents,

        shippingCents,
        shippingCostCents,

        totalCents:
          order.totalCents,
      },
    });
  } catch (error) {
    console.error(
      "Erro ao criar pedido Bio Florais:",
      error
    );

    // O pedido com código de saldo não chegou a ser gravado: o código volta a valer (direto; se falhar, pela fila).
    if (heldStoreCredit) {
      const { code, orderId } = heldStoreCredit;

      await storeCreditRequest("soltar", code, orderId).catch(() => enqueueStoreCreditEvent(orderId, "soltar", code, null));
    }

    if (error instanceof CouponAlreadyUsedError) {
      return NextResponse.json({ error: error.message, field: "coupon" }, { status: 400 });
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "NÃ£o foi possÃ­vel criar o pedido.",
      },
      { status: 500 }
    );
  }
}




