/**
 * Link da criadora (Academia, 27/12): https://<loja>/?cupom=CODIGO
 * A loja guarda o código só neste navegador (localStorage, sem dado pessoal) por CREATOR_LINK_DAYS dias e o aplica
 * sozinho no campo "Cupom UGC/parceira" do checkout, pela MESMA validação de hoje (/api/partners/validate-coupon).
 * Não é sistema de afiliadas: a venda é da criadora porque o cupom dela foi aplicado, como se a cliente o tivesse digitado.
 * - Cupom inválido ou vencido: a validação recusa, o código é esquecido e a compra segue normal, sem aviso de erro.
 * - Nunca sobrepõe: só aplica se não houver cupom de parceira aplicado nem digitado, nem saldo da Academia (CRED).
 * - A cliente removeu o cupom: não volta sozinho (até ela abrir um link de criadora de novo).
 * - Link novo de outra criadora troca o código guardado (vale o último link aberto).
 * Funções puras com armazenamento injetado (testável sem navegador). Mesmo arquivo nas 3 lojas; só a chave muda.
 */

export const CREATOR_LINK_STORAGE_KEY = "bio_creator_link_v1";
export const CREATOR_LINK_PARAM = "cupom";
export const CREATOR_LINK_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type CreatorLinkState = { code: string; at: string; removed: boolean };

/**
 * Código do link: letras, números, hífen e sublinhado, 3 a 30 caracteres. Fica de fora o que já tem outro caminho:
 * VOLTA-… (link "Retomar com desconto", preenche o cupom comercial) e CRED… (saldo da Academia).
 */
export function creatorCodeFromParam(raw: string | null | undefined): string | null {
  const code = String(raw ?? "").trim().toUpperCase();

  if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(code)) return null;
  if (code.startsWith("VOLTA-") || code.startsWith("CRED")) return null;

  return code;
}

/** Lê ?cupom= da URL e guarda (troca o que havia). Devolve o código guardado ou null. */
export function captureCreatorLink(
  storage: StorageLike | null | undefined,
  search: string | null | undefined,
  now: Date = new Date()
): string | null {
  try {
    if (!storage) return null;

    const code = creatorCodeFromParam(new URLSearchParams(search ?? "").get(CREATOR_LINK_PARAM));
    if (!code) return null;

    storage.setItem(CREATOR_LINK_STORAGE_KEY, JSON.stringify({ code, at: now.toISOString(), removed: false } satisfies CreatorLinkState));

    return code;
  } catch {
    return null;
  }
}

/** Código guardado e ainda no prazo; vencido é apagado. */
export function readCreatorLink(storage: StorageLike | null | undefined, now: Date = new Date()): CreatorLinkState | null {
  try {
    const raw = storage?.getItem(CREATOR_LINK_STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw) as Partial<CreatorLinkState>;
    const code = creatorCodeFromParam(data?.code);
    const at = Date.parse(String(data?.at ?? ""));

    if (!code || !Number.isFinite(at) || now.getTime() - at > CREATOR_LINK_DAYS * DAY_MS || at - now.getTime() > DAY_MS) {
      storage?.removeItem(CREATOR_LINK_STORAGE_KEY);
      return null;
    }

    return { code, at: new Date(at).toISOString(), removed: data?.removed === true };
  } catch {
    return null;
  }
}

/** A cliente removeu o cupom no checkout: não aplica de novo sozinho. */
export function markCreatorLinkRemoved(storage: StorageLike | null | undefined, code: string, now: Date = new Date()): void {
  try {
    const current = readCreatorLink(storage, now);
    if (storage && current && current.code === code.trim().toUpperCase()) {
      storage.setItem(CREATOR_LINK_STORAGE_KEY, JSON.stringify({ ...current, removed: true }));
    }
  } catch {
    // sem armazenamento
  }
}

export function clearCreatorLink(storage: StorageLike | null | undefined): void {
  try {
    storage?.removeItem(CREATOR_LINK_STORAGE_KEY);
  } catch {
    // sem armazenamento
  }
}

/** Aplica sozinho só quando há sacola e nada de cupom de parceira (aplicado ou digitado) nem saldo da Academia. */
export function shouldAutoApplyCreatorLink(input: {
  state: CreatorLinkState | null;
  cartHasItems: boolean;
  hasPartnerCoupon: boolean;
  partnerFieldTyped: boolean;
  hasStoreCredit: boolean;
}): boolean {
  return Boolean(
    input.state && !input.state.removed && input.cartHasItems && !input.hasPartnerCoupon && !input.partnerFieldTyped && !input.hasStoreCredit
  );
}
