/**
 * Feeds de produtos para o Google Merchant Center (/feeds/google.xml) e o catálogo da Meta (/feeds/meta.csv).
 * Regras: título e descrição SEM promessa de saúde (a descrição é montada só com tipo, nome, linha e volume; nunca com
 * texto de benefício), imagem limpa (sem frase de benefício), preço em BRL, marca Bio Florais, GTIN só se existir,
 * "Rescue" e "Depress" LIBERADOS (Luis, 01/01/2027, #120: "vamos pôr no ar, ou deixar no ar se estiver"); nome, foto e rótulo iguais.
 * Funções puras (a leitura de arquivos de imagem entra por `imageFor`), testáveis sem servidor.
 */

import type { BioProduct } from "@/lib/catalog/bio-products";
import { campaignUnitPriceCents, feedCampaignPhase, saleEffectiveDate } from "@/lib/campaign/esquenta-black";
import { feedItemId } from "@/lib/feeds/feed-id";
import { FLORMED_PET_EAN, PRODUCT_EAN, isValidGtin13 } from "@/lib/catalog/ean";
import { GTIN_BY_SLUG } from "@/lib/feeds/gtin-data";
import { META_CONTENT_IDS } from "@/lib/feeds/meta-content-ids";

export const FEED_BRAND = "Bio Florais";

/** Linhas cujas fotos de produto são frasco limpo (Adulto usa o recorte de public/feeds/adulto; Snack fica de fora). */
export const FEED_LINES: readonly string[] = ["adulto", "pet", "infantil", "baby", "kids", "teen", "virtudes-divinas", "dose-unica", "cosmeticos", "cosmeticos-pet"];

/**
 * Linhas que entram só com algumas categorias (24/12): da Home Care, só os 5 Aromatizadores Spray (foto de frasco limpo). Os
 * sabonetes líquidos da Home Care são cópias dos de Cosméticos (que já estão no feed) e seguem de fora, para não repetir produto.
 */
export const FEED_PARTIAL_LINES: Readonly<Record<string, readonly string[]>> = {
  "home-care": ["Aromatizador Spray"],
};

/**
 * Nomes que nunca vão para os feeds. Vazia desde 01/01/2027 (Luis, #120): os 27 produtos com "Rescue" e "Depress" entram no Google
 * e na Meta. Antes: [/rescue/i, /depress/i]. Para voltar atrás, repor essa lista. A etiqueta de anúncios (ad-exclusions.ts) não muda.
 */
export const FEED_EXCLUDED_NAME_PATTERNS: readonly RegExp[] = [];

/** Categorias de arte de marketing (com frases): fora. */
export const FEED_EXCLUDED_CATEGORIES: readonly string[] = ["Snack Floral"];

/** GTIN (EAN-13) por slug: o que a Bio tem na planilha de EAN (ver gtin-data.ts). Quem não tem segue com identifier_exists = no. */
export const FEED_GTIN: Readonly<Record<string, string>> = {
  ...GTIN_BY_SLUG,
  ...FLORMED_PET_EAN,
  // 22/11: EAN novos da lista da mestre (src/lib/catalog/ean.ts) valem sobre a planilha antiga; só com dígito verificador válido.
  ...Object.fromEntries(Object.entries(PRODUCT_EAN).filter(([, entry]) => isValidGtin13(entry.ean)).map(([slug, entry]) => [slug, entry.ean])),
};

/**
 * Etiqueta de anúncios (custom_label_0 no Google e na Meta): os itens de categoria sensível continuam no site e no feed, mas saem das
 * campanhas por esta etiqueta. Todo item leva um valor, para o filtro funcionar igual nas duas plataformas.
 */
export const FEED_AD_LABEL_EXCLUDED = "excluir_anuncios";
export const FEED_AD_LABEL_ALLOWED = "liberado";

/** A lista fica em ad-exclusions.ts (o navegador carrega só ela); aqui é re-exportada. */
import { FEED_AD_EXCLUDED_SLUGS } from "@/lib/feeds/ad-exclusions";
export { FEED_AD_EXCLUDED_SLUGS };

export const feedAdLabel = (slug: string) => (FEED_AD_EXCLUDED_SLUGS.some((pattern) => pattern.test(slug)) ? FEED_AD_LABEL_EXCLUDED : FEED_AD_LABEL_ALLOWED);

