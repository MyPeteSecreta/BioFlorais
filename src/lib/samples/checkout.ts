/**
 * Compra de amostras da criadora: regra das rotas /api/amostras-criadora/* (as rotas só leem o cookie e respondem).
 * Nada do navegador vale como preço, limite ou frete: tudo é recalculado aqui. Academia fora do ar = bloqueia.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import { isB2BInstallmentCountValid } from "@/lib/b2b/pricing";
import { b2bProductLabel } from "@/lib/b2b/product-label";
import { SHOWCASE_PENDING_HOLD_MINUTES } from "@/lib/b2b/showcase";
import { isValidCpf } from "@/lib/checkout/document";
import { contraAbusoOn } from "@/lib/partners/contra-abuso";
import { checkSamplePass, sampleRefusalMessage, useSamplePass } from "@/lib/partners/samples-api";
import { checkAddressReview, REVIEW_MESSAGE } from "@/lib/samples/address-review";
import { createSampleOrder, type TxRunner } from "@/lib/samples/create-order";
import { computeSampleQuote } from "@/lib/samples/quote";
import { createSampleSession, readSampleSession } from "@/lib/samples/session";
import { loadSampleState } from "@/lib/samples/state";

export type SampleReply = { status: number; body: Record<string, unknown>; session?: string };

const fail = (error: string, status = 400): SampleReply => ({ status, body: { error } });
const text = (value: unknown, max = 120) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const digits = (value: unknown) => String(value ?? "").replace(/\D/g, "");

const EXPIRED = "Seu acesso venceu. Volte à Academia e clique de novo em comprar amostras.";
const ACADEMY_DOWN = "Não foi possível conferir seu cadastro na Academia agora. Tente de novo em alguns minutos.";
const CLOSED = "A compra de amostras está fechada no momento.";

/** Gasta o passe. Só por POST, com o clique da criadora: a prévia de link do WhatsApp abre a página e não pode gastá-lo. */
export async function enterSamples(code: unknown, spend = useSamplePass): Promise<SampleReply> {
  const passe = text(code, 200);
  if (!passe) return fail(sampleRefusalMessage("passe_invalido"));

  const pass = await spend(passe).catch((error) => {
    console.error("[amostras] passe não conferido", error instanceof Error ? error.message : error);
    return null;
  });
  if (!pass) return fail(ACADEMY_DOWN, 503);
  if (!pass.ok) return { status: 403, body: { error: sampleRefusalMessage(pass.reason), reason: pass.reason } };

  return {
    status: 200,
    body: { ok: true },
    session: createSampleSession({ passId: pass.passId, partnerId: pass.partnerId, salesRuleOk: pass.salesRuleOk }),
  };
}

type QuoteDeps = Parameters<typeof computeSampleQuote>[3];

export async function quoteSamples(run: SqlRunner, cookie: string | undefined, body: Record<string, unknown>, deps?: QuoteDeps): Promise<SampleReply> {
  const session = readSampleSession(cookie);
  if (!session) return fail(EXPIRED, 401);

  const cpf = digits(body.cpf);
  const state = await loadSampleState(run, { ...session, cpf: isValidCpf(cpf) ? cpf : null });
  if (!state) return fail(CLOSED, 403);

  const result = await computeSampleQuote(run, state, body, deps);
  return result.ok ? { status: 200, body: { quote: result.quote } } : fail(result.error, result.status);
}

