/**
 * BIO FLORAIS B2B — criação do pedido a partir do link de oferta.
 *
 * Separado de /api/orders/create (B2C, intocado nas regras). O servidor
 * recalcula tudo com computeB2BQuote (a mesma função da cotação do
 * checkout): preço B2B, mínimo, cupom b2b, promoção, frete real + regra
 * regional, e o total da forma de pagamento escolhida, que fica gravado
 * em orders.total_cents junto com orders.payment_method (trava).
 */

import { scheduleOrderEmail } from "@/lib/order-emails-server";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { addresses, couponRedemptions, coupons, customers, orderItems, orders } from "@/lib/db/schema";
import { OPPREF_COOKIE, readOppRefCookie } from "@/lib/ads-tag";
import { attachOppref } from "@/lib/ads-tag-server";
import { ATTRIBUTION_COOKIE, attachAttribution, attributionFromRequest } from "@/lib/attribution-server";
import { DEMO_PURCHASE_DISABLED_MESSAGE } from "@/lib/b2b/demo";
import { ensureOmieVendorDefault } from "@/lib/b2b/omie-vendor";
import { STOREFRONT_ORIGIN, attributeStorefrontOrder, findDocumentOwner } from "@/lib/b2b/storefront";
import { ensurePromoClientOffer, findPromoLinkById } from "@/lib/b2b/promo-links";
import { loadPublicB2BOfferContext } from "@/lib/b2b/public-offer-context";
import { computeB2BQuote } from "@/lib/b2b/quote";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { validateComplement, validateOrderNote } from "@/lib/order-note";
import {
  QUOTE_CONVERTED,
  QUOTE_REPLACED,
  SQL_48B_MESSAGE,
  closeQuote,
  quoteColumnReady,
  quoteExpiry,
  quoteValidityDays,
  setQuoteExpiry,
} from "@/lib/b2b/quote-order";
import { attachOrderNote } from "@/lib/order-note-server";
import { buildQuoteItemSnapshots } from "@/lib/b2b/order-snapshots";
import { B2B_SESSION_COOKIE } from "@/lib/b2b/responsible-session";
import { captureMetaCapi } from "@/lib/meta-capi";
import { LAUNCH_ORIGIN, LAUNCH_OTHER_REP_MESSAGE, verifyLaunchAccess } from "@/lib/b2b/vendor-launch";
import { b2bProductLabel } from "@/lib/b2b/product-label";
import {
  isB2BInstallmentCountValid,
  isB2BPaymentMethod,
  resolveB2BPaymentMethodDiscountCents,
} from "@/lib/b2b/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CreateB2BOrderBody = {
  b2bToken?: string;
  customer?: {
    personType?: string;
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
  items?: unknown;
  couponCode?: string | null;
  paymentMethod?: string;
  installments?: number;
  shipping?: { serviceName?: string };
  /** "Lançar pedido": o vendedor dono da oferta fecha o pedido pelo cliente (validado pela sessão dele). */
  launched?: boolean;
  /** Aceite de marketing do banner (23/11): libera a API de Conversões da Meta para este pedido (segment b2b). */
  marketingConsent?: unknown;
  /** Displays do kit (brinde R$ 0,00): o servidor exige o kit completo. */
  displays?: unknown;
  /** Observações do cliente (até 500 caracteres): gravadas no pedido e enviadas ao Omie. */
  orderNote?: string;
  /** Orçamento: grava o pedido SEM forma de pagamento (status 'quote'): sem estoque, sem Omie, sem comissão. */
  asQuote?: boolean;
  /** Orçamento de origem (reaberto): vira 'quote_converted' (pedido) ou 'quote_replaced' (orçamento salvo de novo). */
  quoteId?: string;
};

function onlyDigits(value: unknown) {
  return String(value ?? "").replace(/\D/g, "");
}

function text(value: unknown) {
  return String(value ?? "").trim();
}

