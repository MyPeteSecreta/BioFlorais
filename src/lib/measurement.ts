/**
 * Medição para Google e Meta (só código; os IDs vêm de variáveis de ambiente, nada de chave no repositório).
 *
 *  - Google tag (gtag) com Consent Mode v2: tudo começa NEGADO e só passa a "concedido" depois do aceite do banner. Eventos:
 *    page_view e purchase (valor em BRL e id do pedido, sem dado pessoal). Funil do GA4 (04/12): view_item, add_to_cart e
 *    begin_checkout, SÓ com o aceite de marketing (a política diz que, sem aceite, o Google recebe só o aviso de compra).
 *    GA4: NEXT_PUBLIC_GA4_ID (G-…), somado ao NEXT_PUBLIC_GOOGLE_TAG_ID; sem nenhum dos dois, nada do Google carrega. A ação "Compra" do Google Ads só conta com o evento
 *    "conversion" com send_to = AW-…/rótulo: o rótulo vem de NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL (sem ele, esse evento não sai).
 *  - Pixel da Meta: só carrega depois do aceite de marketing. Eventos: PageView, ViewContent, AddToCart, InitiateCheckout e
 *    Purchase (event_id = id do pedido, para deduplicar com a API de Conversões no futuro). Privacidade (meta-privacy.ts):
 *    content_ids = código neutro (BF0001...), nunca o nome nem a categoria do produto; produto sensível nunca identificado.
 *  - Nada roda no /admin, na área do vendedor nem em /api (mesma regra do banner: `isPixelPath`).
 * Funções puras (testáveis sem navegador). O carregamento dos scripts fica em src/components/measurement.
 */

import { sanitizeAnalyticsUrl } from "@/lib/analytics-url";
import { feedItemId } from "@/lib/feeds/feed-id";
import { metaAllowedProductSlugs, metaContentId } from "@/lib/meta-privacy";
import type { ConsentChoice } from "@/lib/consent";

export const CURRENCY = "BRL";

/** ID do GA4 (só G-…) em NEXT_PUBLIC_GA4_ID; outro formato = ignorado. */
export function ga4MeasurementId(raw: string | null | undefined = process.env.NEXT_PUBLIC_GA4_ID): string | null {
  const value = String(raw ?? "").trim();

  return /^G-[A-Z0-9]+$/i.test(value) ? value : null;
}

/**
 * IDs públicos (visíveis no navegador por natureza): NEXT_PUBLIC_GOOGLE_TAG_ID (G-/AW-/GT-, separados por vírgula) mais o GA4 de
 * NEXT_PUBLIC_GA4_ID, sem repetir. Vazio/ausente = a medição do Google fica desligada (o site fica como estava).
 */
export function googleTagIds(
  raw: string | null | undefined = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID,
  ga4: string | null | undefined = process.env.NEXT_PUBLIC_GA4_ID
): string[] {
  const ids = String(raw ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => /^(G|AW|GT)-[A-Z0-9]+$/i.test(value));
  const ga4Id = ga4MeasurementId(ga4);

  if (ga4Id) ids.push(ga4Id);

  return ids.filter((id, index) => ids.findIndex((other) => other.toUpperCase() === id.toUpperCase()) === index);
}

export function metaPixelId(raw: string | null | undefined = process.env.NEXT_PUBLIC_META_PIXEL_ID): string | null {
  const value = String(raw ?? "").trim();
  return /^\d{8,20}$/.test(value) ? value : null;
}

/** Rótulo público da ação "Compra" do Google Ads. Aceita o rótulo sozinho ou o send_to inteiro (AW-…/rótulo) colado do Google Ads. */
export function googleAdsPurchaseLabel(raw: string | null | undefined = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL): string | null {
  const value = String(raw ?? "").trim().split("/").pop() ?? "";

  return /^[A-Za-z0-9_-]{6,64}$/.test(value) ? value : null;
}

/** Destino da conversão (AW-…/rótulo): precisa do AW- na tag e do rótulo; faltando um dos dois, a conversão fica desligada. */
export function googleAdsConversionTarget(ids: string[] = googleTagIds(), label: string | null = googleAdsPurchaseLabel()): string | null {
  const adsId = ids.find((id) => /^AW-/i.test(id));

  return adsId && label ? `${adsId}/${label}` : null;
}

export type GoogleConsentState = {
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  analytics_storage: "granted" | "denied";
};

