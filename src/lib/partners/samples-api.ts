/**
 * Compra de amostras da criadora: chamadas à Academia (POST /api/public/partners/samples), com a mesma assinatura HMAC e
 * credencial do crédito (store-credit-api.ts). "usar" gasta o passe (uma vez só); "conferir" repete a resposta por 24 h;
 * "pago" e "cancelado" saem pela fila (outbox.ts). Recusa de negócio volta como { ok: false }; rede/HTTP lança.
 */

import { randomUUID } from "node:crypto";

import { contraAbusoOn } from "@/lib/partners/contra-abuso";
import { signStoreCreditRequest, STORE_CREDIT_BRAND, StoreCreditHttpError } from "@/lib/partners/store-credit-api";

export const SAMPLES_PATH = "/api/public/partners/samples";

// twoValidProfiles (contrato contra abuso, parte 2): só lido com ACADEMIA_CONTRA_ABUSO=1. Campo ausente = "não".
export type SamplePass = { ok: true; passId: string; partnerId: string; salesRuleOk: boolean; twoValidProfiles?: boolean } | { ok: false; reason: string };

export type SampleOutboxPayload =
  // productKey e unitPaidCents só com a chave ACADEMIA_ITENS_POR_PRODUTO (order-items.ts); sem ela, o formato de 11/12.
  | { action: "pago"; passId: string; externalOrderId: string; paidCents: number; paidAt: string; items: Array<{ name: string; quantity: number; productKey?: string; unitPaidCents?: number }> }
  // Sem items = o pedido inteiro voltou. Com items (só com a chave) = devolução parcial, com occurrenceId próprio.
  | { action: "cancelado"; externalOrderId: string; occurrenceId?: string; items?: Array<{ productKey: string; quantity: number }> };

async function samplesRequest(payload: Record<string, unknown>): Promise<{ status: number; data: Record<string, unknown> }> {
  const baseUrl = process.env.ACADEMIA_PARTNER_API_URL?.trim().replace(/\/+$/, "");
  const clientId = process.env.ACADEMIA_PARTNER_CLIENT_ID?.trim();
  const clientSecret = process.env.ACADEMIA_PARTNER_CLIENT_SECRET?.trim();

  if (!baseUrl || !clientId || !clientSecret) throw new StoreCreditHttpError("Credenciais da Academia não configuradas.", 0);

  const body = JSON.stringify({ ...payload, brand: STORE_CREDIT_BRAND });
  const timestamp = Date.now().toString();
  const nonce = randomUUID();
  const response = await fetch(`${baseUrl}${SAMPLES_PATH}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-ab-client-id": clientId,
      "x-ab-timestamp": timestamp,
      "x-ab-nonce": nonce,
      "x-ab-signature": signStoreCreditRequest(clientSecret, SAMPLES_PATH, body, timestamp, nonce),
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  return { status: response.status, data: ((await response.json().catch(() => null)) ?? {}) as Record<string, unknown> };
}

async function passRequest(payload: Record<string, unknown>): Promise<SamplePass> {
  const { status, data } = await samplesRequest(payload);

  if (status !== 200) throw new StoreCreditHttpError(`Academia respondeu ${status} nas amostras.`, status);
  if (data.ok !== true) return { ok: false, reason: String(data.reason ?? "passe_invalido") };
  if (!data.passId || !data.partnerId) throw new StoreCreditHttpError("Resposta da Academia sem passId/partnerId.", status);

  return {
    ok: true,
    passId: String(data.passId),
    partnerId: String(data.partnerId),
    salesRuleOk: data.salesRuleOk === true,
    ...(contraAbusoOn() ? { twoValidProfiles: data.twoValidProfiles === true } : {}),
  };
}

export const useSamplePass = (code: string) => passRequest({ action: "usar", code });
export const checkSamplePass = (passId: string) => passRequest({ action: "conferir", passId });

/** Evento da fila: null = entregue; texto = recusa definitiva (409: valor diferente do já avisado). Outro erro lança e a fila repete. */
export async function runSampleOutboxEvent(payload: SampleOutboxPayload): Promise<string | null> {
  const { status } = await samplesRequest(payload);

  if (status === 200) return null;
  if (status === 409) return "conflito_409";
  throw new StoreCreditHttpError(`Academia respondeu ${status} nas amostras (${payload.action}).`, status);
}

export function sampleRefusalMessage(reason: string): string {
  if (reason === "passe_usado") return "Este link já foi usado. Volte à Academia e clique de novo em comprar amostras.";
  if (reason === "passe_vencido") return "Este link venceu. Volte à Academia e clique de novo em comprar amostras.";
  if (reason === "compra_fechada") return "A compra de amostras está fechada no momento.";
  if (reason === "nao_aprovada") return "Seu cadastro de criadora ainda não está aprovado para esta marca.";
  return "Link inválido. Volte à Academia e clique de novo em comprar amostras.";
}
