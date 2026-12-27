"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CARD_FORM_TIMEOUT_MESSAGE, CARD_FORM_TIMEOUT_MS } from "@/lib/payments/checkout-timeouts";
import { CARD_FORM_FAILED_MESSAGE, cardFormCause, isCriticalFormError, nonCriticalFormMessage, type CARD_SCREEN_STEPS } from "@/lib/payments/card-steps";
import {
  CardPayment,
  initMercadoPago,
} from "@mercadopago/sdk-react";

type Props = {
  orderId: string;
  amountCents: number;
  payerEmail: string;
  onStatusChange?: (status: string) => void;
};

type BrickData = {
  token?: string;
  payment_method_id?: string;
  installments?: number;
  payer?: {
    email?: string;
  };
};

const B2C_MIN_INSTALLMENT_CENTS = 5000;
const B2C_MAX_INSTALLMENTS = 3;

let initializedPublicKey: string | null = null;

/** Script de segurança do Mercado Pago: gera a identificação do aparelho (window.MP_DEVICE_SESSION_ID) usada no antifraude. */
export const MP_SECURITY_SCRIPT_URL = "https://www.mercadopago.com/v2/security.js";

function loadMercadoPagoSecurityScript() {
  if (document.getElementById("mp-security-js")) return;

  const script = document.createElement("script");
  script.id = "mp-security-js";
  script.src = MP_SECURITY_SCRIPT_URL;
  script.async = true;
  script.setAttribute("view", "checkout");
  document.head.appendChild(script);
}

function deviceSessionId(): string | undefined {
  const value = (window as unknown as { MP_DEVICE_SESSION_ID?: unknown }).MP_DEVICE_SESSION_ID;

  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/** Anota o passo no pedido (só o nome do passo e um código da lista). Nunca atrapalha o pagamento. */
function sendCardStep(orderId: string, step: (typeof CARD_SCREEN_STEPS)[number], code?: string) {
  void fetch("/api/payments/mercadopago/card/step", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    body: JSON.stringify({ orderId, step, code, device: window.innerWidth < 768 ? "celular" : "computador" }),
  }).catch(() => undefined);
}

function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function getB2CMaxInstallments(
  amountCents: number
) {
  if (amountCents <= 0) {
    return 1;
  }

  return Math.max(
    1,
    Math.min(
      B2C_MAX_INSTALLMENTS,
      Math.floor(
        amountCents /
          B2C_MIN_INSTALLMENT_CENTS
      )
    )
  );
}

