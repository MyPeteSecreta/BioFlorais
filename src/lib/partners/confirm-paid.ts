import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  orders,
  partnerEventOutbox,
} from "@/lib/db/schema";
import {
  dispatchPartnerOutbox,
} from "@/lib/partners/outbox";
import { partnerRefundBaseCents, partnerRefundOccurrenceId } from "@/lib/partners/refund-base";
import { enqueueStoreCredit } from "@/lib/partners/store-credit";
import { itemsByProductOn, ORDER_ITEM_ROWS_SQL, paidProductLines, type ReturnedLine } from "@/lib/partners/order-items";

import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { contraAbusoOn } from "@/lib/partners/contra-abuso";
import { enqueueSampleCancelled, enqueueSamplePaid, enqueueSamplePartialReturn } from "@/lib/samples/order-events";
import { comboWonFromOrderCreated } from "@/lib/partners/combo-won";

const BRAND = "bio-florais";

/**
 * COM-2607 (26/12): pedido sem cupom aplicado mas com o aviso "pedido criado" de combo vencedor na fila (combo-won.ts).
 * Os avisos seguintes (pago, cancelado, devolvido) saem como num pedido com cupom. Sem esse aviso: null (nada muda).
 */
async function comboWonPartner(orderId: string): Promise<{ partnerCouponId: string | null } | null> {
  const [row] = await db
    .select({ payload: partnerEventOutbox.payload })
    .from(partnerEventOutbox)
    .where(eq(partnerEventOutbox.eventId, `${BRAND}:${orderId}:order_created`))
    .limit(1);

  return comboWonFromOrderCreated(row?.payload);
}

/**
 * Item 20 (18/11): o "order_created" de um checkout de CARTÃO fica na fila estacionado (próxima tentativa nesta data; o
 * despachante só pega o que já venceu). No pagamento aprovado ele é liberado ANTES do "paid", e a Academia recebe os dois
 * na ordem. Cartão recusado: o evento fica parado para sempre e nunca é mandado.
 */
export const PARTNER_EVENT_PARKED_UNTIL = new Date("2999-01-01T00:00:00.000Z");

/**
 * Pedido com cupom de criadora cancelado no admin: avisa a Academia (evento "cancelled", uma vez por pedido) para ela
 * estornar a comissão. Pedido sem cupom de criadora: nada. Nunca lança: falha de envio fica na fila e o cron tenta de novo.
 */
export async function enqueuePartnerCancelled(orderId: string, occurredAt = new Date().toISOString()) {
  // Crédito +25% da Academia (10/12): pedido cancelado sem pagar devolve o código à criadora. Sem código: nada. Nunca lança.
  await enqueueStoreCredit(orderId, "soltar");

  // Amostra de criadora (11/12): libera a cota e, se já tinha sido paga, avisa a Academia. Não é amostra: nada. Nunca lança.
  if (await enqueueSampleCancelled(getAppSqlRunner(), orderId, true)) await dispatchPartnerOutbox(10).catch(() => null);

  try {
    const [order] = await db
      .select({ partnerCouponId: orders.partnerCouponId })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    const comboWon = order && !order.partnerCouponId ? await comboWonPartner(orderId) : null;
    if (!order?.partnerCouponId && !comboWon) return { partner: false as const };

    const eventId = `${BRAND}:${orderId}:cancelled`;

    await db
      .insert(partnerEventOutbox)
      .values({
        eventId,
        eventType: "cancelled",
        brand: BRAND,
        externalOrderId: orderId,
        partnerCouponId: order?.partnerCouponId ?? comboWon?.partnerCouponId ?? null,
        payload: { schemaVersion: 1, eventId, eventType: "cancelled", brand: BRAND, externalOrderId: orderId, occurredAt },
        status: "pending",
      })
      .onConflictDoNothing({ target: partnerEventOutbox.eventId });

    await dispatchPartnerOutbox(10);

    return { partner: true as const, eventId };
  } catch (error) {
    console.error("[partners] cancelamento não registrado", error instanceof Error ? error.message : error);

    return { partner: false as const };
  }
}

