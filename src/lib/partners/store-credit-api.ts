/**
 * Chamada à API de crédito da Academia (POST /api/public/partners/store-credit), assinada com o HMAC da marca (a mesma
 * credencial dos eventos das criadoras). O pacote @angelblancdigital/partners 0.2.0 não tem esta rota: a assinatura abaixo
 * é a mesma do pacote (METHOD\npath\ntimestamp\nnonce\nsha256(body); headers x-ab-*).
 *
 *  consultar → quanto o código vale nesta marca ({ valid, valueCents, reason })
 *  segurar   → pedido criado com o código (reenvio do mesmo pedido é seguro)
 *  baixar    → pedido PAGO; usedCents = quanto do crédito o pedido usou (produtos + frete)
 *  soltar    → pedido cancelado/abandonado sem pagar; o código volta a valer
 */

import { createHash, createHmac, randomUUID } from "node:crypto";

export const STORE_CREDIT_BRAND = "bio-florais" as const;
export const STORE_CREDIT_PATH = "/api/public/partners/store-credit";

export type StoreCreditAction = "consultar" | "segurar" | "baixar" | "soltar";

export type StoreCreditResponse = {
  valid: boolean;
  valueCents?: number;
  usedCents?: number;
  status?: string;
  reason?: string;
};

/** Erro de rede/HTTP (vale tentar de novo). Recusa de negócio volta como { valid: false, reason }. */
export class StoreCreditHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "StoreCreditHttpError";
    this.status = status;
  }
}

export function signStoreCreditRequest(secret: string, path: string, body: string, timestamp: string, nonce: string) {
  const bodyHash = createHash("sha256").update(body).digest("hex");
  const canonical = ["POST", path, timestamp, nonce, bodyHash].join("\n");

  return createHmac("sha256", secret).update(canonical).digest("hex");
}

export async function storeCreditRequest(
  action: StoreCreditAction,
  code: string,
  externalOrderId?: string | null,
  usedCents?: number | null
): Promise<StoreCreditResponse> {
  const baseUrl = process.env.ACADEMIA_PARTNER_API_URL?.trim().replace(/\/+$/, "");
  const clientId = process.env.ACADEMIA_PARTNER_CLIENT_ID?.trim();
  const clientSecret = process.env.ACADEMIA_PARTNER_CLIENT_SECRET?.trim();

  if (!baseUrl || !clientId || !clientSecret) {
    throw new StoreCreditHttpError("Credenciais da Academia não configuradas.", 0);
  }

  const body = JSON.stringify({
    brand: STORE_CREDIT_BRAND,
    action,
    code: code.trim().toUpperCase(),
    ...(externalOrderId ? { externalOrderId } : {}),
    ...(usedCents !== null && usedCents !== undefined ? { usedCents: Math.max(0, Math.round(usedCents)) } : {}),
  });

  const timestamp = Date.now().toString();
  const nonce = randomUUID();

  const response = await fetch(`${baseUrl}${STORE_CREDIT_PATH}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-ab-client-id": clientId,
      "x-ab-timestamp": timestamp,
      "x-ab-nonce": nonce,
      "x-ab-signature": signStoreCreditRequest(clientSecret, STORE_CREDIT_PATH, body, timestamp, nonce),
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new StoreCreditHttpError(`Academia respondeu ${response.status} no crédito (${action}).`, response.status);
  }

  const data = (await response.json()) as Partial<StoreCreditResponse>;

  return {
    valid: data.valid === true,
    valueCents: typeof data.valueCents === "number" ? data.valueCents : undefined,
    usedCents: typeof data.usedCents === "number" ? data.usedCents : undefined,
    status: typeof data.status === "string" ? data.status : undefined,
    reason: typeof data.reason === "string" ? data.reason : undefined,
  };
}

export type StoreCreditOutboxPayload = {
  kind: "store_credit";
  action: "baixar" | "soltar";
  code: string;
  externalOrderId: string;
  usedCents: number | null;
};

/**
 * Executa um evento da fila (outbox.ts). "baixar" segura de novo antes: se o código foi solto por abandono e o pedido acabou
 * pago, ele volta para este pedido (reenvio do mesmo pedido é seguro). Devolve null se deu certo, ou o motivo da recusa
 * (recusa de negócio não melhora tentando de novo). Erro de rede/HTTP lança, e a fila tenta de novo.
 */
export async function runStoreCreditOutboxEvent(payload: StoreCreditOutboxPayload): Promise<string | null> {
  if (payload.action === "baixar") {
    await storeCreditRequest("segurar", payload.code, payload.externalOrderId);
  }

  const result = await storeCreditRequest(
    payload.action,
    payload.code,
    payload.externalOrderId,
    payload.action === "baixar" ? payload.usedCents ?? 0 : null
  );

  return result.valid ? null : result.reason ?? "recusado";
}

/** Mensagem para a cliente quando o código não vale. */
export function storeCreditRefusalMessage(reason: string | undefined) {
  if (reason === "vencido") return "Este código de saldo venceu. Gere outro na Academia Angel Blanc.";
  if (reason === "ja_usado_ou_em_outro_pedido") return "Este código de saldo já foi usado ou está em outro pedido.";

  return "Código de saldo inválido para a Bio Florais.";
}