/** Padrão do Consent Mode v2: TUDO negado até o aceite. */
export const GOOGLE_CONSENT_DEFAULT: GoogleConsentState = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
};

/**
 * Escolha do banner -> sinais do Consent Mode v2. Marketing controla ad_storage, ad_user_data e ad_personalization.
 * analytics_storage tem o seu próprio campo (`analytics`); o banner atual só tem o interruptor de Marketing (a "Análise" do
 * banner é a medição da Vercel, sem cookies), então, sem campo próprio, ele acompanha o aceite.
 */
export function googleConsentFromChoice(choice: Pick<ConsentChoice, "marketing"> & { analytics?: boolean } | null | undefined): GoogleConsentState {
  if (!choice) return { ...GOOGLE_CONSENT_DEFAULT };

  const marketing = choice.marketing === true;
  const analytics = typeof choice.analytics === "boolean" ? choice.analytics : marketing;

  return {
    ad_storage: marketing ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
    analytics_storage: analytics ? "granted" : "denied",
  };
}

/** Endereço da página sem tokens (ofertas, pedidos, links pessoais) antes de ir para o Google/Meta. */
export function safePageLocation(href: string): string {
  return sanitizeAnalyticsUrl(href);
}

/** Item da compra. name/category/line (25/12) vão só para o GA4 (item_name, item_category Humano/Pet, item_category2 linha); a Meta segue só com o código neutro. */
export type PurchaseItem = { id: string; quantity: number; priceCents: number; name?: string; category?: string; line?: string };

/** Segmento da venda (23/11): compra do site (b2c) ou do lojista (b2b). Vai igual no navegador e na CAPI, para as conversões "Compra B2C" e "Compra B2B". */
export type PurchaseSegment = "b2b" | "b2c";

export type PurchasePayload = {
  orderId: string;
  valueCents: number;
  items: PurchaseItem[];
  segment?: PurchaseSegment;
};

const toValue = (cents: number) => Math.round(Number(cents)) / 100;

/** Evento "purchase" do Google: valor em BRL, transaction_id = id do pedido (o GA4 não conta o mesmo id duas vezes). Sem dado pessoal. */
export function googlePurchaseEvent(order: PurchasePayload) {
  return {
    name: "purchase" as const,
    params: {
      transaction_id: order.orderId,
      value: toValue(order.valueCents),
      currency: CURRENCY,
      segment: order.segment ?? "b2c",
      items: order.items.map((item) => ({
        item_id: feedItemId(item.id),
        ...(item.name ? { item_name: item.name } : {}),
        ...(item.category ? { item_category: item.category } : {}),
        ...(item.line ? { item_category2: item.line } : {}),
        quantity: item.quantity,
        price: toValue(item.priceCents),
      })),
    },
  };
}

/** Conversão da ação "Compra" do Google Ads: o transaction_id evita contar o mesmo pedido duas vezes. Sem dado pessoal. */
export function googleAdsConversionEvent(order: PurchasePayload, target: string) {
  return {
    name: "conversion" as const,
    params: {
      send_to: target,
      value: toValue(order.valueCents),
      currency: CURRENCY,
      transaction_id: order.orderId,
    },
  };
}

/** Item do funil do GA4: produto do site (id = o mesmo dos feeds e do purchase), nunca dado da pessoa. */
export type FunnelItem = { slug: string; name: string; qty?: number; unitCents?: number | null };

/** Parâmetros no formato do GA4: BRL, valor (quando se sabe o preço) e itens. */
function funnelParams(items: FunnelItem[], valueCents?: number | null) {
  const rows = items.map((item) => ({
    item_id: feedItemId(item.slug),
    item_name: item.name,
    quantity: Math.max(1, Math.floor(item.qty ?? 1)),
    ...(item.unitCents ? { price: toValue(item.unitCents) } : {}),
  }));
  const priced = items.every((item) => Boolean(item.unitCents));
  const total =
    valueCents ?? (priced ? items.reduce((sum, item) => sum + (item.unitCents ?? 0) * Math.max(1, Math.floor(item.qty ?? 1)), 0) : null);

  // sem preço conhecido (a sacola do navegador não guarda preço), o valor não vai: o GA4 aceita o evento só com os itens
  return { currency: CURRENCY, ...(total !== null ? { value: toValue(total) } : {}), items: rows };
}