const LINE_NAMES: Record<string, string> = {
  adulto: "Adulto",
  pet: "Pet",
  infantil: "Infantil",
  baby: "Baby",
  kids: "Kids",
  teen: "Teen",
  "dose-unica": "Dose Única",
  "virtudes-divinas": "Virtudes Divinas",
  cosmeticos: "Cosméticos",
  "cosmeticos-pet": "Cosméticos Pet",
  "home-care": "Home Care",
};

const TYPE_SHORT: Record<string, string> = {
  "Floral em gotas": "Floral",
  "Floral dose única": "Floral dose única",
  "Floral de Ambiente": "Floral de ambiente",
};

export type FeedItem = {
  /** Id do Google Merchant (feed-id.ts). */
  id: string;
  /** Id do catálogo da Meta: o código neutro e fixo (BF0001...), o mesmo content_id do pixel (meta-privacy.ts). */
  metaId: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  price: string;
  availability: "in stock";
  condition: "new";
  brand: string;
  gtin: string | null;
  productType: string;
  adLabel: string;
  /** Esquenta/Black: preço da campanha e vigência (o Merchant e a Meta usam só dentro da data). */
  salePrice: string | null;
  salePriceEffectiveDate: string | null;
};

export function isFeedEligible(product: Pick<BioProduct, "name" | "slug" | "category" | "lineSlug" | "priceCents">): boolean {
  const partial = FEED_PARTIAL_LINES[product.lineSlug];
  if (!FEED_LINES.includes(product.lineSlug) && !partial?.includes(product.category)) return false;
  if (FEED_EXCLUDED_CATEGORIES.includes(product.category)) return false;
  if (!product.priceCents || product.priceCents <= 0) return false;

  return !FEED_EXCLUDED_NAME_PATTERNS.some((pattern) => pattern.test(product.name) || pattern.test(product.slug));
}

const clean = (value: string) => value.replace(/\s+/g, " ").trim();

/** Tira acento e caixa para comparar palavras. */
const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * "Tipo Nome" sem repetir o tipo quando o nome já o traz (item 15, 08/12: "Spray Spray Desembaraçante" e
 * "Finalizador Silicone Finalizador" no Google). Ex.: Spray + "Spray Desembaraçante" = "Spray Desembaraçante".
 */
export function typeAndName(type: string, name: string): string {
  const words = new Set(fold(name).split(/[^a-z0-9]+/).filter(Boolean));
  const typeWords = fold(type).split(/[^a-z0-9]+/).filter(Boolean);

  return typeWords.length > 0 && typeWords.every((word) => words.has(word)) ? name : `${type} ${name}`;
}

export function feedTitle(product: Pick<BioProduct, "name" | "category" | "lineSlug" | "content">): string {
  const type = TYPE_SHORT[product.category] ?? product.category;
  const name = clean(product.name);
  // "Virtudes Divinas Amor" e "Shampoo Cabelos Normais" já dizem o tipo; o resto vira "Floral <nome>".
  const head = product.category === "Virtudes Divinas" ? `Virtudes Divinas ${name}` : typeAndName(type, name);

  return `${head} · Linha ${LINE_NAMES[product.lineSlug] ?? product.lineSlug} · ${clean(product.content)}`;
}

/**
 * Descrição neutra: só tipo, nome, linha e volume; sem promessa de saúde. "Sem álcool, flores frescas brasileiras" só nos florais
 * em gotas (afirmação já usada nos rótulos e no site).
 */
export function feedDescription(product: Pick<BioProduct, "name" | "category" | "lineSlug" | "content">): string {
  const type = TYPE_SHORT[product.category] ?? product.category;
  const line = LINE_NAMES[product.lineSlug] ?? product.lineSlug;
  const base = `${typeAndName(type, clean(product.name))} da linha ${line} da ${FEED_BRAND}, ${clean(product.content)}.`;

  if (product.category === "Floral em gotas") return `${base} Fórmula sem álcool, feita com flores frescas brasileiras. Uso conforme a embalagem.`;

  return `${base} Veja detalhes e modo de uso na embalagem e na página do produto.`;
}

export const feedPrice = (priceCents: number) => `${(priceCents / 100).toFixed(2)} BRL`;