export default function MercadoPagoCardPayment({
  orderId,
  amountCents,
  payerEmail,
  onStatusChange,
}: Props) {
  const [error, setError] = useState("");
  // 07/12 (#C22E9091): o quadro do MP não chama onError se o script dele não carrega (bloqueador/antivírus/rede): sem onReady em 15 s, avisa.
  const [formReady, setFormReady] = useState(false);
  const [formTimedOut, setFormTimedOut] = useState(false);
  const [processing, setProcessing] =
    useState(false);

  const publicKey =
    process.env
      .NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY
      ?.trim() ?? "";

  // Identificação do aparelho para o antifraude do MP (aprovado pelo Luis em 09/11): só na tela de pagamento com cartão.
  useEffect(() => {
    loadMercadoPagoSecurityScript();
  }, []);

  useEffect(() => {
    if (
      !publicKey ||
      initializedPublicKey === publicKey
    ) {
      return;
    }

    initMercadoPago(publicKey, {
      locale: "pt-BR",
    });

    initializedPublicKey = publicKey;
  }, [publicKey]);

  useEffect(() => {
    if (!publicKey || formReady) return;

    const timer = window.setTimeout(() => setFormTimedOut(true), CARD_FORM_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [publicKey, formReady]);

  useEffect(() => {
    if (publicKey) sendCardStep(orderId, "opened");
  }, [publicKey, orderId]);

  useEffect(() => {
    if (formTimedOut) sendCardStep(orderId, "timeout");
  }, [formTimedOut, orderId]);

  const amount = useMemo(
    () => amountCents / 100,
    [amountCents]
  );

  const maxInstallments = useMemo(
    () =>
      getB2CMaxInstallments(
        amountCents
      ),
    [amountCents]
  );


  // BIO_INSTALLMENT_SELECTOR_V2
  // BIO_WIDE_CARD_PAYMENT_V1
  const [selectedInstallments, setSelectedInstallments] =
    useState(1);

  useEffect(() => {
    if (selectedInstallments > maxInstallments) {
      setSelectedInstallments(maxInstallments);
    }
  }, [maxInstallments, selectedInstallments]);

  const installmentOptions = useMemo(
    () =>
      [1, 2, 3].map((installments) => {
        const enabled =
          installments <= maxInstallments;

        return {
          installments,
          enabled,
          installmentCents: Math.ceil(
            amountCents / installments
          ),
          missingCents: Math.max(
            0,
            installments *
              B2C_MIN_INSTALLMENT_CENTS -
              amountCents
          ),
        };
      }),
    [amountCents, maxInstallments]
  );

  // BIO_CARD_STABLE_BRICK_V1 (27/12, TEC-2701): o CardPayment do Mercado Pago DESMONTA e recria o formulário quando qualquer destas
  // propriedades muda de referência. Escritas direto no JSX, mudavam a cada atualização da tela: tocar numa parcela, um aviso ou uma
  // recusa apagavam o que a cliente já tinha digitado. Aqui são fixas; a versão atual da função é lida pela ref.
  const initialization = useMemo(() => ({ amount, payer: { email: payerEmail } }), [amount, payerEmail]);
  const customization = useMemo(() => ({ paymentMethods: { minInstallments: 1, maxInstallments } }), [maxInstallments]);

  const submitCard = async (data: BrickData) => {
    setError("");
    setProcessing(true);

    try {
      if (!data.token || !data.payment_method_id || !data.installments) {
        throw new Error("Não foi possível validar os dados do cartão.");
      }

      if (data.installments < 1 || data.installments > maxInstallments) {
        throw new Error("Parcelamento inválido para o valor deste pedido.");
      }

      sendCardStep(orderId, "submitted");

      const response = await fetch("/api/payments/mercadopago/card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          cardToken: data.token,
          paymentMethodId: data.payment_method_id,
          installments: data.installments,
          payerEmail: data.payer?.email || payerEmail,
          idempotencyKey: crypto.randomUUID(),
          deviceSessionId: deviceSessionId(),
        }),
      }).catch((networkError: unknown) => {
        sendCardStep(orderId, "no_answer");
        throw networkError;
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.error || "Não foi possível processar o cartão.");
      }

      onStatusChange?.(result?.payment?.status ?? "pending");

      return result;
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível processar o cartão.");
      throw submitError;
    } finally {
      setProcessing(false);
    }
  };

  const submitRef = useRef(submitCard);

  useEffect(() => {
    submitRef.current = submitCard;
  });

  const onSubmit = useCallback((formData: unknown) => submitRef.current(formData as BrickData), []);

  const onReady = useCallback(() => {
    setFormReady(true);
    setFormTimedOut(false);
    setError("");
    sendCardStep(orderId, "ready");
  }, [orderId]);

  // Só o fato de ter começado a digitar: os primeiros números do cartão NÃO são lidos nem enviados.
  const typingSent = useRef(false);
  const onBinChange = useCallback(() => {
    if (typingSent.current) return;
    typingSent.current = true;
    sendCardStep(orderId, "typing");
  }, [orderId]);

  const onError = useCallback((brickError: unknown) => {
    const cause = cardFormCause(brickError);
    const critical = isCriticalFormError(brickError);

    console.error("[mercadopago/card-brick]", cause);
    sendCardStep(orderId, "form_error", cause);

    // Erro que não derruba o formulário (ex.: bandeira ainda não reconhecida) não pode dizer que ele "não carregou".
    const message = critical ? CARD_FORM_FAILED_MESSAGE : nonCriticalFormMessage(cause);
    if (message) {
      setProcessing(false);
      setError(message);
    }
  }, [orderId]);

  const installmentText =
    "Escolha abaixo a quantidade de parcelas.";

  if (!publicKey) {
    return (
      <div className="rounded-2xl border border-amber-900/10 bg-white p-5 text-sm text-[#26352c]/70 shadow-sm">
        Pagamento com cartão temporariamente indisponível.
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#26352c]/10 bg-white shadow-[0_18px_50px_rgba(38,53,44,0.08)]">
      <header className="border-b border-[#26352c]/10 bg-[#f7f4ed] px-5 py-5 sm:px-6">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8b7445]">
              Pagamento seguro
            </p>

            <h3 className="mt-1 text-lg font-semibold text-[#26352c]">
              Cartão de crédito
            </h3>

            <p className="mt-1 text-sm text-[#26352c]/65">
              {installmentText}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-xs text-[#26352c]/55">
              Total do pedido
            </p>

            <p className="text-xl font-semibold text-[#26352c]">
              {formatBRL(amountCents)}
            </p>
          </div>
        </div>
      </header>

      <div className="px-4 py-5 sm:px-6 sm:py-6">
        <div className="mb-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#26352c]">
                Escolha o parcelamento
              </p>
              <p className="mt-1 text-xs text-[#26352c]/55">
                Parcela mínima de R$ 50,00 • máximo de 3x
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {installmentOptions.map((option) => {
              const selected =
                selectedInstallments === option.installments;

              return (
                <button
                  key={option.installments}
                  type="button"
                  disabled={!option.enabled || processing}
                  onClick={() => {
                    if (!option.enabled) return;
                    setError("");
                    setSelectedInstallments(option.installments);
                  }}
                  aria-pressed={selected}
                  className={[
                    "min-w-0 rounded-xl border px-3 py-3 text-center transition",
                    option.enabled
                      ? "cursor-pointer"
                      : "cursor-not-allowed bg-[#f7f4ed]/60 opacity-45",
                    selected
                      ? "border-[#8b7445] bg-[#faf8f3] shadow-sm"
                      : "border-[#26352c]/10 bg-white",
                  ].join(" ")}
                >
                  <span className="block text-base font-semibold text-[#26352c]">
                    {option.installments}x
                  </span>

                  <span className="mt-1 block whitespace-nowrap text-xs text-[#26352c]/70">
                    {formatBRL(option.installmentCents)}
                  </span>
                </button>
              );
            })}
          </div>

          {installmentOptions
            .filter((option) => !option.enabled)
            .map((option) => (
              <p
                key={`unlock-${option.installments}`}
                className="mt-2 text-xs leading-5 text-[#8b7445]"
              >
                Faltam{" "}
                <strong>
                  {formatBRL(option.missingCents)}
                </strong>{" "}
                no pedido para liberar {option.installments}x.
              </p>
            ))}
        </div>
        <div className="mb-5 flex gap-3 rounded-2xl border border-[#8b7445]/15 bg-[#faf8f3] p-4">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#8b7445] shadow-sm"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect
                x="5"
                y="10"
                width="14"
                height="10"
                rx="2"
              />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </div>

          <div>
            <p className="text-sm font-medium text-[#26352c]">
              Ambiente seguro
            </p>

            <p className="mt-0.5 text-xs leading-5 text-[#26352c]/60">
              Seus dados de cartão são processados com segurança
              pelo Mercado Pago. A Bio Florais não armazena o
              número completo do cartão nem o código de segurança.
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-red-900/10 bg-red-50 p-4 text-sm text-red-900"
          >
            {error}
          </div>
        ) : null}

        {formTimedOut && !formReady ? (
          <div
            role="alert"
            data-testid="cartao-nao-carregou"
            className="mb-5 rounded-2xl border border-amber-900/15 bg-amber-50 p-4 text-sm font-medium text-amber-950"
          >
            {CARD_FORM_TIMEOUT_MESSAGE}
          </div>
        ) : null}

        {processing ? (
          <div className="mb-5 rounded-2xl border border-[#26352c]/10 bg-[#f7f4ed] p-4 text-sm text-[#26352c]/75">
            Processando seu pagamento com segurança. Não feche esta página.
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#26352c]/10 bg-white p-3 sm:p-4">
          <CardPayment
            initialization={initialization}
            customization={customization}
            onSubmit={onSubmit}
            onReady={onReady}
            onBinChange={onBinChange}
            onError={onError}
          />
        </div>

        <p className="mt-4 text-center text-xs leading-5 text-[#26352c]/50">
          Compra protegida • Processamento seguro pelo Mercado Pago
        </p>
      </div>
    </section>
  );
}