/**
 * Devolução de um pedido com cupom de criadora (item 3, 08/12; modelo Secreta 4b2e9c9): avisa a Academia com o evento
 * "refunded". Cada devolução tem um occurrenceId próprio (uma vez por ocorrência).
 * Devolução TOTAL: commissionBaseReversalCents = base do prêmio que voltou = produtos − descontos (frete nunca entra).
 * Devolução PARCIAL (partial: true): a base não é adivinhada; a Academia trava o prêmio para conferência.
 * Pedido sem cupom de criadora: nada. Nunca lança: falha de envio fica na fila e o cron tenta de novo.
 */
export async function enqueuePartnerRefunded(
  orderId: string,
  refund: {
    occurrenceId: string;
    occurredAt?: string;
    partial?: boolean;
    amountCents?: number;
    /** Parcial: produtos que voltaram. Só vão à Academia com a chave ACADEMIA_ITENS_POR_PRODUTO (ACA-3054). */
    items?: ReturnedLine[];
  }
) {
  const returned = refund.partial && itemsByProductOn() && refund.items?.length ? refund.items : null;

  // Amostra de criadora: devolução TOTAL avisa a Academia (a cota não volta). PARCIAL só avisa com os produtos que voltaram.
  if (!refund.partial && (await enqueueSampleCancelled(getAppSqlRunner(), orderId, false))) await dispatchPartnerOutbox(10).catch(() => null);
  else if (returned) {
    const occurrence = partnerRefundOccurrenceId(refund.occurrenceId);
    if (occurrence && (await enqueueSamplePartialReturn(getAppSqlRunner(), orderId, occurrence, returned))) await dispatchPartnerOutbox(10).catch(() => null);
  }

  try {
    const occurrenceId = partnerRefundOccurrenceId(refund.occurrenceId);

    if (!occurrenceId) return { partner: false as const };

    const [order] = await db
      .select({
        partnerCouponId: orders.partnerCouponId,
        totalCents: orders.totalCents,
        subtotalCents: orders.subtotalCents,
        offerDiscountCents: orders.offerDiscountCents,
        promotionDiscountCents: orders.promotionDiscountCents,
        couponDiscountCents: orders.couponDiscountCents,
        partnerCouponDiscountCents: orders.partnerCouponDiscountCents,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    const comboWon = order && !order.partnerCouponId ? await comboWonPartner(orderId) : null;
    if (!order || (!order.partnerCouponId && !comboWon)) return { partner: false as const };

    const eventId = `${BRAND}:${orderId}:refunded:${occurrenceId}`;

    const payload = {
      schemaVersion: 1,
      eventId,
      eventType: "refunded" as const,
      brand: BRAND,
      externalOrderId: orderId,
      occurredAt: refund.occurredAt ?? new Date().toISOString(),
      occurrenceId,
      ...(refund.partial
        ? {
            ...(refund.amountCents !== undefined ? { amountCents: refund.amountCents } : {}),
            ...(returned ? { items: returned.map(({ productKey, quantity }) => ({ productKey, quantity })) } : {}),
          }
        : { amountCents: refund.amountCents ?? order.totalCents, commissionBaseReversalCents: partnerRefundBaseCents(order) }),
    };

    await db
      .insert(partnerEventOutbox)
      .values({
        eventId,
        eventType: "refunded",
        brand: BRAND,
        externalOrderId: orderId,
        partnerCouponId: order.partnerCouponId ?? comboWon?.partnerCouponId ?? null,
        payload,
        status: "pending",
      })
      .onConflictDoNothing({ target: partnerEventOutbox.eventId });

    await dispatchPartnerOutbox(10);

    return { partner: true as const, eventId };
  } catch (error) {
    console.error("[partners] devolução não registrada", error instanceof Error ? error.message : error);

    return { partner: false as const };
  }
}

export async function confirmPartnerPaid(
  orderId: string,
  payment: {
    provider: string;
    providerPaymentId: string;
    paidAt: string;
  }
) {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  const order = rows[0];

  // Crédito +25% da Academia (10/12): pedido pago baixa o código com o valor usado (orders.credit_cents). Crédito não junta
  // com cupom de criadora, então vem antes do retorno abaixo. Nunca lança: falha fica na fila.
  if (order && order.creditCents > 0) {
    await enqueueStoreCredit(orderId, "baixar");
  }

  // Amostra de criadora: sem cupom, sairia no retorno abaixo. Só confirma a compra na Academia; nunca gera prêmio.
  if (order && !order.partnerCouponId && (await enqueueSamplePaid(getAppSqlRunner(), orderId, payment.paidAt))) {
    await dispatchPartnerOutbox(10).catch(() => null);
  }

  const comboWon = order && !order.partnerCouponId ? await comboWonPartner(orderId) : null;

  if (!order || (!order.partnerCouponId && !comboWon)) {
    return {
      partner: false,
      reason: "no_partner_coupon",
    };
  }

  // Cartão: libera o "order_created" estacionado (criado com o pedido) para sair antes do "paid".
  await db
    .update(partnerEventOutbox)
    .set({ nextAttemptAt: null })
    .where(
      and(
        eq(partnerEventOutbox.eventId, `${BRAND}:${orderId}:order_created`),
        eq(partnerEventOutbox.status, "pending")
      )
    );

  const eventId =
    `${BRAND}:${orderId}:paid`;

  // Contrato ACA-3054: produtos pagos (productKey = SKU do cadastro, quantidade paga), sempre na mesma ordem. Só com a chave
  // ACADEMIA_ITENS_POR_PRODUTO; sem ela o "paid" sai igual ao de antes. Decidido ao gravar: o reenvio manda o mesmo corpo.
  const items = itemsByProductOn() ? paidProductLines(await getAppSqlRunner()(ORDER_ITEM_ROWS_SQL, [orderId])) : null;

  // ACA-3063 (só com a chave): COPIA o selfPurchase do "order_created" deste pedido (enviado ou não). Nunca recalcula aqui:
  // um true que nasce só no pago a Academia recusa (422) e a venda trava. Pedido criado sem o campo: pago sem o campo.
  let selfPurchase: boolean | null = null;
  if (contraAbusoOn()) {
    const [created] = await db
      .select({ payload: partnerEventOutbox.payload })
      .from(partnerEventOutbox)
      .where(eq(partnerEventOutbox.eventId, `${BRAND}:${orderId}:order_created`))
      .limit(1);
    const value = (created?.payload as Record<string, unknown> | undefined)?.selfPurchase;
    if (typeof value === "boolean") selfPurchase = value;
  }

  const payload = {
    schemaVersion: 1,
    eventId,
    eventType: "paid" as const,
    brand: BRAND,
    externalOrderId: orderId,
    occurredAt:
      payment.paidAt,

    payment: {
      provider:
        payment.provider,
      providerPaymentId:
        payment.providerPaymentId,
      paidAmountCents:
        order.totalCents,
      currency: "BRL" as const,
      paidAt:
        payment.paidAt,
    },
    ...(items ? { items } : {}),
    ...(selfPurchase === null ? {} : { selfPurchase }),
  };

  await db
    .insert(partnerEventOutbox)
    .values({
      eventId,
      eventType: "paid",
      brand: BRAND,
      externalOrderId: orderId,
      partnerCouponId:
        order.partnerCouponId ?? comboWon?.partnerCouponId ?? null,
      payload,
      status: "pending",
    })
    .onConflictDoNothing({
      target:
        partnerEventOutbox.eventId,
    });

  await dispatchPartnerOutbox(10);

  return {
    partner: true,
    eventId,
  };
}
