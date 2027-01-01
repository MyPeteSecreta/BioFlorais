/**
 * CONTAGEM INTERNA ANÔNIMA do funil (TEC-3032, aprovada pelo Luis em 30/12/2026). Só soma por dia: entrada, produto visto,
 * sacola, frete calculado e checkout aberto, por origem, campanha, anúncio, celular/computador e produto.
 *
 *  - DESLIGADA por chave: só conta com CONTAGEM_FUNIL=1 no servidor. Sem a chave ou sem a tabela site_funnel_counts
 *    (sql/b2c_contagem_funil.sql), o navegador não manda nada e o site fica igual.
 *  - NUNCA grava nem loga IP, navegador (user-agent), cookie novo, código da pessoa, e-mail ou código de clique (gclid/fbclid).
 *    Não cria cookie nem localStorage; só lê o cookie de origem que já existe (bio_origem), e dele só os rótulos.
 *  - Origem por LISTA PERMITIDA fixa (FUNNEL_SOURCES). Campanha e anúncio só se estiverem na lista do servidor
 *    (FUNIL_CAMPANHAS / FUNIL_ANUNCIOS, separadas por vírgula); fora da lista viram "outra"; nunca texto livre do endereço.
 *  - BIO (site humano e Pet): produto SÓ por rótulo permitido = o código neutro do catálogo (BF0001..., meta-content-ids.ts).
 *    O nome do floral (ex.: ansiedade, sono) NUNCA é gravado. Produto sensível (lista dos feeds, FEED_AD_EXCLUDED_SLUGS, e tema
 *    de saúde/íntimo) ou sem código vira "outros".
 *  - Nada vai para Meta nem Google. Painel só no admin, com "menos de 3" para números pequenos.
 * Funções puras (testáveis sem banco). Gravação/leitura: src/lib/funnel-count-db.ts. Rota: src/app/api/funil/route.ts.
 */

import { FEED_AD_EXCLUDED_SLUGS } from "@/lib/feeds/ad-exclusions";
import { META_CONTENT_IDS } from "@/lib/feeds/meta-content-ids";

export const FUNNEL_ENDPOINT = "/api/funil";
export const FUNNEL_TABLE = "site_funnel_counts";

/** Etapas que o navegador pode mandar ("pagina" fica reservada na tabela; a Bio não conta páginas). Nunca na área do lojista. */
export const FUNNEL_STEPS = ["entrada", "produto", "sacola", "frete", "checkout"] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export type FunnelDevice = "celular" | "computador";

export const deviceFromWidth = (width: number): FunnelDevice => (Number(width) > 0 && Number(width) < 768 ? "celular" : "computador");

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch/i;

/** Robôs (Google, prévia de link, testes automáticos) não contam. O user-agent não é gravado nem logado. */
export const isBotUserAgent = (userAgent: string | null | undefined) => !userAgent || BOT_UA.test(userAgent);

/** A página foi aberta vinda de fora do site (entrada)? */
export function isEntryReferrer(referrer: string | null | undefined, ownHostname: string): boolean {
  const raw = String(referrer ?? "").trim();
  if (!raw) return true;

  try {
    return new URL(raw).hostname.toLowerCase().replace(/^www\./, "") !== ownHostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return true;
  }
}

/**
 * Onde a contagem vale: B2C público da Bio. Nunca admin, APIs, feeds, nem a área do lojista: /b2b, /parceiros (loja B2B) e
 * /sacola/<link> (sacola do lojista). Também fora: área da criadora (/ugc, /amostras-criadora) e links assinados de pedido
 * (/pagar, /retomar, /acompanhe...), que não são funil de compra nova.
 */
const FUNNEL_BLOCKED = ["/admin", "/api", "/feeds", "/b2b", "/parceiros", "/sacola", "/ugc", "/amostras-criadora", "/pagar", "/retomar", "/acompanhe", "/acompanhe-seu-pedido", "/v"];

export function isFunnelPath(pathname: string | null | undefined): boolean {
  const path = String(pathname ?? "/").split("?")[0].split("#")[0];

  return !FUNNEL_BLOCKED.some((blocked) => path === blocked || path.startsWith(blocked + "/"));
}

/** O único formato que chega ao banco. Nenhum campo pessoal existe aqui. */
export type FunnelRecord = {
  step: FunnelStep;
  source: string;
  campaign: string;
  content: string;
  device: FunnelDevice;
  product: string;
  valueCents: number;
};