/**
 * Endereço final do produto no feed (GER-2618 item 9, 26/12): o Perfume Spray Pet 500 ml tem página própria só como desvio
 * temporário (307) para a página do perfume já no tamanho 500 ml (src/app/produto/[slug]/page.tsx). O feed aponta direto
 * para esse endereço final, sem o desvio. Os demais seguem /produto/<slug>.
 */
export function feedProductPath(slug: string): string {
  if (slug.startsWith("cosmeticos-pet-perfume-spray-") && slug.endsWith("-500ml")) return `/produto/${slug.slice(0, -6)}?tamanho=500ml`;

  return `/produto/${slug}`;
}

/** Monta o item; devolve null se o produto não pode ir ao feed (regras acima ou sem imagem limpa). */
export function buildFeedItem(product: BioProduct, siteUrl: string, imageFor: (product: BioProduct) => string | null, nowMs: number = Date.now()): FeedItem | null {
  if (!isFeedEligible(product)) return null;

  const image = imageFor(product);
  if (!image) return null;

  const base = siteUrl.replace(/\/+$/, "");
  const phase = feedCampaignPhase(nowMs);

  return {
    id: feedItemId(product.slug),
    metaId: META_CONTENT_IDS[product.slug] ?? feedItemId(product.slug),
    title: feedTitle(product),
    description: feedDescription(product),
    link: `${base}${feedProductPath(product.slug)}`,
    imageLink: `${base}${encodeURI(image)}`,
    price: feedPrice(product.priceCents as number),
    availability: "in stock",
    condition: "new",
    brand: FEED_BRAND,
    gtin: FEED_GTIN[product.slug] ?? null,
    productType: `${FEED_BRAND} > ${LINE_NAMES[product.lineSlug] ?? product.lineSlug}`,
    adLabel: feedAdLabel(product.slug),
    salePrice: phase ? feedPrice(campaignUnitPriceCents(product.priceCents as number, phase, product.slug)) : null,
    salePriceEffectiveDate: phase ? saleEffectiveDate(phase) : null,
  };
}

const xmlEscape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function renderGoogleFeedXml(items: FeedItem[], siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, "");

  const entries = items
    .map(
      (item) =>
        [
          "    <item>",
          `      <g:id>${xmlEscape(item.id)}</g:id>`,
          `      <g:title>${xmlEscape(item.title)}</g:title>`,
          `      <g:description>${xmlEscape(item.description)}</g:description>`,
          `      <g:link>${xmlEscape(item.link)}</g:link>`,
          `      <g:image_link>${xmlEscape(item.imageLink)}</g:image_link>`,
          `      <g:availability>${item.availability}</g:availability>`,
          `      <g:condition>${item.condition}</g:condition>`,
          `      <g:price>${item.price}</g:price>`,
          ...(item.salePrice && item.salePriceEffectiveDate
            ? [`      <g:sale_price>${item.salePrice}</g:sale_price>`, `      <g:sale_price_effective_date>${item.salePriceEffectiveDate}</g:sale_price_effective_date>`]
            : []),
          `      <g:brand>${xmlEscape(item.brand)}</g:brand>`,
          item.gtin ? `      <g:gtin>${xmlEscape(item.gtin)}</g:gtin>
      <g:identifier_exists>yes</g:identifier_exists>` : "      <g:identifier_exists>no</g:identifier_exists>",
          `      <g:product_type>${xmlEscape(item.productType)}</g:product_type>`,
          `      <g:custom_label_0>${xmlEscape(item.adLabel)}</g:custom_label_0>`,
          "    </item>",
        ].join("\n")
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n    <title>${FEED_BRAND}</title>\n    <link>${xmlEscape(base)}</link>\n    <description>Produtos ${FEED_BRAND}</description>\n${entries}\n  </channel>\n</rss>\n`;
}

const csvCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const META_CSV_COLUMNS = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand", "gtin", "product_type", "custom_label_0", "sale_price", "sale_price_effective_date"] as const;

export function renderMetaFeedCsv(items: FeedItem[]): string {
  const rows = items.map((item) =>
    [item.metaId, item.title, item.description, item.availability, item.condition, item.price, item.link, item.imageLink, item.brand, item.gtin ?? "", item.productType, item.adLabel, item.salePrice ?? "", item.salePriceEffectiveDate ?? ""].map(csvCell).join(",")
  );

  return `${META_CSV_COLUMNS.join(",")}\n${rows.join("\n")}\n`;
}
