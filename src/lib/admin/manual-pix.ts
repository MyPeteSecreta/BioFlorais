/**
 * ADMIN — baixa manual de pagamento recebido FORA do site.
 *  - 16/11 (Luis, em princípio): Pix recebido direto (caso da vendedora que vendeu por Pix direto).
 *  - 08/12 (Luis, pedido #C22E9091): estendida para qualquer forma do site (Pix ou cartão), p.ex. cliente que pagou por LINK DE
 *    PAGAMENTO do Mercado Pago fora do checkout. Boleto a prazo B2B NÃO entra (tem fluxo próprio).
 * Regras:
 *  - pedido "Aguardando pagamento" (pending) ou "Cartão não concluído" (checkout_pending), não arquivado; valor IGUAL ao total;
 *    data do recebimento; como foi recebido (canal); referência do comprovante; nome de quem dá a baixa (o admin tem login único);
 *  - registro: linha em payments (provider "manual", status paid, data = data do recebimento, raw_payload com quem/canal/valor/comprovante)
 *    + evento em order_events; segunda baixa no mesmo pedido = recusada;
 *  - depois: o MESMO finalizador do pagamento aprovado (status paid, separação, cupom/parceiro, e-mail "uma vez por etapa");
 *  - comissão: conta a partir da data do recebimento (1ª linha paid de payments). Sem SQL novo.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import { notArchivedCondition } from "@/lib/b2b/archive";
import { MANUAL_CHANNELS, MANUAL_PAYABLE_STATUSES, type ManualChannel } from "@/lib/admin/manual-payment-channels";

export { MANUAL_CHANNELS, MANUAL_PAYABLE_STATUSES, defaultChannel, manualPaymentAllowed, type ManualChannel } from "@/lib/admin/manual-payment-channels";

export const MANUAL_PIX_EVENT = "pix_manual_paid";
export const MANUAL_PAID_EVENT = "manual_paid_outside";

export type ManualPixInput = { by: unknown; amountCents: unknown; receivedOn: unknown; reference: unknown; channel?: unknown };
export type ManualPixClean = { by: string; amountCents: number; receivedOn: string; reference: string; channel: ManualChannel };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validação dos campos (pura). `today` = AAAA-MM-DD em São Paulo. Sem canal (tela antiga) = Pix. */
export function validateManualPix(input: ManualPixInput, today: string): { ok: true; value: ManualPixClean } | { ok: false; error: string } {
  const by = String(input.by ?? "").trim().replace(/\s+/g, " ");
  const reference = String(input.reference ?? "").trim().replace(/\s+/g, " ");
  const receivedOn = String(input.receivedOn ?? "").trim();
  const amountCents = Number(input.amountCents);
  const rawChannel = input.channel === undefined || input.channel === null || input.channel === "" ? "pix" : String(input.channel);
  const channel = MANUAL_CHANNELS.find((item) => item.key === rawChannel)?.key;

  if (by.length < 2 || by.length > 80) return { ok: false, error: "Informe quem está dando a baixa (nome)." };
  if (!channel) return { ok: false, error: "Escolha como o pagamento foi recebido." };
  if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, error: "Informe o valor recebido." };
  if (!DATE_RE.test(receivedOn) || Number.isNaN(Date.parse(`${receivedOn}T12:00:00Z`))) return { ok: false, error: "Informe a data do recebimento." };
  if (receivedOn > today) return { ok: false, error: "A data do recebimento não pode ser no futuro." };
  if (reference.length < 3 || reference.length > 120) return { ok: false, error: "Informe a referência do comprovante (ID do Pix, nº da operação do Mercado Pago ou banco + horário)." };
  // Comprovante: só a referência, nunca CPF/CNPJ inteiro. Recusa o FORMATADO (000.000.000-00, 00.000.000/0000-00) e CNPJ de 14 dígitos
  // solto; nº de operação do Mercado Pago (10-12 dígitos) e ID E2E do Pix têm sequências longas de números e são aceitos (08/12).
  if (/\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|(?<!\d)\d{14}(?!\d)/.test(reference)) {
    return { ok: false, error: "Não coloque CPF ou CNPJ na referência; use o ID do Pix, o nº da operação ou banco + horário." };
  }

  return { ok: true, value: { by, amountCents, receivedOn, reference, channel } };
}

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export type ManualPixResult =
  | { ok: true; resumed: boolean }
  | { ok: false; status: 400 | 404 | 409; error: string };