export const FUNNEL_RECORD_KEYS = ["step", "source", "campaign", "content", "device", "product", "valueCents"] as const;

/** Chave geral: só "1" liga. */
export const funnelCountingOn = (env: Record<string, string | undefined> = process.env) => env.CONTAGEM_FUNIL?.trim() === "1";

/** Origens aceitas. Qualquer outra vira "outros". */
export const FUNNEL_SOURCES = [
  "direto",
  "interno",
  "instagram",
  "facebook",
  "meta",
  "google",
  "bing",
  "tiktok",
  "whatsapp",
  "chatgpt",
  "youtube",
  "pinterest",
  "email",
  "academia",
  "mercadolivre",
  "shopee",
  "outros",
] as const;

const SOURCE_ALIASES: Record<string, string> = {
  ig: "instagram",
  fb: "facebook",
  "facebook.com": "facebook",
  "instagram.com": "instagram",
  "google.com": "google",
  "google.com.br": "google",
  "l.instagram.com": "instagram",
  "lm.facebook.com": "facebook",
  "m.facebook.com": "facebook",
  "l.facebook.com": "facebook",
  "com.instagram.android": "instagram",
  "com.facebook.katana": "facebook",
  "com.google.android.gm": "email",
  "com.whatsapp": "whatsapp",
  "web.whatsapp.com": "whatsapp",
  "com.openai.chatgpt": "chatgpt",
  "chatgpt.com": "chatgpt",
  "tiktok.com": "tiktok",
  "youtube.com": "youtube",
  "bing.com": "bing",
  "e-mail": "email",
  newsletter: "email",
};

const plain = (raw: unknown) =>
  String(raw ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Origem pela lista permitida. Vazio → "direto"; fora da lista → "outros". */
export function funnelSource(raw: unknown): string {
  const text = plain(raw).replace(/^www\./, "");
  if (!text) return "direto";

  const alias = SOURCE_ALIASES[text];
  if (alias) return alias;
  if ((FUNNEL_SOURCES as readonly string[]).includes(text)) return text;

  return "outros";
}

const LIST_ITEM = /^[a-z0-9][a-z0-9._-]{0,39}$/;

/** Lista do servidor (separada por vírgula). Só itens curtos e simples entram. */
export function parseAllowList(raw: string | undefined | null): string[] {
  return String(raw ?? "")
    .split(",")
    .map((item) => plain(item).replace(/\s+/g, "-"))
    .filter((item) => LIST_ITEM.test(item))
    .slice(0, 200);
}

/** Campanha/anúncio: vazio → ""; na lista → o próprio nome; fora da lista → "outra". Texto livre nunca é gravado. */
export function allowListed(raw: unknown, list: readonly string[]): string {
  const text = plain(raw).replace(/\s+/g, "-");
  if (!text) return "";

  return list.includes(text) ? text : "outra";
}

/** Produtos de tema de saúde/íntimo (pessoa ou pet): nunca identificados no painel, nem pelo código. */
const SENSITIVE_PRODUCT =
  /intim|lubrific|sexual|sensual|excitant|vaginal|anal|retard|menstru|tpm|menopaus|gestac|gestant|gravid|depress|panico|vicio|fumar|peso|alimentar|lambedura|automutil|coprofag|hiperativ|saude|medic|remedio|terap|tratament|cura|preservativ|camisinha|libido|afrodis|ereca|orgasm/;

/** Rótulo permitido de um produto da Bio = o código neutro do catálogo (BF0001...). */
const productCode = (slug: string): string | null => {
  const code = META_CONTENT_IDS[slug];

  return typeof code === "string" && /^[A-Z0-9]{2,20}$/.test(code) ? code : null;
};

/**
 * Produto (Bio): só o RÓTULO PERMITIDO, nunca o nome. Slug simples (letras, números e "-", até 80) → código neutro do catálogo;
 * sensível (lista dos feeds, tema de saúde/íntimo ou FUNIL_PRODUTOS_OUTROS) ou sem código → "outros"; inválido → "".
 */
export function funnelProduct(raw: unknown, extraSensitive: readonly string[] = []): string {
  const text = plain(raw);
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(text)) return "";
  if (SENSITIVE_PRODUCT.test(text) || FEED_AD_EXCLUDED_SLUGS.some((pattern) => pattern.test(text)) || extraSensitive.some((item) => item && text.includes(item))) {
    return "outros";
  }

  return productCode(text) ?? "outros";
}