export async function orderSamples(
  run: SqlRunner,
  tx: TxRunner,
  cookie: string | undefined,
  body: Record<string, unknown>,
  deps: { check?: typeof checkSamplePass; quote?: QuoteDeps } = {}
): Promise<SampleReply> {
  const session = readSampleSession(cookie);
  if (!session) return fail(EXPIRED, 401);

  const rawBuyer = (body.buyer ?? {}) as Record<string, unknown>;
  const buyer = { name: text(rawBuyer.name), email: text(rawBuyer.email).toLowerCase(), phone: digits(rawBuyer.phone), cpf: digits(rawBuyer.cpf) };
  if (!/\S{2,}\s+\S+/.test(buyer.name)) return fail("Informe seu nome completo.");
  if (!isValidCpf(buyer.cpf)) return fail("CPF inválido. Confira os números.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email)) return fail("Informe um e-mail válido.");
  if (buyer.phone.length < 10 || buyer.phone.length > 11) return fail("Informe o WhatsApp com DDD.");

  const rawAddress = (body.address ?? {}) as Record<string, unknown>;
  const address = {
    cep: digits(rawAddress.cep),
    street: text(rawAddress.street),
    number: text(rawAddress.number, 20),
    complement: text(rawAddress.complement) || null,
    district: text(rawAddress.district),
    city: text(rawAddress.city),
    state: text(rawAddress.state, 2).toUpperCase(),
  };
  if (address.cep.length !== 8 || !address.street || !address.number || !address.district || !address.city || address.state.length !== 2) {
    return fail("Preencha corretamente o endereço de entrega.");
  }

  const paymentMethod = body.paymentMethod === "pix" || body.paymentMethod === "card" ? body.paymentMethod : null;
  if (!paymentMethod) return fail("Escolha Pix ou cartão.");
  const serviceName = text((body.shipping as Record<string, unknown> | undefined)?.serviceName);
  if (!serviceName) return fail("Escolha a opção de entrega antes de continuar.");

  // Conferido de novo na Academia a cada pedido. Sem resposta, não vende.
  const pass = await (deps.check ?? checkSamplePass)(session.passId).catch((error) => {
    console.error("[amostras] cadastro não conferido", error instanceof Error ? error.message : error);
    return null;
  });
  if (!pass) return fail(ACADEMY_DOWN, 503);
  if (!pass.ok) return fail(sampleRefusalMessage(pass.reason), 403);
  if (pass.partnerId !== session.partnerId) return fail(EXPIRED, 403);

  // E-mail e celular só contam com ACADEMIA_CONTRA_ABUSO=1 (state.ts ignora sem a chave).
  const state = await loadSampleState(run, { partnerId: pass.partnerId, salesRuleOk: pass.salesRuleOk, cpf: buyer.cpf, email: buyer.email, phone: buyer.phone });
  if (!state) return fail(CLOSED, 403);

  const result = await computeSampleQuote(run, state, { items: body.items, cep: address.cep, state: address.state }, deps.quote);
  if (!result.ok) return fail(result.error, result.status);

  const { quote } = result;
  const option = quote.options.find((item) => item.serviceName === serviceName);
  if (!option) return fail("A opção de frete escolhida não é mais válida. Calcule o frete de novo.", 409);
  // O frete pode mudar entre a tela e o pedido: a criadora nunca paga um total que não viu.
  if (Number(body.totalCents) !== option.totalCents) return fail("O valor mudou. Calcule o frete de novo e confira o total.", 409);

  const installments = paymentMethod === "pix" ? 1 : Number(body.installments ?? 1);
  if (!isB2BInstallmentCountValid(option.totalCents, installments)) return fail("Número de parcelas inválido para este valor.");

  // ACA-3064 (só com a chave): mesmo endereço de outra criadora com CPF diferente. Nunca recusa: fica para a equipe (202).
  const twoValidProfiles = pass.twoValidProfiles === true;
  if (contraAbusoOn()) {
    const review = await checkAddressReview(run, { partnerId: pass.partnerId, cpf: buyer.cpf, cep: address.cep, number: address.number, twoValidProfiles });
    if (review === "pendente") return { status: 202, body: { pending: true, message: REVIEW_MESSAGE } };
  }

  const orderId = await createSampleOrder(tx, {
    passId: pass.passId,
    partnerId: pass.partnerId,
    seenOrders: state.seenOrders,
    buyer,
    address: { ...address, state: quote.state },
    lines: quote.lines.map((line) => {
      const product = state.catalog.get(line.productId)!.product;
      return { productId: line.productId, qty: line.qty, unitPriceCents: line.unitPriceCents, name: b2bProductLabel(product).full };
    }),
    subtotalCents: quote.subtotalCents,
    shipping: { serviceName: option.serviceName, priceCents: option.priceCents },
    paymentMethod,
    installments,
    twoValidProfiles,
  });
  if (!orderId) return fail("Outro pedido seu acabou de entrar. Atualize a página e confira o que ainda pode pedir.", 409);

  const order: PendingSampleOrder = {
    id: orderId,
    paymentMethod,
    totalCents: option.totalCents,
    payerEmail: buyer.email,
    payUntil: new Date(Date.now() + SHOWCASE_PENDING_HOLD_MINUTES * 60_000).toISOString(),
  };
  return { status: 200, body: { success: true, order } };
}

export type PendingSampleOrder = { id: string; paymentMethod: "pix" | "card"; totalCents: number; payerEmail: string; payUntil: string };

/** Pedido ainda dentro do prazo: se a criadora fechar ou atualizar a página, volta direto ao pagamento. */
export async function loadPendingSampleOrder(run: SqlRunner, partnerId: string): Promise<PendingSampleOrder | null> {
  const [row] = await run(
    `SELECT o.id, o.payment_method, o.total_cents, c.email,
            to_char((s.created_at + $2::int * interval '1 minute') AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') || 'Z' AS pay_until
       FROM creator_sample_orders s JOIN orders o ON o.id = s.order_id JOIN customers c ON c.id = o.customer_id
      WHERE s.partner_id = $1 AND s.cancelled_at IS NULL AND o.status = 'pending'
        AND s.created_at > now() - $2::int * interval '1 minute'
      ORDER BY s.created_at DESC LIMIT 1`,
    [partnerId, SHOWCASE_PENDING_HOLD_MINUTES]
  );
  return row
    ? {
        id: String(row.id),
        paymentMethod: row.payment_method === "card" ? "card" : "pix",
        totalCents: Number(row.total_cents),
        payerEmail: String(row.email ?? ""),
        payUntil: String(row.pay_until),
      }
    : null;
}