/**
 * Dá a baixa. `finalize` = o finalizador do pagamento aprovado (injetável no teste). Se a linha manual já existe e o pedido ainda
 * está pendente (o finalizador falhou na 1ª vez), só termina a finalização (sem gravar de novo).
 */
export async function recordManualPix(
  run: SqlRunner,
  orderId: string,
  input: ManualPixInput,
  options: { today: string; nowIso?: string; finalize: (args: { orderId: string; providerPaymentId: string; paidAt: string }) => Promise<unknown> }
): Promise<ManualPixResult> {
  const valid = validateManualPix(input, options.today);
  if (!valid.ok) return { ok: false, status: 400, error: valid.error };

  const { by, amountCents, receivedOn, reference, channel } = valid.value;
  const live = await notArchivedCondition(run, "orders", "o");
  const [order] = await run(
    `SELECT o.id, o.status, o.total_cents, to_jsonb(o) ->> 'payment_method' AS payment_method, (${live}) AS live
       FROM orders o WHERE o.id = $1::uuid LIMIT 1`,
    [orderId]
  );

  if (!order) return { ok: false, status: 404, error: "Pedido não encontrado." };
  if (order.live === false) return { ok: false, status: 409, error: "Pedido arquivado." };

  const method = String(order.payment_method ?? "");
  if (method === "boleto") return { ok: false, status: 409, error: "Boleto a prazo tem baixa própria; não use esta." };
  if (!MANUAL_PAYABLE_STATUSES.includes(String(order.status))) return { ok: false, status: 409, error: "Este pedido não está aguardando pagamento." };

  const total = Number(order.total_cents);
  if (amountCents !== total) {
    return { ok: false, status: 409, error: `O valor recebido (${brl(amountCents)}) é diferente do total do pedido (${brl(total)}). Confira antes de dar a baixa.` };
  }

  const channelLabel = MANUAL_CHANNELS.find((item) => item.key === channel)?.label ?? channel;
  const paymentRowMethod = channel === "pix" ? "pix" : method || "outro";
  const legacyPix = channel === "pix" && method === "pix";
  const paidAt = `${receivedOn}T12:00:00-03:00`;
  const raw = JSON.stringify({ manual: true, by, channel, orderMethod: method || null, amountCents, receivedOn, reference, registeredAt: options.nowIso ?? new Date().toISOString() });

  // Grava só se ainda não há baixa manual neste pedido (dois cliques ao mesmo tempo: só um entra).
  const inserted = await run(
    `INSERT INTO payments (order_id, provider, external_id, method, status, raw_payload, created_at)
     SELECT $1::uuid, 'manual', $2, $5, 'paid', $3::jsonb, $4::timestamptz
      WHERE NOT EXISTS (SELECT 1 FROM payments WHERE order_id = $1::uuid AND provider = 'manual' AND status = 'paid')
     RETURNING id`,
    [orderId, reference.slice(0, 120), raw, paidAt, paymentRowMethod]
  );

  const resumed = inserted.length === 0;

  if (!resumed) {
    const head = legacyPix ? "Pix pago fora do site" : `Pago fora do site (${channelLabel})`;
    try {
      await run(`INSERT INTO order_events (order_id, event, note, created_by) VALUES ($1, $2, $3, $4)`, [
        orderId,
        legacyPix ? MANUAL_PIX_EVENT : MANUAL_PAID_EVENT,
        `${head}: ${brl(amountCents)} em ${ddmm(receivedOn)}, comprovante ${reference}, por ${by}`.slice(0, 300),
        `admin: ${by}`.slice(0, 80),
      ]);
    } catch {
      // sem a tabela de eventos: a baixa vale do mesmo jeito (fica em payments)
    }
  }

  const [payment] = await run(`SELECT id FROM payments WHERE order_id = $1::uuid AND provider = 'manual' AND status = 'paid' ORDER BY created_at LIMIT 1`, [orderId]);

  await options.finalize({
    orderId,
    providerPaymentId: `${legacyPix ? "manual-pix" : "manual"}:${payment?.id ?? reference}`,
    paidAt: new Date(paidAt).toISOString(),
  });

  return { ok: true, resumed };
}
