/**
 * Lembrete de pedido B2C não pago: 1 e-mail transacional ("Seu pedido está separado") para pedido em pending/checkout_pending há mais de
 * 2 h e menos de 48 h, com e-mail e sem lembrete. Depois de 2 dias sem pagar: UMA oferta com cupom (src/lib/recovery-offer.ts; liga/desliga e % em /admin/recuperacao). Nunca para pedido pago, cancelado, B2B ou orçamento (ver src/lib/payment-reminder.ts).
 *
 * GET protegido por Authorization: Bearer ${CRON_SECRET} (a Vercel envia o header nos crons quando CRON_SECRET existe).
 * Agendado em vercel.json a cada 15 minutos. Sem RESEND_API_KEY/MAIL_FROM não faz nada (503, nada é marcado como enviado).
 * Sem a coluna payment_reminder_sent_at (SQL 55b) não manda lembrete de pedido (nunca envia sem poder registrar o envio); a sacola
 * abandonada roda antes e mesmo assim (22/12).
 */

import { dispatchPartnerOutbox } from "@/lib/partners/outbox";
import { releaseAbandonedStoreCredits } from "@/lib/partners/store-credit";
import { runRecoveryOffers } from "@/lib/recovery-offer";
import { runCartRecovery } from "@/lib/cart-recovery";
import { readActiveOfferLink } from "@/lib/b2b/offer-link";
import { b2bPayLinkUrl } from "@/lib/b2b/pay-link";
import { runB2BUnpaidReminders } from "@/lib/b2b/unpaid-reminder";
import { timingSafeEqual } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { mailConfigured, sendEmail } from "@/lib/mail";
import { runPaymentReminders } from "@/lib/payment-reminder";
import { getSiteUrl } from "@/lib/seo/site-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();

  if (!secret) return false;

  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);

  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });

  // Fila de eventos das criadoras (Academia, item 20 de 18/11): reenvia o que falhou. Antes só saía quando outro pedido com
  // cupom de criadora era pago. Independe do e-mail e nunca derruba o cron.
  // Crédito +25% (10/12): código de saldo preso em pedido abandonado há 3 dias volta para a criadora (entra na mesma fila).
  const storeCredit = await releaseAbandonedStoreCredits(getAppSqlRunner());
  const partners = await dispatchPartnerOutbox(20).then((result) => ({ ...result, storeCreditReleased: storeCredit.released })).catch((error) => {
    console.error("[cron/remind-unpaid-orders] fila de parceiras", error instanceof Error ? error.message : error);
    return null;
  });

  if (!mailConfigured()) return NextResponse.json({ error: "E-mail não configurado (RESEND_API_KEY e MAIL_FROM)." }, { status: 503 });

  const run = getAppSqlRunner();

  try {
    // Carrinho abandonado (só com aceite; SQL 56b): roda antes e com proteção própria (22/12), para que a falta do SQL 55b ou um erro
    // no lembrete de pedido não pago nunca a impeça; e falha aqui nunca derruba os lembretes.
    const carts = await runCartRecovery(run, { send: (mail) => sendEmail(mail), siteUrl: getSiteUrl() }).catch((error) => {
      console.error("[cron/remind-unpaid-orders] sacola", error instanceof Error ? error.message : error);
      return null;
    });

    const [column] = await run(`SELECT 1 AS ok FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'payment_reminder_sent_at'`);

    // Sem a coluna do SQL 55b: nada de pedido não pago (nunca envia sem poder registrar o envio), mas a sacola acima já rodou.
    if (!column) {
      console.log("[cron/remind-unpaid-orders] sem SQL 55b", carts, partners);

      return NextResponse.json({ ok: true, paymentReminders: "Aplique o SQL 55b (coluna payment_reminder_sent_at) antes.", carts, partners });
    }

    const summary = await runPaymentReminders(run, { send: (mail) => sendEmail(mail), siteUrl: getSiteUrl() });
    // Oferta de 2 dias: falha aqui nunca derruba os lembretes.
    const recovery = await runRecoveryOffers(run, { send: (mail) => sendEmail(mail), siteUrl: getSiteUrl() }).catch((error) => {
      console.error("[cron/remind-unpaid-orders] oferta", error instanceof Error ? error.message : error);
      return null;
    });

    // B2B não pago (item 41): preço cheio, botão para o link de pagamento; desligado até ligar em /admin/recuperacao.
    const b2b = await runB2BUnpaidReminders(run, {
      send: (mail) => sendEmail(mail),
      payUrlFor: async (candidate) => {
        const link = await readActiveOfferLink(candidate.offerId, { clientName: candidate.name || "cliente", clientPhone: null, responsibleName: "Bio Florais" });
        const token = link ? link.path.split("/").filter(Boolean).pop() : null;

        return token ? b2bPayLinkUrl(getSiteUrl(), candidate.orderId, token) : null;
      },
    }).catch((error) => {
      console.error("[cron/remind-unpaid-orders] b2b", error instanceof Error ? error.message : error);
      return null;
    });

    console.log("[cron/remind-unpaid-orders]", summary, recovery, carts, b2b, partners);

    return NextResponse.json({ ok: true, ...summary, recovery, carts, b2b, partners });
  } catch (error) {
    console.error("[cron/remind-unpaid-orders] falha", error instanceof Error ? error.message : error);

    return NextResponse.json({ error: "Falha ao enviar os lembretes." }, { status: 500 });
  }
}