/** Funil do GA4: produto visto, entrou na sacola, chegou ao checkout (o purchase está acima). */
export const googleViewItemEvent = (item: FunnelItem) => ({ name: "view_item" as const, params: funnelParams([item]) });
export const googleAddToCartEvent = (items: FunnelItem[]) => ({ name: "add_to_cart" as const, params: funnelParams(items) });
export const googleBeginCheckoutEvent = (cart: { valueCents: number; items: FunnelItem[] }) => ({
  name: "begin_checkout" as const,
  params: funnelParams(cart.items, cart.valueCents),
});

export type GoogleFunnelEvent = ReturnType<typeof googleViewItemEvent | typeof googleAddToCartEvent | typeof googleBeginCheckoutEvent>;

/** Itens identificáveis para a Meta: só os não sensíveis, pelo código neutro; quantidade somada por código. */
function metaContents(items: Array<{ slug: string; quantity: number; priceCents?: number }>) {
  const allowed = new Set(metaAllowedProductSlugs(items.map((item) => item.slug)));
  const byId = new Map<string, { id: string; quantity: number; item_price?: number }>();

  for (const item of items) {
    if (!allowed.has(item.slug)) continue;

    const id = metaContentId(item.slug)!;
    const current = byId.get(id);

    if (current) current.quantity += item.quantity;
    else byId.set(id, { id, quantity: item.quantity, ...(item.priceCents !== undefined ? { item_price: toValue(item.priceCents) } : {}) });
  }

  return [...byId.values()];
}

/** content_type/content_ids/contents só quando há item identificável (pedido só com sensíveis: valor, moeda e quantidade). */
function metaContentParams(contents: ReturnType<typeof metaContents>, withContents: boolean) {
  if (contents.length === 0) return {};

  return {
    content_type: "product",
    content_ids: contents.map((item) => item.id),
    ...(withContents ? { contents } : {}),
  };
}

/** Purchase da Meta: event_id = id do pedido (deduplica com a API de Conversões no futuro). Itens sensíveis não são identificados. */
export function metaPurchaseEvent(order: PurchasePayload) {
  const contents = metaContents(order.items.map((item) => ({ slug: item.id, quantity: item.quantity, priceCents: item.priceCents })));

  return {
    name: "Purchase" as const,
    params: {
      value: toValue(order.valueCents),
      currency: CURRENCY,
      segment: order.segment ?? "b2c",
      ...metaContentParams(contents, true),
      num_items: order.items.reduce((sum, item) => sum + item.quantity, 0),
    },
    eventId: order.orderId,
  };
}

/** ViewContent da Meta: código neutro e preço, sem nome. Produto sensível (ou sem código): null, nada é enviado. */
export function metaViewContentEvent(product: { slug: string; priceCents: number | null }) {
  const id = metaAllowedProductSlugs([product.slug]).length ? metaContentId(product.slug) : null;

  if (!id) return null;

  return {
    name: "ViewContent" as const,
    params: {
      content_type: "product",
      content_ids: [id],
      ...(product.priceCents ? { value: toValue(product.priceCents), currency: CURRENCY } : {}),
    },
  };
}

/** AddToCart da Meta: código neutro. Produto sensível (ou sem código): null, nada é enviado. */
export function metaAddToCartEvent(productSlug: string) {
  const id = metaAllowedProductSlugs([productSlug]).length ? metaContentId(productSlug) : null;

  if (!id) return null;

  return { name: "AddToCart" as const, params: { content_type: "product", content_ids: [id], currency: CURRENCY } };
}

/** InitiateCheckout da Meta: valor total, moeda e quantidade total; só os itens não sensíveis são identificados. */
export function metaInitiateCheckoutEvent(cart: { valueCents: number; items: Array<{ slug: string; qty: number }> }) {
  const contents = metaContents(cart.items.map((item) => ({ slug: item.slug, quantity: item.qty })));

  return {
    name: "InitiateCheckout" as const,
    params: {
      value: toValue(cart.valueCents),
      currency: CURRENCY,
      ...metaContentParams(contents, false),
      num_items: cart.items.reduce((sum, item) => sum + item.qty, 0),
    },
  };
}

/** Chave para não repetir o evento de compra no mesmo navegador (um por pedido e por serviço). */
export const purchaseSentKey = (service: "google" | "meta", orderId: string) => `bio_purchase_${service}_${orderId}`;