const VALUE_MAX_CENTS = 1_000_000; // R$ 10.000: acima disso é envio falso

export function funnelValue(raw: unknown): number {
  const value = Math.round(Number(raw));

  return Number.isFinite(value) && value > 0 && value <= VALUE_MAX_CENTS ? value : 0;
}

export type FunnelLists = { campaigns: string[]; contents: string[]; sensitiveProducts: string[] };

export function funnelListsFromEnv(env: Record<string, string | undefined> = process.env): FunnelLists {
  return {
    campaigns: parseAllowList(env.FUNIL_CAMPANHAS),
    contents: parseAllowList(env.FUNIL_ANUNCIOS),
    sensitiveProducts: parseAllowList(env.FUNIL_PRODUTOS_OUTROS),
  };
}

/**
 * Confere o que chegou do navegador e monta o ÚNICO registro que vai ao banco. Campos que não estão aqui (ip, email, gclid,
 * fbclid, userAgent, id...) são descartados sem ler. Qualquer etapa inválida → null (não conta).
 */
export function parseFunnelPayload(raw: unknown, lists: FunnelLists = funnelListsFromEnv()): FunnelRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

  const body = raw as Record<string, unknown>;
  const step = String(body.step ?? "") as FunnelStep;
  if (!(FUNNEL_STEPS as readonly string[]).includes(step)) return null;

  const withProduct = step === "produto" || step === "sacola";
  const withValue = step === "sacola" || step === "checkout";

  return {
    step,
    source: funnelSource(body.source),
    campaign: allowListed(body.campaign, lists.campaigns),
    content: allowListed(body.content, lists.contents),
    device: body.device === "celular" ? "celular" : "computador",
    product: withProduct ? funnelProduct(body.product, lists.sensitiveProducts) : "",
    valueCents: withValue ? funnelValue(body.valueCents) : 0,
  };
}

/** Painel: número pequeno pode apontar uma pessoa → "menos de 3". */
export const SMALL_NUMBER = 3;
export const maskSmall = (value: number): string => (value > 0 && value < SMALL_NUMBER ? "menos de 3" : new Intl.NumberFormat("pt-BR").format(value));

/** Só aceita envio do próprio site (cabeçalhos do navegador; nada é guardado). */
export function sameSiteRequest(headers: { get(name: string): string | null }, ownHost: string | null): boolean {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;

  const origin = headers.get("origin") ?? headers.get("referer");
  if (!origin || !ownHost) return fetchSite === "same-origin";

  try {
    return new URL(origin).host.toLowerCase() === ownHost.toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Teto por minuto para o servidor inteiro (sem IP): passou do teto, o resto do minuto não conta. Protege a tabela de
 * envio em massa; não identifica ninguém.
 */
export function createMinuteLimiter(maxPerMinute: number) {
  let windowStart = 0;
  let used = 0;

  return (now = Date.now()): boolean => {
    if (now - windowStart >= 60_000) {
      windowStart = now;
      used = 0;
    }
    used += 1;

    return used <= maxPerMinute;
  };
}

export const FUNNEL_MAX_PER_MINUTE = 600;

export type FunnelDeps = {
  on: boolean;
  isBot: (userAgent: string | null) => boolean;
  allow: () => boolean;
  record: (record: FunnelRecord) => Promise<unknown>;
  lists?: FunnelLists;
  ownHost: string | null;
};

/**
 * Regra da rota (testável): chave desligada → nada; robô, outro site ou acima do teto → nada; corpo inválido → nada.
 * Sempre responde 204 e nunca quebra a página. O user-agent só é olhado para descartar robôs; não é gravado nem logado.
 */
export async function handleFunnelRequest(request: Request, deps: FunnelDeps): Promise<Response> {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (!deps.on) return done;
  if (deps.isBot(request.headers.get("user-agent"))) return done;
  if (!sameSiteRequest(request.headers, deps.ownHost)) return done;
  if (!deps.allow()) return done;

  try {
    const text = (await request.text()).slice(0, 1000);
    const record = parseFunnelPayload(JSON.parse(text), deps.lists);

    if (record) await deps.record(record);
  } catch {
    // sem log do corpo: nada pessoal pode parar no log
    console.error("[funil] envio ignorado");
  }

  return done;
}