function badRequest(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as CreateB2BOrderBody;

    const resolution = await loadPublicB2BOfferContext(body.b2bToken ?? "");

    if (!resolution.ok) {
      if (resolution.error === "promo_link_ended") {
        return badRequest("Esta promoção terminou. Abra de novo o link do seu representante para ver o preço normal.", 409);
      }

      return badRequest("Este link de oferta não é mais válido.", 403);
    }

    let context = resolution.context;
    let storefront: { storeUrl: string; keptOwner: boolean; originCode: string | null } | null = null;

    /* Demonstração: nada de pedido real (a oferta é de vendedor is_demo). */
    if (context.isDemo) {
      return NextResponse.json({ error: DEMO_PURCHASE_DISABLED_MESSAGE, code: "DEMO_PURCHASE_DISABLED" }, { status: 403 });
    }

    // Pedido lançado pelo vendedor: só o dono da oferta, com sessão válida (servidor revalida; a tela não decide).
    const launched = body.launched === true;

    if (launched) {
      const access = await verifyLaunchAccess(
        getAppSqlRunner(),
        request.cookies.get(B2B_SESSION_COOKIE)?.value,
        context.responsibleId
      );

      if (!access.ok) return badRequest(access.error, access.status);
    }

    // ---- Comprador
    const personType = body.customer?.personType === "pj" ? "pj" : "pf";
    const name = text(body.customer?.name);
    const email = text(body.customer?.email).toLowerCase();
    const phone = onlyDigits(body.customer?.phone);
    const cpf = onlyDigits(body.customer?.cpf);
    const cnpj = onlyDigits(body.customer?.cnpj);
    const stateRegistration = text(body.customer?.stateRegistration);

    if (!name) return badRequest("Informe o nome/razão social.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest("Informe um e-mail válido.");
    if (phone.length < 10) return badRequest("Informe um celular válido.");
    if (personType === "pf" && cpf.length !== 11) return badRequest("Informe um CPF válido.");
    if (personType === "pj" && (cnpj.length !== 14 || !stateRegistration)) {
      return badRequest("Informe CNPJ e Inscrição Estadual válidos.");
    }

    // ---- Endereço
    const cep = onlyDigits(body.address?.cep);
    const street = text(body.address?.street);
    const number = text(body.address?.number);
    const complementCheck = validateComplement(body.address?.complement);

    if (!complementCheck.ok) return NextResponse.json({ error: complementCheck.error, field: "complement" }, { status: 400 });

    const complement = complementCheck.value;

    const noteCheck = validateOrderNote(body.orderNote);

    if (!noteCheck.ok) return NextResponse.json({ error: noteCheck.error, field: "orderNote" }, { status: 400 });
    const district = text(body.address?.district);
    const city = text(body.address?.city);
    const state = text(body.address?.state).toUpperCase();

    if (cep.length !== 8 || !street || !number || !district || !city || state.length !== 2) {
      return badRequest("Preencha corretamente o endereço de entrega.");
    }

    // ---- Forma de pagamento (trava do pedido). Orçamento: sem forma de pagamento (escolhida ao virar pedido).
    const asQuote = body.asQuote === true;

    if (!asQuote && !isB2BPaymentMethod(body.paymentMethod)) {
      return badRequest("Escolha a forma de pagamento.");
    }

    const paymentMethod = isB2BPaymentMethod(body.paymentMethod) && !asQuote ? body.paymentMethod : null;

    // Regra B2B: pessoa física paga só com Pix ou cartão.
    if (personType === "pf" && paymentMethod === "boleto") {
      return badRequest("Boleto disponível apenas para pessoa jurídica. Escolha Pix ou cartão.");
    }

    // Orçamento exige a coluna de validade (SQL 48b): recusa antes de gravar qualquer coisa.
    if (asQuote && !(await quoteColumnReady(getAppSqlRunner()))) {
      return badRequest(SQL_48B_MESSAGE, 409);
    }

    const chosenServiceName = text(body.shipping?.serviceName);

    if (!chosenServiceName) {
      return badRequest("Escolha uma opção de entrega antes de continuar.");
    }

    // Lançamento: documento que já é cliente de OUTRO representante não pode ser lançado por este.
    if (launched) {
      const owner = await findDocumentOwner(getAppSqlRunner(), personType === "pj" ? cnpj : cpf).catch(() => null);

      if (owner && owner.responsibleId !== context.responsibleId) {
        return badRequest(LAUNCH_OTHER_REP_MESSAGE, 409);
      }
    }

    // ---- Loja pública (/parceiros): resolve cliente e vendedor do pedido (dono do CNPJ/CPF ou vendedor da vitrine).
    if (context.isStorefront) {
      const [storeSeller] = await getAppSqlRunner()(
        `SELECT referral_code FROM b2b_responsibles WHERE id = $1::uuid`,
        [context.responsibleId]
      ).catch(() => [undefined]);
      const originCode = storeSeller?.referral_code ? String(storeSeller.referral_code) : null;

      // Link com promoção: o pedido vai para uma oferta DO lojista com a promoção do link (elegibilidade e comissão da regra atual).
      const promoLink = context.promoLink ? await findPromoLinkById(getAppSqlRunner(), context.promoLink.id) : null;

      const attribution = await attributeStorefrontOrder(getAppSqlRunner(), {
        promoOffer: promoLink ? (run, seller, client) => ensurePromoClientOffer(run, promoLink, seller, client) : undefined,
        storeSeller: { id: context.responsibleId, name: context.responsibleName, type: context.responsibleType },
        documentDigits: personType === "pj" ? cnpj : cpf,
        lead: { name, document: personType === "pj" ? cnpj : cpf, phone, email, city, state },
        referralCode: originCode,
      });

      if (!attribution) {
        return badRequest("Não foi possível identificar o seu cadastro agora. Tente novamente em instantes.", 409);
      }

      context = {
        ...context,
        offerId: attribution.offerId,
        clientId: attribution.clientId,
        clientDisplayName: attribution.clientDisplayName,
        responsibleId: attribution.responsibleId,
        responsibleName: attribution.responsibleName,
        responsibleType: attribution.responsibleType,
        isStorefront: false,
      };
      storefront = { storeUrl: attribution.storeUrl, keptOwner: attribution.keptOwner, originCode };
    }

    // ---- Recalcula tudo no servidor
    const result = await computeB2BQuote({
      context,
      items: body.items,
      cep,
      state,
      couponCode: body.couponCode,
      customerEmail: email,
      displays: body.displays,
      // Item 105: preço exclusivo do distribuidor só no link de oferta dele; na vitrine o checkout mostrou o preço normal.
      applySpecialPrices: !storefront && !context.isDemo,
    });

    if (!result.ok) {
      return badRequest(result.error, result.status);
    }

    const { quote } = result;

    const option = quote.options.find((item) => item.serviceName === chosenServiceName);

    if (!option) {
      return badRequest(
        "A opção de frete escolhida não é mais válida. Atualize a cotação e tente novamente.",
        409
      );
    }

    // Orçamento: total de referência a preço cheio (boleto, sem desconto de forma de pagamento); Pix e cartão aparecem no documento.
    const totalCents = paymentMethod ? option.totalsByPaymentMethod[paymentMethod] : option.totalsByPaymentMethod.boleto;
    const paymentMethodDiscountCents = paymentMethod
      ? resolveB2BPaymentMethodDiscountCents(quote.subtotalAfterCouponCents, paymentMethod)
      : 0;

    const installments = Number(body.installments ?? 1);

    if (
      paymentMethod &&
      paymentMethod !== "pix" &&
      !isB2BInstallmentCountValid(totalCents, installments)
    ) {
      return badRequest(
        "Número de parcelas inválido para este valor (parcela mínima R$ 500,00, máximo 3x)."
      );
    }

    // ---- Persistência
    const [customer] = await db
      .insert(customers)
      .values({
        personType,
        name,
        email,
        phone,
        cpf: personType === "pf" ? cpf : null,
        cnpj: personType === "pj" ? cnpj : null,
        stateRegistration: personType === "pj" ? stateRegistration : null,
      })
      .returning({ id: customers.id });

    const [address] = await db
      .insert(addresses)
      .values({
        customerId: customer.id,
        cep,
        street,
        number,
        complement,
        district,
        city,
        state,
      })
      .returning({ id: addresses.id });

    const commercialAdjustmentsJson = JSON.stringify({
      version: 1,
      storeKey: "bio-b2b",
      metaCapi: launched ? null : captureMetaCapi(request.headers, body.marketingConsent),
      paymentMethod,
      installments: !paymentMethod || paymentMethod === "pix" ? 1 : installments,
      bonusLines: quote.bonusLines,
      // Display do kit: brinde (não vira item). A observação vai para o Omie pela Central.
      displays: quote.displays.map((display) => ({ key: display.key, name: display.name, count: display.count })),
      shippingRealCents: option.realPriceCents,
    });

    const [order] = await db
      .insert(orders)
      .values({
        customerId: customer.id,
        shippingAddressId: address.id,
        shippingServiceName: option.serviceName,
        status: asQuote ? "quote" : "pending",
        fulfillmentStatus: "awaiting_payment",
        subtotalCents: quote.subtotalCents,
        discountCents: quote.couponDiscountCents + paymentMethodDiscountCents,
        couponDiscountCents: quote.couponDiscountCents,
        couponCode: quote.couponCode,
        commercialAdjustmentsJson,
        shippingCents: option.priceCents,
        shippingCostCents: option.realPriceCents,
        totalCents,
        b2bClientId: context.clientId,
        b2bOfferId: context.offerId,
        b2bResponsibleId: context.responsibleId,
        b2bResponsibleType: context.responsibleType,
        b2bResponsibleName: context.responsibleName,
        paymentMethod,
        paymentMethodDiscountCents,
      })
      .returning({ id: orders.id });

    // Observações do cliente (SQL 46b): tolera a coluna ausente.
    await attachOrderNote(getAppSqlRunner(), order.id, noteCheck.value);

    // Nome no Omie do vendedor do pedido = nome do cadastro, se ninguém definiu outro (a Central lê a coluna).
    await ensureOmieVendorDefault(getAppSqlRunner(), context.responsibleId);

    // Orçamento: validade (15 dias por padrão).
    const expiresAt = asQuote ? quoteExpiry() : null;

    if (asQuote && expiresAt) {
      await setQuoteExpiry(getAppSqlRunner(), order.id, expiresAt);
    }

    // Atribuição do anúncio (ChatGPT Ads): só no pedido do próprio lojista (o lançado pelo vendedor não leva o oppref do vendedor).
    if (!launched && !asQuote) {
      await attachOppref(getAppSqlRunner(), order.id, readOppRefCookie(request.cookies.get(OPPREF_COOKIE)?.value, false));
      // Origem da venda (cookie bio_origem do lojista); o pedido lançado pelo vendedor não leva a origem do vendedor.
      await attachAttribution(getAppSqlRunner(), order.id, attributionFromRequest(request.cookies.get(ATTRIBUTION_COOKIE)?.value));
    }

    // Origem do pedido (relatório): lançado pelo vendedor ('vendedor') ou loja pública /parceiros + código ?v=.
    // Tolera o SQL 37b ausente.
    if (launched) {
      await getAppSqlRunner()(`UPDATE orders SET origin = $2 WHERE id = $1::uuid`, [order.id, LAUNCH_ORIGIN]).catch((error) =>
        console.error("[b2b/orders/create] sem orders.origin (SQL 37b)", error)
      );

      // O documento passa a identificar o cliente para a regra de dono (só preenche onde está vazio).
      await getAppSqlRunner()(
        `UPDATE b2b_clients SET document = $2 WHERE id = $1::uuid AND COALESCE(to_jsonb(b2b_clients) ->> 'document', '') = ''`,
        [context.clientId, personType === "pj" ? cnpj : cpf]
      ).catch(() => null);
    } else if (storefront) {
      await getAppSqlRunner()(`UPDATE orders SET origin = $2, origin_code = $3 WHERE id = $1::uuid`, [
        order.id,
        STOREFRONT_ORIGIN,
        storefront.originCode,
      ]).catch((error) => console.error("[b2b/orders/create] sem orders.origin (SQL 37b)", error));
    }

    // Snapshot imutável por item: promoção aplicada e comissão do vendedor
    // (base + extra = total) congeladas no pedido. O cliente não vê isso.
    const itemSnapshots = await buildQuoteItemSnapshots(getAppSqlRunner(), context, quote);

    // Colunas novas são opcionais: se um SQL (13b commission_basis, 17b desconto %) ainda não
    // foi aplicado, o pedido é gravado sem elas em vez de falhar.
    // Nome COMPLETO do produto no item (product_name_snapshot, SQL 21b): é o que a central/Omie leem.
    const nameById = new Map(context.products.map((product) => [product.id, b2bProductLabel(product).full]));
    const withName = (item: (typeof itemSnapshots)[number]) => ({
      ...item,
      productNameSnapshot: nameById.get(item.productId) ?? null,
    });

    const attempts: Array<(item: (typeof itemSnapshots)[number]) => Record<string, unknown>> = [
      (item) => ({ orderId: order.id, ...withName(item) }),
      (item) => ({ orderId: order.id, ...item }),
      ({ promotionType: _t, promotionPercent: _p, promotionDiscountCents: _d, ...item }) => ({ orderId: order.id, ...item }),
      ({ promotionType: _t, promotionPercent: _p, promotionDiscountCents: _d, commissionBasis: _b, ...item }) => ({
        orderId: order.id,
        ...item,
      }),
    ];

    let inserted = false;

    for (const [index, toRow] of attempts.entries()) {
      try {
        await db.insert(orderItems).values(itemSnapshots.map((item) => toRow(item)) as never);
        inserted = true;
        break;
      } catch (error) {
        if (index === attempts.length - 1) throw error;
        console.error("[b2b/orders/create] coluna de snapshot ausente, tentando sem ela", error);
      }
    }

    if (!inserted) throw new Error("não foi possível gravar os itens do pedido");

    // Contador de usos 2x/3x agora é DINÂMICO (purchase-history.ts, R5): conta pedidos
    // que receberam a bonificação e contam como compra, mais a reserva de Pix/cartão
    // pendente < 60 min. Nada é gravado em b2b_offer_promotions.uses_count.

    /*
     * Mesmo momento do B2C (orders/create): o cupom é registrado na
     * criação; o finalizador do Mercado Pago encontra o registro e não
     * duplica.
     */
    if (!asQuote && quote.couponId && quote.couponCode) {
      await db.insert(couponRedemptions).values({
        couponId: quote.couponId,
        customerEmail: email,
        orderId: order.id,
        discountCents: quote.couponDiscountCents,
      });

      await db
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1`, updatedAt: new Date() })
        .where(eq(coupons.id, quote.couponId));
    }

    // Orçamento anterior: fecha como convertido (virou pedido) ou substituído (salvo de novo). Nada é apagado.
    if (body.quoteId) {
      await closeQuote(getAppSqlRunner(), String(body.quoteId), context.clientId, asQuote ? QUOTE_REPLACED : QUOTE_CONVERTED);
    }

    if (asQuote) {
      return NextResponse.json({
        success: true,
        quote: {
          id: order.id,
          status: "quote",
          expiresAt: expiresAt ? expiresAt.toISOString() : null,
          validityDays: quoteValidityDays(),
          subtotalCents: quote.subtotalCents,
          couponDiscountCents: quote.couponDiscountCents,
          shippingCents: option.priceCents,
          totalCents,
          totalsByPaymentMethod: option.totalsByPaymentMethod,
        },
        // Loja pública (/parceiros): o link PESSOAL do lojista; as ações do orçamento voltam sempre para a loja DELE.
        storeLink: storefront ? storefront.storeUrl : null,
        launched,
      });
    }

    // E-mail "recebemos seu pedido" (boleto a prazo: sai na solicitação do boleto, com as parcelas).
    scheduleOrderEmail(order.id);

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        status: "pending",
        paymentMethod,
        installments: paymentMethod === "pix" ? 1 : installments,
        subtotalCents: quote.subtotalCents,
        couponDiscountCents: quote.couponDiscountCents,
        shippingCents: option.priceCents,
        totalCents,
      },
      // Loja pública: link permanente do lojista para comprar de novo.
      storeLink: storefront ? storefront.storeUrl : null,
      launched,
    });
  } catch (error) {
    console.error("[b2b/orders/create]", error);

    return NextResponse.json(
      { error: "Não foi possível criar o pedido neste momento." },
      { status: 500 }
    );
  }
}
