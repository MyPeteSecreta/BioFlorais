"use client";

import TrackOrderCard from "@/components/TrackOrderCard";
import FotoLeve from "@/components/ui/FotoLeve";
import AdsPurchaseTag from "@/components/consent/AdsPurchaseTag";
import { hasMarketingConsent } from "@/lib/consent";
import { cartItemDisplay } from "@/lib/cart-display";
import { useCartImages } from "@/lib/cart-images";

import MercadoPagoCardPayment from "@/components/payments/MercadoPagoCardPayment";

import Link from "next/link";
import CheckoutBenefitsBar from "@/components/checkout/CheckoutBenefitsBar";
import CartShippingSuggestions from "@/components/cart/CartShippingSuggestions";
import CheckoutTopStrip from "@/components/checkout/CheckoutTopStrip";
import { computeB2CShipping, freeShippingBaseCents as freeShippingBaseOf, ufFromCep } from "@/lib/checkout/shipping-b2c";
import { findComboV42 } from "@/lib/commerce/combos-v42";
import { biggerComboFor } from "@/lib/commerce/combo-upsell";
import { getProduct } from "@/lib/catalog/bio-products";
import { comboV42Label } from "@/lib/commerce/combo-label";
import { COMBO_COUPON_FIXED_TEXT } from "@/lib/commerce/combo-vs-coupon";
import { chooseCouponMessage, couponSwapMessage, decideSingleCouponForScreen, linkCouponAllowed, ONE_COUPON_HELP_TEXT, singleCouponMessage } from "@/lib/commerce/single-coupon";
import { trackCheckoutStep, trackEvent, type CheckoutStep } from "@/lib/analytics-events";
import CartLoadingSkeleton from "@/components/cart/CartLoadingSkeleton";
import CartReminderOptIn from "@/components/cart/CartReminderOptIn";
import PurchaseMeasurement from "@/components/measurement/PurchaseMeasurement";
import { useGoogleEventOnce } from "@/components/measurement/useGoogleEventOnce";
import { googleBeginCheckoutEvent, metaInitiateCheckoutEvent } from "@/lib/measurement";
import { trackMetaWithServer } from "@/lib/measurement-client";
import { funnelStep } from "@/lib/funnel-client";
import { creatorCouponBaseCents, decideCampaignCoupons } from "@/lib/campaign/esquenta-black";
import { marcarEtapa } from "@/lib/checkout/marcar-etapa";
import PixPayBox from "@/components/payments/PixPayBox";
import { documentError } from "@/lib/checkout/document";
import { B2C_FREE_SHIPPING_THRESHOLD_CENTS, B2C_PIX_DISCOUNT_PERCENT, B2C_SHIPPING_SUBSIDY_PERCENT, buildCheckoutBenefits, buildCheckoutTopStrip, pixDiscountCents } from "@/lib/checkout/benefits";
import { clearGpt10, readGpt10, removeGpt10, shouldAutoApplyGpt10 } from "@/lib/campaign/gpt10";
import { clearCreatorLink, markCreatorLinkRemoved, readCreatorLink, shouldAutoApplyCreatorLink } from "@/lib/partners/creator-link";
import { isStoreCreditCode, splitStoreCredit } from "@/lib/checkout/store-credit-math";
import { COMPLEMENT_HELP, ORDER_NOTE_MAX, validateComplement, validateOrderNote } from "@/lib/order-note";
import {
  ORDER_NO_ANSWER_MESSAGE,
  ORDER_SCREEN_TIMEOUT_MS,
  PIX_SCREEN_TIMEOUT_MS,
  PIX_TIMEOUT_MESSAGE,
  SHIPPING_NO_ANSWER_MESSAGE,
  SHIPPING_SCREEN_TIMEOUT_MS,
  fetchWithTimeout,
  isTimeoutError,
  readJsonSafe,
  requestErrorMessage,
} from "@/lib/payments/checkout-timeouts";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useCart,
} from "@/components/cart/CartProvider";

interface QuoteItem {
  productSlug: string;
  name: string;
  qty: number;
  unitPriceCents: number;
  /** Preço do site; difere do unitPriceCents só no Esquenta/Black. */
  sitePriceCents?: number;
}

interface OfferBreakdown {
  code?: string;
  label?: string;
  discountCents: number;
}

interface ShippingOption {
  serviceName: string;
  priceCents: number;
  etaDays: number;
}

interface AppliedCoupon {
  code: string;
  discountType: string;
  discountValue: number;
  discountCents: number;
  couponType: "normal" | "partner";
  partnerId: string | null;
  commissionPercent: number | null;
}
interface Quote {
  items: QuoteItem[];
  grossSubtotalCents: number;
  /** Combos V4.2: frete econômico grátis próprio e cupom que não soma. */
  comboFreeShipping?: boolean;
  comboNoCoupon?: boolean;
  offerDiscountCents: number;
  promotionDiscountCents: number;
  couponDiscountCents: number;
  creditUsedCents: number;
  shippingOriginalCents: number;
  shippingSubsidyCents: number;
  freeShippingDiscountCents: number;
  totalCents: number;
  /** Total dos produtos SEM a campanha (base dos cupons e do frete grátis, como no servidor). */
  siteTotalCents?: number;
  campaign?: { key: string; percent: number; priceLabel: string } | null;
  offerBreakdown: OfferBreakdown[];
  /** Cupom × combo (COM-011): a mesma sacola SEM os combos V4.2 (só vem com a chave ligada e combo na sacola). */
  couponScenario?: Pick<Quote, "offerDiscountCents" | "totalCents" | "siteTotalCents" | "offerBreakdown" | "comboFreeShipping" | "comboNoCoupon"> | null;
  /** Cupom único (COM-026): só vem com a chave ligada no servidor. */
  singleCoupon?: boolean;
}

/** Preço do site depois das ofertas, sem a campanha (só para perceber mudança na sacola e revalidar os cupons). */
const couponBaseOf = (quote: Quote) => quote.siteTotalCents ?? quote.totalCents;

/** Base do cupom comercial: o valor que o cliente vê (com o Esquenta/Black, quando houver): o comercial SOMA com a campanha. */
// Cupom único: com combo na sacola, a base é a dos produtos sem o combo, como no servidor.
const commercialBaseOf = (quote: Quote) => (quote.singleCoupon && quote.couponScenario ? quote.couponScenario.totalCents : quote.totalCents);

/**
 * Base do cupom da criadora (item 23, 08/12): preço já promocional depois do comercial, em cascata (a mesma função do servidor).
 * Cupom único: os cupons não somam, então o comercial não entra na base.
 */
const partnerBaseOf = (quote: Quote, commercial: AppliedCoupon | null | undefined) =>
  creatorCouponBaseCents(commercialBaseOf(quote), quote.singleCoupon ? null : commercial ?? null);

function formatDocument(value: string) {
  const digits =
    value
      .replace(/\D/g, "")
      .slice(0, 14);

  if (digits.length <= 11) {
    return digits
      .replace(
        /(\d{3})(\d)/,
        "$1.$2"
      )
      .replace(
        /(\d{3})(\d)/,
        "$1.$2"
      )
      .replace(
        /(\d{3})(\d{1,2})$/,
        "$1-$2"
      );
  }

  return digits
    .replace(
      /^(\d{2})(\d)/,
      "$1.$2"
    )
    .replace(
      /^(\d{2})\.(\d{3})(\d)/,
      "$1.$2.$3"
    )
    .replace(
      /\.(\d{3})(\d)/,
      ".$1/$2"
    )
    .replace(
      /(\d{4})(\d)/,
      "$1-$2"
    );
}
function formatMoney(cents: number) {
  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    }
  ).format(cents / 100);
}

export default function CheckoutPage() {
  const {
    items,
    offers,
    clearCart,
    hydrated,
    applyComboUpsell,
  } = useCart();
  const cartImages = useCartImages(items.map((item) => item.productSlug));
  const reminderItems = useMemo(() => items.map((item) => ({ productSlug: item.productSlug, qty: item.qty })), [items]);

  const [
    quote,
    setQuote,
  ] =
    useState<Quote | null>(null);

  // BIO_CHECKOUT_DRAFT_V3
  const [checkoutDraftRestored, setCheckoutDraftRestored] =
    useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<"pix" | "card">("pix");

  const [cardOrderTotalCents, setCardOrderTotalCents] =
    useState<number | null>(null);

  const [cardPayerEmail, setCardPayerEmail] =
    useState("");

  const [
    loading,
    setLoading,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState("");

  const [
    searchingCep,
    setSearchingCep,
  ] = useState(false);

  const [
    cepError,
    setCepError,
  ] = useState("");

  const [
    shippingOptions,
    setShippingOptions,
  ] = useState<ShippingOption[]>([]);

  const [
    selectedShipping,
    setSelectedShipping,
  ] = useState<ShippingOption | null>(null);

  const [
    loadingShipping,
    setLoadingShipping,
  ] = useState(false);

  const [
    shippingError,
    setShippingError,
  ] = useState("");

  const [
    calculatedCep,
    setCalculatedCep,
  ] = useState("");

  const [
    couponCode,
    setCouponCode,
  ] = useState("");

  const [
    partnerCouponCode,
    setPartnerCouponCode,
  ] = useState("");

  const [
    appliedCoupon,
    setAppliedCoupon,
  ] = useState<AppliedCoupon | null>(null);

  const [
    appliedPartnerCoupon,
    setAppliedPartnerCoupon,
  ] = useState<AppliedCoupon | null>(null);

  // Crédito +25% da Academia (código CRED…, 10/12): digitado no campo de cupom; não junta com cupom.
  const [
    appliedStoreCredit,
    setAppliedStoreCredit,
  ] = useState<{ code: string; valueCents: number } | null>(null);

  const [
    couponError,
    setCouponError,
  ] = useState("");

  const [
    partnerCouponError,
    setPartnerCouponError,
  ] = useState("");

  const [
    loadingCoupon,
    setLoadingCoupon,
  ] = useState(false);

  const [
    loadingPartnerCoupon,
    setLoadingPartnerCoupon,
  ] = useState(false);

  const [
    creatingOrder,
    setCreatingOrder,
  ] = useState(false);

  const [
    orderError,
    setOrderError,
  ] = useState("");

  // Cupom único: o servidor avisou um total diferente do da tela; tocar de novo confirma ESSE valor (só enquanto a tela não mudar).
  const [confirmedTotal, setConfirmedTotal] = useState<{ screenCents: number; serverCents: number } | null>(null);

  // Cupom único (COM-2703): vale o último que a cliente aplicou, com este aviso da troca.
  const [couponNotice, setCouponNotice] = useState("");
  // O estado de agora, para as validações que terminam depois de a cliente já ter mexido nos cupons.
  const couponsNow = useRef<{ commercial: string | null; partner: string | null; typed: boolean; storeCredit: boolean }>({
    commercial: null, partner: null, typed: false, storeCredit: false,
  });

  useEffect(() => {
    couponsNow.current = {
      commercial: appliedCoupon?.code ?? null,
      partner: appliedPartnerCoupon?.code ?? null,
      typed: couponCode.trim() !== "" || partnerCouponCode.trim() !== "",
      storeCredit: Boolean(appliedStoreCredit),
    };
  }, [appliedCoupon, appliedPartnerCoupon, couponCode, partnerCouponCode, appliedStoreCredit]);

  /** Cupom único: o cupom de um link só entra sozinho com a sacola sem nenhum cupom (aplicado ou digitado) nem saldo. */
  function linkCouponMayEnter(mine: "gpt10" | "creator"): boolean {
    try {
      const gpt10 = readGpt10(window.localStorage);
      const creator = readCreatorLink(window.localStorage);
      const gpt10At = gpt10 && shouldAutoApplyGpt10({ state: gpt10, hasCommercialCoupon: false, cartHasItems: true }) ? gpt10.at : null;
      const creatorAt = creator && !creator.removed ? creator.at : null;
      const own = mine === "gpt10" ? gpt10At : creatorAt;
      const now = couponsNow.current;

      return own !== null && linkCouponAllowed({
        mine: own,
        other: mine === "gpt10" ? creatorAt : gpt10At,
        applied: Boolean(now.commercial || now.partner),
        typed: now.typed,
        storeCredit: now.storeCredit,
      });
    } catch {
      return false;
    }
  }

  const [
    pendingOrderId,
    setPendingOrderId,
  ] = useState<string | null>(null);

  const [
    pendingOrderStatus,
    setPendingOrderStatus,
  ] = useState<string | null>(null);
  const [
    pixPayment,
    setPixPayment,
  ] = useState<{
    paymentId: string;
    status: string;
    expiresAt: string | null;
    qrCode: string;
    qrImageUrl: string | null;
  } | null>(null);

  const [
    loadingPix,
    setLoadingPix,
  ] = useState(false);

  const [
    pixError,
    setPixError,
  ] = useState("");

  const [
    pixRetryNonce,
    setPixRetryNonce,
  ] = useState(0);

  // Link "Retomar com desconto" (/retomar): ?cupom=VOLTA-… preenche o campo do cupom; a cliente confere e clica em Aplicar.
  useEffect(() => {
    try {
      const fromLink = new URLSearchParams(window.location.search).get("cupom");

      if (fromLink && /^VOLTA-[A-Z0-9]{6}$/.test(fromLink.toUpperCase())) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCouponCode(fromLink.toUpperCase());
      }
    } catch {
      // sem URL: nada
    }
  }, []);

  // BIO_CHECKOUT_DRAFT_RESTORE_V4
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | null = null;

    try {
      const raw = window.sessionStorage.getItem(
        "bio-checkout-draft"
      );

      if (!raw) {
        setCheckoutDraftRestored(true);
        return;
      }

      const draft = JSON.parse(raw) as {
        fields?: Record<string, string>;
        paymentMethod?: "pix" | "card";
        shippingOptions?: ShippingOption[];
        selectedShipping?: ShippingOption | null;
        calculatedCep?: string;
        appliedCoupon?: AppliedCoupon | null;
        appliedPartnerCoupon?: AppliedCoupon | null;
      };

      if (
        draft.paymentMethod === "pix" ||
        draft.paymentMethod === "card"
      ) {
        setPaymentMethod(draft.paymentMethod);
      }

      if (Array.isArray(draft.shippingOptions)) {
        setShippingOptions(draft.shippingOptions);
      }

      setSelectedShipping(
        draft.selectedShipping ?? null
      );

      if (typeof draft.calculatedCep === "string") {
        setCalculatedCep(draft.calculatedCep);
      }

      setAppliedCoupon(
        draft.appliedCoupon ?? null
      );

      setAppliedPartnerCoupon(
        draft.appliedPartnerCoupon ?? null
      );

      let attempts = 0;

      const restoreFields = () => {
        if (cancelled) {
          return;
        }

        const form = document.getElementById(
          "bio-checkout-form"
        ) as HTMLFormElement | null;

        if (!form) {
          attempts += 1;

          if (attempts < 40) {
            retryTimer = window.setTimeout(
              restoreFields,
              25
            );
            return;
          }

          setCheckoutDraftRestored(true);
          return;
        }

        if (draft.fields) {
          for (
            const [name, value] of
            Object.entries(draft.fields)
          ) {
            const element =
              form.elements.namedItem(name);

            if (
              element instanceof HTMLInputElement ||
              element instanceof HTMLTextAreaElement ||
              element instanceof HTMLSelectElement
            ) {
              element.value = value ?? "";
            }
          }
        }

        setCheckoutDraftRestored(true);
      };

      restoreFields();
    } catch {
      window.sessionStorage.removeItem(
        "bio-checkout-draft"
      );
      setCheckoutDraftRestored(true);
    }

    return () => {
      cancelled = true;

      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
    };
  }, []);
  // BIO_PENDING_CART_SNAPSHOT
  const [pendingCartRequestKey, setPendingCartRequestKey] =
    useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(
        "bio-payment-pending"
      );

      if (!stored) {
        return;
      }

      const parsed = JSON.parse(stored) as {
        orderId?: string;
        paymentMethod?: "pix" | "card";
        cardOrderTotalCents?: number;
        cardPayerEmail?: string;
        cartRequestKey?: string;
      };

      if (parsed.orderId) {
        setPendingOrderId(parsed.orderId);
      }

      if (
        typeof parsed.cartRequestKey === "string" &&
        parsed.cartRequestKey
      ) {
        setPendingCartRequestKey(parsed.cartRequestKey);
      }

      if (
        parsed.paymentMethod === "pix" ||
        parsed.paymentMethod === "card"
      ) {
        setPaymentMethod(parsed.paymentMethod);
      }

      if (
        parsed.paymentMethod === "card" &&
        Number.isFinite(parsed.cardOrderTotalCents) &&
        Number(parsed.cardOrderTotalCents) > 0 &&
        typeof parsed.cardPayerEmail === "string" &&
        parsed.cardPayerEmail.trim()
      ) {
        setCardOrderTotalCents(
          Number(parsed.cardOrderTotalCents)
        );
        setCardPayerEmail(
          parsed.cardPayerEmail.trim()
        );
      }
    } catch {
      window.sessionStorage.removeItem(
        "bio-payment-pending"
      );
    }
  }, []);
  // BIO_LEGACY_CARD_PENDING_GUARD
  useEffect(() => {
    if (
      !pendingOrderId ||
      paymentMethod !== "card" ||
      pendingOrderStatus === "paid" ||
      pendingCartRequestKey
    ) {
      return;
    }

    // Pending de cartão anterior ao snapshot do carrinho:
    // não reutilizar contra a compra atual.
    window.sessionStorage.removeItem(
      "bio-payment-pending"
    );

    setPendingOrderId(null);
    setPendingOrderStatus(null);
    setCardOrderTotalCents(null);
    setCardPayerEmail("");
    setOrderError("");
  }, [
    pendingOrderId,
    pendingOrderStatus,
    paymentMethod,
    pendingCartRequestKey,
  ]);

  useEffect(() => {
    if (!pendingOrderId) {
      return;
    }

    let cancelled = false;

    async function checkOrderStatus() {
      try {
        const response = await fetch(
          `/api/orders/${pendingOrderId}/status`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as {
          status?: string;
          paid?: boolean;
        };

        if (cancelled) {
          return;
        }

        if (data.status) {
          setPendingOrderStatus(data.status);
        }

        if (data.paid) {
          setPendingOrderStatus("paid");

                    // BIO_PAID_CHECKOUT_RELEASE_V4
          window.sessionStorage.removeItem("bio-payment-pending");
          window.sessionStorage.removeItem("bio-checkout-draft");
          clearCart();
          setPendingCartRequestKey(null);
          setCardOrderTotalCents(null);
          setCardPayerEmail("");
          setPixPayment(null);
          setOrderError("");
          
        }
      } catch {
        // Falha temporária de consulta não altera o pedido.
      }
    }

    void checkOrderStatus();

    // Não consulta para sempre: aba esquecida aberta continuava chamando o status (1x/min em segundo plano).
    // O Pix vale 30 min; depois disso a tela para de consultar (o webhook e a página de acompanhamento seguem valendo).
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      if (Date.now() - startedAt > 35 * 60 * 1000) {
        window.clearInterval(interval);
        return;
      }

      void checkOrderStatus();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [pendingOrderId, clearCart]);
  useEffect(() => {
    if (
      !pendingOrderId ||
      paymentMethod !== "pix" ||
      pendingOrderStatus === "paid"
    ) {
      return;
    }

    let cancelled = false;
    // 07/12: a tela espera no máximo 25 s pelo Pix (checkout-timeouts.ts) e cancela se sair do Pix.
    const pixAbort = new AbortController();

    async function loadPixPayment() {
      setLoadingPix(true);
      setPixError("");

      try {
        /*
         * TEMPORÁRIO (30/09): conta Lunium bloqueada. Enquanto
         * NEXT_PUBLIC_PIX_PROVIDER não for "lunium", o Pix sai pelo
         * Mercado Pago (mesma conta/token do cartão). Para voltar à
         * Lunium: NEXT_PUBLIC_PIX_PROVIDER=lunium na Vercel + Redeploy.
         */
        const useMercadoPago =
          process.env.NEXT_PUBLIC_PIX_PROVIDER !== "lunium";

        const response = await fetchWithTimeout(
          useMercadoPago
            ? "/api/payments/mercadopago/pix"
            : "/api/payments/lunium/pix",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              orderId:
                pendingOrderId,
            }),
          },
          PIX_SCREEN_TIMEOUT_MS,
          pixAbort.signal
        );

        const rawData =
          await readJsonSafe<any>(response); // eslint-disable-line @typescript-eslint/no-explicit-any

        if (!response.ok || !rawData) {
          throw new Error(
            rawData?.error ??
              "Não foi possível gerar o Pix. Tente de novo em instantes."
          );
        }

        // Normaliza a resposta do Mercado Pago para o formato da Lunium.
        const data = useMercadoPago
          ? {
              paymentId:
                rawData?.mercadoPagoOrderId,
              status:
                rawData?.status,
              // Validade informada pela rota (Pix reaproveitado: a do Pix original); sem ela, 30 minutos.
              expiresAt:
                rawData?.expiresAt ??
                new Date(
                  Date.now() + 30 * 60 * 1000
                ).toISOString(),
              pix: {
                qrCode:
                  rawData?.pix?.qrCode,
                qrImageUrl: rawData?.pix
                  ?.qrCodeBase64
                  ? `data:image/png;base64,${rawData.pix.qrCodeBase64}`
                  : null,
              },
            }
          : rawData;

        if (
          !data?.paymentId ||
          !data?.pix?.qrCode
        ) {
          throw new Error(
            "A cobrança Pix foi criada sem os dados necessários."
          );
        }

        if (cancelled) {
          return;
        }

        marcarEtapa("pix_gerado", undefined, pendingOrderId ?? undefined);
        setPixPayment({
          paymentId:
            data.paymentId,

          status:
            data.status ??
            "pending",

          expiresAt:
            data.expiresAt ??
            null,

          qrCode:
            data.pix.qrCode,

          qrImageUrl:
            data.pix.qrImageUrl ??
            null,
        });
      } catch (error) {
        if (cancelled) {
          return;
        }

        marcarEtapa("erro_tecnico", isTimeoutError(error) || error instanceof TypeError ? "rede" : "pix_falhou", pendingOrderId ?? undefined);
        setPixError(
          isTimeoutError(error)
            ? PIX_TIMEOUT_MESSAGE
            : error instanceof Error
              ? error.message
              : "Não foi possível carregar o Pix."
        );
      } finally {
        if (!cancelled) {
          setLoadingPix(false);
        }
      }
    }

    void loadPixPayment();

    return () => {
      cancelled = true;
      pixAbort.abort();
    };
  }, [
    pendingOrderId,
    paymentMethod,
    pendingOrderStatus,
    pixRetryNonce,
  ]);
  // BIO_CARD_AUTO_SCROLL_V1
  useEffect(() => {
    if (
      !pendingOrderId ||
      paymentMethod !== "card" ||
      pendingOrderStatus === "paid" ||
      !cardOrderTotalCents ||
      !cardPayerEmail
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      document
        .getElementById("bio-card-payment-section")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 120);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    pendingOrderId,
    paymentMethod,
    pendingOrderStatus,
    cardOrderTotalCents,
    cardPayerEmail,
  ]);
  // Pix (12/12): no celular o Pix fica no resumo, no fim da página; sem rolar, a cliente não via o código.
  const pixWaiting = Boolean(pendingOrderId) && paymentMethod === "pix" && pendingOrderStatus !== "paid";

  useEffect(() => {
    if (!pixWaiting) return;

    const timer = window.setTimeout(() => {
      document.getElementById("bio-payment-pending-state")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);

    return () => window.clearTimeout(timer);
  }, [pixWaiting, pendingOrderId]);

  // BIO_CHECKOUT_DRAFT_SAVE_V3
  const saveCheckoutDraft = () => {
    try {
      const form = document.getElementById(
        "bio-checkout-form"
      ) as HTMLFormElement | null;

      const fields: Record<string, string> = {};

      if (form) {
        const data = new FormData(form);

        for (const [name, value] of data.entries()) {
          if (typeof value === "string") {
            fields[name] = value;
          }
        }
      }

      window.sessionStorage.setItem(
        "bio-checkout-draft",
        JSON.stringify({
          fields,
          paymentMethod,
          shippingOptions,
          selectedShipping,
          calculatedCep,
          appliedCoupon,
          appliedPartnerCoupon,
        })
      );
    } catch {
      // Storage nao pode bloquear o checkout.
    }
  };
  // BIO_CONTINUE_SHOPPING_CARD_V1
  // 07/12 (achado do pagamento B2C): pedido criado = forma travada (o pedido já tem Pix OU cartão, com totais diferentes).
  // Para pagar de outro jeito: "Trocar forma de pagamento" limpa a tentativa (como "Fazer nova tentativa") e escolhe a outra.
  const paymentLocked = Boolean(pendingOrderId);
  const switchPaymentMethod = () => {
    const next = paymentMethod === "pix" ? "card" : "pix";

    try {
      window.sessionStorage.removeItem("bio-payment-pending");
    } catch {
      // sessionStorage indisponivel nao pode bloquear a troca.
    }

    setPendingOrderId(null);
    setPendingOrderStatus(null);
    setPendingCartRequestKey(null);
    setCardOrderTotalCents(null);
    setCardPayerEmail("");
    setPixPayment(null);
    setPixError("");
    setOrderError("");
    setPaymentMethod(next);
  };
  const continueShoppingFromCard = () => {
    if (
      paymentMethod !== "card" ||
      pendingOrderStatus === "paid"
    ) {
      return;
    }

    try {
      window.sessionStorage.removeItem(
        "bio-payment-pending"
      );
    } catch {
      // sessionStorage indisponivel nao pode bloquear a navegacao.
    }

    setPendingOrderId(null);
    setPendingOrderStatus(null);
    setCardOrderTotalCents(null);
    setCardPayerEmail("");

    saveCheckoutDraft();

    // BIO_CONTINUE_SHOPPING_SAVE_DRAFT_V3
    window.location.href = "/carrinho";
  };
  const requestKey =
    useMemo(
      () =>
        JSON.stringify({
          items: items.map(
            (item) => ({
              productSlug:
                item.productSlug,
              qty:
                item.qty,
            })
          ),
          offers: offers.map(
            (offer) => ({
              code:
                offer.code,
              productSlugs:
                offer.productSlugs,
              qty:
                offer.qty,
            })
          ),
        }),
      [
        items,
        offers,
      ]
    );

  // BIO_CHECKOUT_DRAFT_AUTOSAVE_V3
  useEffect(() => {
    if (!checkoutDraftRestored) {
      return;
    }

    saveCheckoutDraft();
  }, [
    checkoutDraftRestored,
    paymentMethod,
    shippingOptions,
    selectedShipping,
    calculatedCep,
    appliedCoupon,
    appliedPartnerCoupon,
  ]);
  // BIO_PENDING_ORDER_CART_GUARD
  useEffect(() => {
    if (
      !pendingOrderId ||
      paymentMethod !== "card" ||
      pendingOrderStatus === "paid" ||
      !pendingCartRequestKey
    ) {
      return;
    }

    if (pendingCartRequestKey === requestKey) {
      return;
    }

    // Carrinho alterado: não reutilizar pedido antigo.
    window.sessionStorage.removeItem("bio-payment-pending");
    setPendingOrderId(null);
    setPendingOrderStatus(null);
    setPendingCartRequestKey(null);
    setCardOrderTotalCents(null);
    setCardPayerEmail("");
    setOrderError("");
  }, [
    pendingOrderId,
    pendingOrderStatus,
    paymentMethod,
    pendingCartRequestKey,
    requestKey,
  ]);

  useEffect(() => {
    if (items.length === 0) {
      setQuote(null);
      return;
    }

    let active = true;

    async function loadQuote() {
      setLoading(true);
      setError("");

      try {
        const response =
          await fetch(
            "/api/cart/quote",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body:
                requestKey,
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ??
              "Não foi possível calcular o pedido."
          );
        }

        if (active) {
          setQuote(
            data as Quote
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível calcular o pedido."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadQuote();

    return () => {
      active = false;
    };
  }, [
    items.length,
    requestKey,
  ]);

  // GPT10 automático (campanha ChatGPT, /para/*): aplicado uma vez quando há sacola, cotação e nenhum cupom comercial.
  // O servidor valida (SQL 50b); se o cupom não valer mais, o aviso aparece e o flag é limpo.
  // Os hooks ficam ANTES do retorno da sacola vazia: hook depois de um return condicional quebra o checkout (React #310).
  const gpt10Tried = useRef(false);

  // CPF/CNPJ com dígito verificador: aviso ao sair do campo e antes de enviar (o servidor confere de novo).
  const [documentFieldError, setDocumentFieldError] = useState("");

  useEffect(() => {
    if (gpt10Tried.current || items.length === 0 || !checkoutDraftRestored || !quote) return;

    // Cupom único: já há um cupom (qualquer um); o do link não entra, nem quando ela remover o que escolheu.
    if (quote.singleCoupon && (appliedCoupon || appliedPartnerCoupon)) {
      gpt10Tried.current = true;
      return;
    }

    if (appliedCoupon) return;

    let state = null;

    try {
      state = readGpt10(window.localStorage);
    } catch {
      state = null;
    }

    if (!shouldAutoApplyGpt10({ state, hasCommercialCoupon: false, cartHasItems: items.length > 0 })) return;
    if (quote.singleCoupon && !linkCouponMayEnter("gpt10")) return;

    gpt10Tried.current = true;

    void (async () => {
      try {
        const validation = await validateCommercialCoupon("GPT10", commercialBaseOf(quote));

        // A cliente aplicou ou digitou um cupom enquanto a validação rodava: o dela vale.
        if (quote.singleCoupon && !linkCouponMayEnter("gpt10")) return;

        resetPendingCardAttempt();
        setAppliedCoupon(validation);

        // Cupom de parceira/UGC já aplicado: recalcula sobre o valor depois do comercial (mesma regra de aplicar um cupom comercial).
        if (appliedPartnerCoupon && !quote.singleCoupon) {
          const partnerBaseCents = partnerBaseOf(quote, validation);

          setAppliedPartnerCoupon(await validatePartnerCouponUi(appliedPartnerCoupon.code, partnerBaseCents));
        }
      } catch (err) {
        try {
          clearGpt10(window.localStorage);
        } catch {
          // sem armazenamento
        }

        setCouponError(err instanceof Error ? `GPT10: ${err.message}` : "Não foi possível aplicar o GPT10.");
      }
    })();
    // validateCommercialCoupon/resetPendingCardAttempt são funções do próprio componente (estáveis para este uso).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutDraftRestored, quote, appliedCoupon, appliedPartnerCoupon, items.length]);

  // Link da criadora (?cupom=CODIGO, src/lib/partners/creator-link.ts): aplicado uma vez no campo de parceira, pela MESMA
  // validação do botão Aplicar. Nunca sobrepõe cupom de parceira aplicado ou digitado, nem saldo da Academia.
  // Inválido ou vencido: o código é esquecido em silêncio e a compra segue normal.
  const creatorLinkTried = useRef(false);

  useEffect(() => {
    if (creatorLinkTried.current || items.length === 0 || !checkoutDraftRestored || !quote) return;

    if (quote.singleCoupon) {
      if (appliedCoupon || appliedPartnerCoupon) {
        creatorLinkTried.current = true;
        return;
      }
      if (!linkCouponMayEnter("creator")) return;
    }

    let state = null;

    try {
      state = readCreatorLink(window.localStorage);
    } catch {
      state = null;
    }

    if (
      !shouldAutoApplyCreatorLink({
        state,
        cartHasItems: items.length > 0,
        hasPartnerCoupon: Boolean(appliedPartnerCoupon),
        partnerFieldTyped: partnerCouponCode.trim() !== "",
        hasStoreCredit: Boolean(appliedStoreCredit),
      }) ||
      !state
    ) {
      return;
    }

    creatorLinkTried.current = true;
    const code = state.code;

    void (async () => {
      try {
        const validation = await validatePartnerCouponUi(code, partnerBaseOf(quote, appliedCoupon));

        if (quote.singleCoupon && !linkCouponMayEnter("creator")) return;

        resetPendingCardAttempt();
        // A cliente pode ter aplicado ou digitado outro cupom de parceira enquanto a validação rodava: o dela vale.
        setAppliedPartnerCoupon((current) => current ?? validation);
      } catch {
        try {
          clearCreatorLink(window.localStorage);
        } catch {
          // sem armazenamento
        }
      }
    })();
    // validatePartnerCouponUi/resetPendingCardAttempt são funções do próprio componente (estáveis para este uso).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutDraftRestored, quote, appliedCoupon, appliedPartnerCoupon, appliedStoreCredit, items.length]);

  // Meta InitiateCheckout: uma vez ao abrir o checkout com sacola calculada (só com o pixel carregado e o aceite de marketing).
  const initiateCheckoutSent = useRef(false);

  useEffect(() => {
    if (initiateCheckoutSent.current || !quote || items.length === 0) return;

    const event = metaInitiateCheckoutEvent({ valueCents: quote.totalCents, items: items.map((item) => ({ slug: item.productSlug, qty: item.qty })) });

    if (trackMetaWithServer(event.name, event.params)) initiateCheckoutSent.current = true;
  }, [quote, items]);

  // GA4 begin_checkout: uma vez por visita ao checkout, com a sacola calculada pelo servidor (só com o aceite de marketing).
  const beginCheckoutReady = Boolean(quote) && items.length > 0;

  useGoogleEventOnce(
    beginCheckoutReady ? "checkout" : null,
    beginCheckoutReady && quote
      ? googleBeginCheckoutEvent({
          valueCents: quote.totalCents,
          items: quote.items.map((item) => ({ slug: item.productSlug, name: item.name, qty: item.qty, unitCents: item.unitPriceCents })),
        })
      : null
  );

  // Contagem interna anônima: um "checkout aberto" por visita, com o valor calculado pelo servidor; só com a chave CONTAGEM_FUNIL.
  const funnelCheckoutSent = useRef(false);

  useEffect(() => {
    if (funnelCheckoutSent.current || !beginCheckoutReady || !quote) return;
    funnelCheckoutSent.current = true;
    funnelStep("checkout", { valueCents: quote.totalCents });
  }, [beginCheckoutReady, quote]);

  // Cupons aplicados (do rascunho ou de antes de mudar a sacola) valem sobre o valor ATUAL dos produtos: quando o total muda,
  // o servidor recalcula o desconto. Se o cupom não vale mais, sai da sacola com aviso.
  const couponBaseChecked = useRef<string | null>(null);

  useEffect(() => {
    if (!checkoutDraftRestored || !quote) return;
    const couponBaseKey = `${couponBaseOf(quote)}/${commercialBaseOf(quote)}`;

    if (couponBaseChecked.current === couponBaseKey) return;

    couponBaseChecked.current = couponBaseKey;

    if (!appliedCoupon && !appliedPartnerCoupon) return;

    void (async () => {
      let commercial = appliedCoupon;

      try {
        if (appliedCoupon) {
          commercial = await validateCommercialCoupon(appliedCoupon.code, commercialBaseOf(quote));
          const checked = commercial;
          // A cliente pode ter trocado ou removido o cupom enquanto a conferência rodava: o que ela fez vale.
          setAppliedCoupon((current) => (current?.code === appliedCoupon.code ? checked : current));
        }
      } catch (err) {
        if (appliedCoupon?.code === "GPT10") {
          try {
            removeGpt10(window.localStorage);
          } catch {
            // sem armazenamento
          }
        }

        commercial = null;
        // Trocado ou removido pela cliente enquanto conferia: não há o que avisar.
        if (couponsNow.current.commercial === appliedCoupon?.code) {
          setAppliedCoupon(null);
          setCouponNotice("");
          setCouponError(err instanceof Error ? `${appliedCoupon?.code}: ${err.message}` : "O cupom não vale mais para este pedido.");
        }
      }

      try {
        if (appliedPartnerCoupon) {
          const partnerBaseCents = partnerBaseOf(quote, commercial);

          const checked = await validatePartnerCouponUi(appliedPartnerCoupon.code, partnerBaseCents);
          setAppliedPartnerCoupon((current) => (current?.code === appliedPartnerCoupon.code ? checked : current));
        }
      } catch (err) {
        if (couponsNow.current.partner !== appliedPartnerCoupon?.code) return;

        setAppliedPartnerCoupon(null);
        setCouponNotice("");
        setPartnerCouponError(err instanceof Error ? err.message : "O cupom da parceira não vale mais para este pedido.");
      }
    })();
    // validate* são funções do próprio componente (estáveis para este uso).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutDraftRestored, quote, appliedCoupon, appliedPartnerCoupon]);

  // CEP: o frete é calculado sempre que o campo tiver 8 dígitos, venha de digitação, autofill, colagem ou rascunho.
  // O campo é não controlado; este verificador pega os casos em que o navegador não dispara onChange (autofill, rascunho restaurado).
  const cepLookupRef = useRef("");

  // Evento checkout_etapa: a primeira vez que a pessoa mexe em cada etapa (dados, endereço), recebe o frete e vai ao pagamento.
  const stepsSent = useRef<Set<CheckoutStep>>(new Set());
  const markStep = useCallback((step: CheckoutStep) => {
    if (stepsSent.current.has(step)) return;

    stepsSent.current.add(step);
    void trackCheckoutStep(step);
  }, []);

  // Etapas da compra (TEC-2702): nomes e regras em lib/checkout/etapas.ts. Só o NOME da etapa sai daqui, nunca o que foi digitado.
  const markFormSteps = useCallback(() => {
    const form = document.getElementById("bio-checkout-form") as HTMLFormElement | null;
    if (!form) return;

    const filled = (names: string[]) =>
      names.every((name) => {
        const field = form.elements.namedItem(name) as HTMLInputElement | null;
        return Boolean(field?.value.trim()) && Boolean(field?.validity.valid);
      });

    if (filled(["name", "email", "phone", "document"]) && !documentError((form.elements.namedItem("document") as HTMLInputElement).value)) marcarEtapa("dados_ok");
    if (selectedShipping && filled(["postalCode", "street", "number", "neighborhood", "city", "state"])) marcarEtapa("entrega_ok");
  }, [selectedShipping]);

  useEffect(() => {
    if (checkoutDraftRestored) markFormSteps();
  }, [checkoutDraftRestored, markFormSteps]);

  const payButtonOnPage = hydrated && items.length > 0 && !pendingOrderId;

  useEffect(() => {
    if (!payButtonOnPage || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      marcarEtapa("botao_visivel");
      observer.disconnect();
    }, { threshold: 0.9 });

    document.querySelectorAll("[data-botao-pagar]").forEach((button) => observer.observe(button));

    return () => observer.disconnect();
  }, [payButtonOnPage]);

  // Trava do toque duplo: vale na hora, antes de a tela redesenhar o botão apagado.
  const creatingOrderNow = useRef(false);

  // checkout_visto: uma vez, quando o checkout aparece COM itens (depois de ler a sacola).
  const checkoutSeenSent = useRef(false);

  useEffect(() => {
    if (checkoutSeenSent.current || !hydrated || items.length === 0) return;

    checkoutSeenSent.current = true;
    void trackEvent("checkout_visto");
    marcarEtapa("checkout_aberto");
  }, [hydrated, items.length]);
  const markStepForField = useCallback(
    (name: string) => {
      if (["name", "email", "phone", "document", "secondaryDocument"].includes(name)) markStep("dados");
      else if (["postalCode", "street", "number", "complement", "neighborhood", "city", "state", "orderNote"].includes(name)) markStep("endereco");
    },
    [markStep]
  );

  useEffect(() => {
    if (!checkoutDraftRestored || items.length === 0) return;

    const timer = window.setInterval(() => {
      const form = document.getElementById("bio-checkout-form") as HTMLFormElement | null;
      const field = form?.elements.namedItem("postalCode") as HTMLInputElement | null;
      const digits = (field?.value ?? "").replace(/\D/g, "");

      if (form && digits.length === 8 && digits !== cepLookupRef.current) {
        void lookupCep(digits, form);
      }
    }, 400);

    return () => window.clearInterval(timer);
    // lookupCep é função do próprio componente (usa só setters estáveis e a sacola atual).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutDraftRestored, items.length]);

  useEffect(() => {
    if (selectedShipping) markStep("frete");
  }, [selectedShipping, markStep]);

  // Sacola ainda sendo lida do navegador: esqueleto, nunca "sacola vazia".
  if (!hydrated) {
    return (
      <main className="min-h-screen bg-[#f8f5ee] px-5 py-10 pb-32 text-[#26352c] md:py-14 lg:pb-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#26352c]/50">Bio Florais</p>
            <h1 className="mt-2 text-3xl font-medium md:text-4xl">Finalizar compra</h1>
          </div>
          <CartLoadingSkeleton variant="checkout" />
        </div>
      </main>
    );
  }

  if (items.length === 0 && pendingOrderStatus !== "paid") {
    return (
      <main className="min-h-screen bg-[#f8f5ee] px-5 py-16 text-[#26352c]">
        <div className="mx-auto max-w-3xl">
          <section className="rounded-[32px] border border-[#26352c]/10 bg-white p-8 text-center shadow-sm md:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#26352c]/50">
              Checkout
            </p>

            <h1 className="mt-3 text-3xl font-medium">
              Sua sacola está vazia
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#26352c]/65">
              Escolha seus produtos Bio Florais antes de continuar.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex rounded-full bg-[#26352c] px-7 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              Ver produtos
            </Link>
          </section>
        </div>
      </main>
    );
  }

  async function loadShipping(
    cep: string
  ) {
    resetPendingCardAttempt();
    setLoadingShipping(true);
    setShippingError("");
    setShippingOptions([]);
    setSelectedShipping(null);

    try {
      const response = await fetchWithTimeout(
        "/api/shipping/quote",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            cepDestino: cep,
            items: items.map(
              (item) => ({
                productSlug:
                  item.productSlug,
                qty: item.qty,
              })
            ),
          }),
        },
        SHIPPING_SCREEN_TIMEOUT_MS
      );

      const data =
        await readJsonSafe<{ error?: string; options?: ShippingOption[] }>(response);

      // Outro CEP foi digitado enquanto este calculava: descarta esta resposta.
      if (cepLookupRef.current !== cep) return;

      if (!response.ok || !data) {
        throw new Error(
          data?.error ??
            SHIPPING_NO_ANSWER_MESSAGE
        );
      }

      const rawOptions: ShippingOption[] =
        Array.isArray(data.options)
          ? data.options
          : [];

      const options: ShippingOption[] =
        rawOptions
          .map(
            (option): ShippingOption => ({
              ...option,
              serviceName:
                option.serviceName
                  .replace(
                    /\s*\u2014\s*/g,
                    " \u2014 "
                  )
                  .replace(
                    /\s*—\s*/g,
                    " — "
                  )
                  .trim(),
            })
          )
          .sort(
            (
              a: ShippingOption,
              b: ShippingOption
            ) =>
              a.priceCents -
              b.priceCents
          );

      if (options.length === 0) {
        throw new Error(
          "Nenhuma opção de entrega disponível para este CEP."
        );
      }

      setShippingOptions(options);
      setSelectedShipping(options[0]);
      setCalculatedCep(cep);
    } catch (err) {
      if (cepLookupRef.current !== cep) return;

      setCalculatedCep("");
      setShippingError(requestErrorMessage(err, SHIPPING_NO_ANSWER_MESSAGE));
    } finally {
      if (cepLookupRef.current === cep) setLoadingShipping(false);
    }
  }



  /** Busca o endereço (ViaCEP) e calcula o frete para um CEP de 8 dígitos. O frete não espera o ViaCEP: se ele falhar, o frete sai igual. */
  async function lookupCep(cep: string, form: HTMLFormElement | null) {
    cepLookupRef.current = cep;
    setCepError("");

    const shippingDone = loadShipping(cep);

    if (!form) {
      await shippingDone;
      return;
    }

    setSearchingCep(true);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Erro na consulta do CEP.");
      }

      const data = await response.json();

      if (cepLookupRef.current !== cep) return;

      if (data.erro) {
        setCepError("CEP não encontrado.");
        return;
      }

      const setValue = (name: string, value: string) => {
        const field = form.elements.namedItem(name) as HTMLInputElement | null;

        if (!field) {
          return;
        }

        field.value = value ?? "";

        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      };

      setValue("street", data.logradouro ?? "");
      setValue("neighborhood", data.bairro ?? "");
      setValue("city", data.localidade ?? "");
      setValue("state", data.uf ?? "");
    } catch {
      if (cepLookupRef.current === cep) {
        setCepError("Não foi possível consultar o CEP. Você pode preencher o endereço manualmente.");
      }
    } finally {
      setSearchingCep(false);
    }

    await shippingDone;
  }

  async function handleCepBlur(event: React.FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const cep = input.value.replace(/\D/g, "");

    if (cep.length !== 8) {
      setCepError("Digite um CEP com 8 números.");
      return;
    }

    if (!input.form) {
      setCepError("Não foi possível localizar o formulário.");
      return;
    }

    // Já calculado para este CEP (digitação, colagem ou autofill): não repete, a menos que tenha falhado.
    if (cepLookupRef.current === cep && !shippingError && !cepError && (shippingOptions.length > 0 || loadingShipping)) {
      return;
    }

    await lookupCep(cep, input.form);
  }

  function handleCepChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const cep = input.value.replace(/\D/g, "").slice(0, 8);

    // Máscara 00000-000 (o valor enviado continua só com os dígitos).
    const masked = cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;

    if (input.value !== masked) input.value = masked;

    if (cep.length !== 8) {
      // Apagou/editou: libera para calcular de novo quando completar 8 dígitos.
      cepLookupRef.current = "";
      return;
    }

    if (cep !== cepLookupRef.current) {
      void lookupCep(cep, input.form);
    }
  }

  async function validateCommercialCoupon(
    code: string,
    subtotalCents: number
  ): Promise<AppliedCoupon> {
    const response = await fetch(
      "/api/coupons/validate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          subtotalCents,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error ??
          "N\u00e3o foi poss\u00edvel validar o cupom."
      );
    }

    return {
      code: data.coupon.code,
      discountType: data.coupon.discountType,
      discountValue: data.coupon.discountValue,
      discountCents: data.discountCents,
      couponType: "normal",
      partnerId: null,
      commissionPercent: null,
    };
  }

  async function validatePartnerCouponUi(
    code: string,
    subtotalCents: number
  ): Promise<AppliedCoupon> {
    const response = await fetch(
      "/api/partners/validate-coupon",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          subtotalCents,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error ??
          "N\u00e3o foi poss\u00edvel validar o cupom UGC/parceira."
      );
    }

    return {
      code: data.coupon.code,
      discountType: data.coupon.discountType,
      discountValue: data.coupon.discountValue,
      discountCents: data.discountCents,
      couponType: "partner",
      partnerId: data.coupon.partnerId ?? null,
      commissionPercent:
        data.coupon.commissionPercent ?? null,
    };
  }

  // BIO_RESET_PENDING_CARD_COMMERCIAL_V1
  function resetPendingCardAttempt() {
    if (
      !pendingOrderId ||
      paymentMethod !== "card" ||
      pendingOrderStatus === "paid"
    ) {
      return;
    }

    window.sessionStorage.removeItem(
      "bio-payment-pending"
    );
    setPendingOrderId(null);
    setPendingOrderStatus(null);
    setPendingCartRequestKey(null);
    setCardOrderTotalCents(null);
    setCardPayerEmail("");
    setOrderError("");
  }
  // Cupom único: enquanto um cupom é validado, o outro campo espera (o último a ser aplicado fica claro). Chave desligada: como antes.
  const couponBusy = Boolean(quote?.singleCoupon) && (loadingCoupon || loadingPartnerCoupon);

  /** Cupom único: o cupom novo já foi aceito; tira o que estava, avisa a troca e não deixa o do link voltar sozinho. */
  function replaceOtherCoupons(side: "commercial" | "partner", code: string) {
    const { commercial, partner } = couponsNow.current;

    try {
      if (commercial === "GPT10" && code !== "GPT10") removeGpt10(window.localStorage);
      if (partner && partner !== code) markCreatorLinkRemoved(window.localStorage, partner);
    } catch {
      // sem armazenamento
    }

    if (side === "commercial") setAppliedPartnerCoupon(null);
    else setAppliedCoupon(null);

    setCouponError("");
    setPartnerCouponError("");
    setCouponNotice(couponSwapMessage([commercial, partner], code) ?? "");
  }

  async function handleApplyCommercialCoupon() {
    const code =
      couponCode.trim().toUpperCase();

    if (!code || !quote || couponBusy) return;

    // C\u00f3digo de saldo da Academia (CRED\u2026): confere o valor e tira os cupons (saldo n\u00e3o junta com cupom; a promo\u00e7\u00e3o fica).
    if (isStoreCreditCode(code)) {
      setLoadingCoupon(true);
      setCouponError("");

      try {
        const response = await fetch("/api/store-credit/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const data = (await response.json().catch(() => null)) as { valid?: boolean; valueCents?: number; error?: string } | null;

        if (!response.ok || !data?.valid || !data.valueCents) {
          throw new Error(data?.error ?? "C\u00f3digo de saldo inv\u00e1lido.");
        }

        resetPendingCardAttempt();
        setAppliedCoupon(null);
        setAppliedPartnerCoupon(null);
        setPartnerCouponError("");
        setCouponNotice("");
        setAppliedStoreCredit({ code, valueCents: data.valueCents });
        setCouponCode("");
      } catch (err) {
        setCouponError(err instanceof Error ? err.message : "N\u00e3o foi poss\u00edvel usar o c\u00f3digo de saldo.");
      } finally {
        setLoadingCoupon(false);
      }

      return;
    }

    if (appliedStoreCredit) {
      setCouponError("O saldo da Academia n\u00e3o junta com cupom. Remova o saldo para usar um cupom.");
      return;
    }

    if (appliedCoupon && !quote.singleCoupon) {
      setCouponError(
        "J\u00e1 existe um cupom comercial aplicado."
      );
      return;
    }

    setLoadingCoupon(true);
    setCouponError("");

    try {
      const validation =
        await validateCommercialCoupon(
          code,
          commercialBaseOf(quote)
        );

      resetPendingCardAttempt();
      setAppliedCoupon(validation);

      if (quote.singleCoupon) {
        replaceOtherCoupons("commercial", validation.code);
      } else if (appliedPartnerCoupon) {
        const partnerBaseCents =
          partnerBaseOf(quote, validation);

        const recalculatedPartner =
          await validatePartnerCouponUi(
            appliedPartnerCoupon.code,
            partnerBaseCents
          );

        setAppliedPartnerCoupon(
          recalculatedPartner
        );
      }

      setCouponCode("");
    } catch (err) {
      setCouponError(
        err instanceof Error
          ? err.message
          : "N\u00e3o foi poss\u00edvel aplicar o cupom."
      );
    } finally {
      setLoadingCoupon(false);
    }
  }

  async function handleApplyPartnerCoupon() {
    const code =
      partnerCouponCode.trim().toUpperCase();

    if (!code || !quote || couponBusy) return;

    if (appliedStoreCredit || isStoreCreditCode(code)) {
      setPartnerCouponError(
        isStoreCreditCode(code)
          ? "Código de saldo (CRED): use o campo de cupom acima."
          : "O saldo da Academia não junta com cupom. Remova o saldo para usar um cupom."
      );
      return;
    }

    if (appliedPartnerCoupon && !quote.singleCoupon) {
      setPartnerCouponError(
        "J\u00e1 existe um cupom UGC/parceira aplicado."
      );
      return;
    }

    setLoadingPartnerCoupon(true);
    setPartnerCouponError("");

    try {
      const partnerBaseCents =
        partnerBaseOf(quote, appliedCoupon);

      const validation =
        await validatePartnerCouponUi(
          code,
          partnerBaseCents
        );

      resetPendingCardAttempt();
      setAppliedPartnerCoupon(validation);
      if (quote.singleCoupon) replaceOtherCoupons("partner", validation.code);

      setPartnerCouponCode("");
    } catch (err) {
      setPartnerCouponError(
        err instanceof Error
          ? err.message
          : "N\u00e3o foi poss\u00edvel aplicar o cupom UGC/parceira."
      );
    } finally {
      setLoadingPartnerCoupon(false);
    }
  }

  function removeCommercialCoupon() {
    resetPendingCardAttempt();

    // GPT10 (campanha /para/*): o cliente removeu, então não é aplicado de novo sozinho.
    if (appliedCoupon?.code === "GPT10") {
      try {
        removeGpt10(window.localStorage);
      } catch {
        // sem armazenamento
      }
    }

    setAppliedCoupon(null);
    setCouponError("");
    setCouponNotice("");
  }

  function removePartnerCoupon() {
    resetPendingCardAttempt();

    // Link da criadora: a cliente removeu, então não é aplicado de novo sozinho.
    if (appliedPartnerCoupon) {
      try {
        markCreatorLinkRemoved(window.localStorage, appliedPartnerCoupon.code);
      } catch {
        // sem armazenamento
      }
    }

    setAppliedPartnerCoupon(null);
    setPartnerCouponError("");
    setCouponNotice("");
  }

  // Preço do site depois das ofertas: base do cupom da criadora (decideCampaignCoupons).
  /*
   * Cupom único (COM-011 a 013 e COM-2703): a MESMA conta do servidor (single-coupon.ts). Recalcula sozinha quando muda CEP,
   * entrega, pagamento, quantidade ou produto (tudo isso muda quote/selectedShipping/paymentMethod). Empate ou sem CEP: o combo.
   */
  const couponScenarioQuote: Quote | null = quote?.couponScenario ? { ...quote, ...quote.couponScenario } : null;
  const comparisonShipping = selectedShipping && shippingOptions.length > 0
    ? { optionCostCents: selectedShipping.priceCents, cheapestCostCents: Math.min(...shippingOptions.map((option) => option.priceCents)), uf: ufFromCep(calculatedCep) ?? null }
    : null;
  const singleCoupon = decideSingleCouponForScreen({
    quote,
    commercial: appliedCoupon,
    partnerPercent: appliedPartnerCoupon ? appliedPartnerCoupon.discountValue : null,
    shipping: comparisonShipping,
    paymentMethod,
  });
  const singleCouponText = singleCoupon && quote
    ? singleCouponMessage(
        singleCoupon,
        { partner: appliedPartnerCoupon?.code ?? null, commercial: appliedCoupon?.code ?? null },
        {
          percents: (quote.offerBreakdown ?? []).map((offer) => findComboV42(String(offer.code ?? ""))?.percent).filter((p): p is number => typeof p === "number"),
          freeShipping: Boolean(quote.comboFreeShipping),
        }
      )
    : null;
  // Rascunho antigo com dois cupons: nenhum entra na conta até a cliente escolher.
  const couponChoiceText = quote?.singleCoupon && appliedCoupon && appliedPartnerCoupon ? chooseCouponMessage(appliedCoupon.code, appliedPartnerCoupon.code) : null;
  const couponNotUsedText = couponChoiceText ? "escolha um dos dois" : "não usado: ficou o combo";
  // Daqui para baixo, a conta usa o lado vencedor.
  const pricingQuote: Quote | null = singleCoupon && singleCoupon.winner !== "none" && couponScenarioQuote ? couponScenarioQuote : quote;
  // Aviso da sacola (#120, Luis 01/01): SÓ combo MAIOR, que acrescenta produto e aumenta o total; nunca a troca por menos.
  // Com cupom (digitado ou aplicado) ou campanha, não aparece. Preços: os da sacola (servidor) e a mesma conta do servidor.
  const comboUpsell = hydrated && quote && !appliedCoupon && !appliedPartnerCoupon && !couponCode.trim() && !partnerCouponCode.trim() && !(quote.promotionDiscountCents > 0)
    ? biggerComboFor(quote.items, offers)
    : null;
  const upsellName = (slug: string) => comboV42Label(slug, getProduct(slug)?.name ?? slug);
  // Só com a chave ligada (o servidor manda couponScenario): com ela desligada, a tela fica como antes.
  const comboInCart = Boolean(quote?.comboNoCoupon && couponScenarioQuote);

  const merchandiseTotalCents =
    pricingQuote ? couponBaseOf(pricingQuote) : 0;

  // Base do frete grátis e das faixas (Luis, 22/11): o preço PRATICADO, já com o Esquenta/Black; o servidor usa a mesma conta.
  const shippingBaseCents = pricingQuote ? freeShippingBaseOf(pricingQuote.grossSubtotalCents, pricingQuote.promotionDiscountCents ?? 0, Boolean(pricingQuote.comboFreeShipping)) : 0;
  // Combos V4.2: cupom não soma (a mesma conta do servidor, que descarta o cupom).
  const couponsBlockedByCombo = Boolean(pricingQuote?.comboNoCoupon);
  // Cupom único: só o vencedor entra na conta. Chave desligada: os dois entram, como antes.
  const commercialInUse = !couponsBlockedByCombo && (!singleCoupon || singleCoupon.winner === "commercial");
  const partnerInUse = !couponsBlockedByCombo && (!singleCoupon || singleCoupon.winner === "partner");

  const freeShippingThresholdCents = B2C_FREE_SHIPPING_THRESHOLD_CENTS;

  const hasFreeShipping =
    shippingBaseCents >= freeShippingThresholdCents;
  const freeShippingRemainingCents =
    Math.max(
      0,
      freeShippingThresholdCents -
        shippingBaseCents
    );
  const freeShippingProgress =
    Math.min(
      100,
      Math.max(
        0,
        (shippingBaseCents /
          freeShippingThresholdCents) *
          100
      )
    );

  // Faixa de benefícios (genérica, calculada da configuração real). "Pix com desconto" só com o Pix escolhido (27/12, TEC-2702).
  const checkoutBenefits = buildCheckoutBenefits({
    kind: "b2c",
    subtotalCents: shippingBaseCents,
    freeShippingThresholdCents,
    shippingSubsidyPercent: B2C_SHIPPING_SUBSIDY_PERCENT,
    paymentDiscountPercent: { pix: paymentMethod === "pix" ? B2C_PIX_DISCOUNT_PERCENT / 100 : 0 },
  });

  const checkoutTopStrip = buildCheckoutTopStrip({
    kind: "b2c",
    freeShippingThresholdCents,
    shippingSubsidyPercent: B2C_SHIPPING_SUBSIDY_PERCENT,
    paymentDiscountPercent: { pix: B2C_PIX_DISCOUNT_PERCENT / 100 },
  });

  // Custo real da transportadora.
  const shippingCostCents =
    selectedShipping?.priceCents ?? 0;

  const cheapestShippingCents =
    shippingOptions.length > 0
      ? Math.min(
          ...shippingOptions.map(
            (option) =>
              option.priceCents
          )
        )
      : 0;

  const isCheapestShipping =
    Boolean(selectedShipping) &&
    shippingCostCents ===
      cheapestShippingCents;

  // A mesma conta do servidor (shipping-b2c.ts): grátis a partir de R$ 70; abaixo, 65% da cotação com teto por estado.
  const shippingRule =
    selectedShipping
      ? computeB2CShipping({
          subtotalCents: shippingBaseCents,
          optionCostCents: shippingCostCents,
          cheapestCostCents: cheapestShippingCents,
          uf: ufFromCep(calculatedCep),
        })
      : null;

  const shippingBenefitCents = shippingRule?.benefitCents ?? 0;

  const customerShippingCents = shippingRule?.customerCents ?? 0;

  // Cupons x Esquenta/Black: a MESMA conta do servidor (decideCampaignCoupons). O comercial (GPT10, FLORESCE20) soma, sobre o
  // preço já com desconto; o da criadora também SOMA (item 23, 08/12), em cascata depois do comercial. Frete nunca entra.
  const couponDecision = pricingQuote
    ? decideCampaignCoupons({
        siteSubtotalCents: merchandiseTotalCents,
        siteOfferDiscountCents: 0,
        campaignSubtotalCents: pricingQuote.campaign ? pricingQuote.totalCents : null,
        campaignOfferDiscountCents: pricingQuote.campaign ? 0 : null,
        commercial: commercialInUse ? appliedCoupon : null,
        partnerDiscountPercent: appliedPartnerCoupon && partnerInUse ? appliedPartnerCoupon.discountValue : null,
      })
    : null;

  const campaignWins = Boolean(couponDecision?.campaignApplied);
  const campaignSavingsCents = campaignWins ? couponDecision?.promotionDiscountCents ?? 0 : 0;

  const couponDiscountCents = appliedCoupon && commercialInUse ? couponDecision?.commercialCouponCents ?? 0 : 0;

  const partnerCouponDiscountCents = appliedPartnerCoupon && partnerInUse ? couponDecision?.partnerCouponCents ?? 0 : 0;

  const merchandiseAfterCouponsCents = couponDecision?.merchandiseCents ?? 0;

  // Pix com desconto (B2C): sobre os produtos depois dos cupons, nunca sobre o frete. O percentual não aparece, só o valor.
  const pixSavingsCents = pixDiscountCents(merchandiseAfterCouponsCents);

  // Saldo da Academia: a MESMA conta do servidor (splitStoreCredit). Paga produtos e frete; cobrindo tudo, total 0.
  const storeCreditSplit = appliedStoreCredit && quote && selectedShipping
    ? splitStoreCredit({
        merchandiseCents: merchandiseAfterCouponsCents,
        shippingCents: customerShippingCents,
        creditValueCents: appliedStoreCredit.valueCents,
        paymentMethod,
      })
    : null;

  const pixDiscountAppliedCents = storeCreditSplit
    ? storeCreditSplit.paymentMethodDiscountCents
    : paymentMethod === "pix" ? pixSavingsCents : 0;

  const storeCreditCoversAll = Boolean(storeCreditSplit?.coversAll);

  const totalWithoutStoreCreditCents =
    merchandiseAfterCouponsCents -
    pixDiscountAppliedCents +
    customerShippingCents;

  const checkoutTotalCents = storeCreditSplit ? storeCreditSplit.totalCents : totalWithoutStoreCreditCents;

  // Botão de continuar: o mesmo no resumo e na barra fixa do celular.
  const submitDisabled =
    loading || loadingShipping || creatingOrder || Boolean(pendingOrderId) || !quote || !selectedShipping || Boolean(error) || Boolean(shippingError);
  const submitLabel = creatingOrder
    ? "Criando pedido..."
    : pendingOrderId
      ? paymentMethod === "card" && pendingOrderStatus !== "paid" ? "Pagamento pendente" : "Pedido criado"
      : storeCreditCoversAll
        ? "Finalizar com o saldo"
        : paymentMethod === "pix"
          ? "Continuar com Pix"
          : "Continuar com cartão";
  // Por que o botão está apagado (antes não dizia nada).
  const submitHint = pendingOrderId
    ? ""
    : shippingError
      ? shippingError
      : error
        ? String(error)
        : loadingShipping
          ? "Calculando o frete..."
          : !selectedShipping
            ? "Informe o CEP para ver o frete"
            : "";
  // Celular (12/12): o erro aparece junto do botão fixo; antes só saía no resumo, fora da tela.
  const fixedBarAlert = pendingOrderId ? "" : orderError || shippingError || (error ? String(error) : "");

  const inputClass =
    "mt-2 w-full rounded-2xl border border-[#26352c]/15 bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#26352c]/35 focus:border-[#26352c]/40";

  return (
    <main className="min-h-screen bg-[#f8f5ee] px-5 py-10 pb-32 text-[#26352c] md:py-14 lg:pb-14">
      <div className="mx-auto max-w-6xl">
        <CheckoutTopStrip parts={checkoutTopStrip} className="mb-6" />

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#26352c]/50">
              Bio Florais
            </p>

            <h1 className="mt-2 text-3xl font-medium md:text-4xl">
              Finalizar compra
            </h1>

            <p className="mt-3 text-sm text-[#26352c]/60">
              Preencha seus dados para entrega e pagamento.
            </p>
          </div>

          <Link
            href="/carrinho"
            // BIO_BACK_TO_CART_SAVE_DRAFT_V3
            onClick={() => {
              saveCheckoutDraft();
            }}
            className="text-sm font-medium underline underline-offset-4"
          >
            Voltar para a sacola
          </Link>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <form
            id="bio-checkout-form"
            className="space-y-6"
            // BIO_CHECKOUT_DRAFT_FORM_AUTOSAVE_V3
            onFocusCapture={(event) => markStepForField((event.target as unknown as HTMLInputElement).name)}
            onInput={(event) => {
              // autofill do navegador dispara input sem foco: também conta como mexer na etapa
              markStepForField((event.target as unknown as HTMLInputElement).name);
              markFormSteps();
              window.setTimeout(saveCheckoutDraft, 0);
            }}
            onChange={() => {
              setOrderError("");
              window.setTimeout(saveCheckoutDraft, 0);
            }}
            onSubmit={async (event) => {
              event.preventDefault();

              const form =
                event.currentTarget;

              if (creatingOrderNow.current || pendingOrderId) return;

              if (!form.reportValidity()) {
                return;
              }

              markFormSteps();

              setOrderError("");

              const formData =
                new FormData(form);

              const readField = (
                name: string
              ) =>
                String(
                  formData.get(name) ?? ""
                ).trim();

              const cep =
                readField(
                  "postalCode"
                ).replace(
                  /\D/g,
                  ""
                );

              // Complemento curto e observações (até 500): mensagem clara antes de enviar (o servidor valida de novo).
              const complementCheck = validateComplement(readField("complement"));
              const noteCheck = validateOrderNote(readField("orderNote"));

              if (!complementCheck.ok || !noteCheck.ok) {
                setOrderError(!complementCheck.ok ? complementCheck.error : !noteCheck.ok ? noteCheck.error : "");
                return;
              }

              const documentProblem = documentError(readField("document"));

              if (documentProblem) {
                setDocumentFieldError(documentProblem);
                setOrderError(documentProblem);
                (form.elements.namedItem("document") as HTMLInputElement | null)?.focus();
                return;
              }

              if (cep.length !== 8) {
                setCepError(
                  "Informe um CEP valido antes de continuar."
                );

                const cepField =
                  form.elements.namedItem(
                    "postalCode"
                  ) as HTMLInputElement | null;

                cepField?.focus();
                return;
              }

              if (!selectedShipping) {
                setOrderError(
                  "Selecione uma modalidade de entrega."
                );

                document
                  .getElementById(
                    "bio-delivery-section"
                  )
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });

                return;
              }

              if (couponChoiceText) {
                setOrderError(couponChoiceText);
                return;
              }

              creatingOrderNow.current = true;
              setCreatingOrder(true);

              try {

                const response =
                  await fetchWithTimeout(
                    "/api/orders/create",
                    {
                      method: "POST",

                      headers: {
                        "Content-Type":
                          "application/json",
                      },

                      body: JSON.stringify({
                        // aceite de marketing do banner: libera a API de Conversões da Meta para este pedido
                        marketingConsent: (() => {
                          try {
                            return hasMarketingConsent(window.localStorage);
                          } catch {
                            return false;
                          }
                        })(),
                        customer: {
                          name:
                            readField("name"),

                          email:
                            readField("email"),

                          phone:
                            readField("phone"),

                          personType:
                            readField("document")
                              .replace(/\D/g, "")
                              .length === 14
                              ? "pj"
                              : "pf",

                          cpf:
                            readField("document")
                              .replace(/\D/g, "")
                              .length === 11
                              ? readField("document")
                              : "",

                          cnpj:
                            readField("document")
                              .replace(/\D/g, "")
                              .length === 14
                              ? readField("document")
                              : "",

                          stateRegistration:
                            readField("document")
                              .replace(/\D/g, "")
                              .length === 14
                              ? readField("secondaryDocument")
                              : "",
                        },

                        address: {
                          cep:
                            cep,

                          street:
                            readField(
                              "street"
                            ),

                          number:
                            readField(
                              "number"
                            ),

                          complement:
                            readField(
                              "complement"
                            ),

                          district:
                            readField(
                              "neighborhood"
                            ),

                          city:
                            readField(
                              "city"
                            ),

                          state:
                            readField(
                              "state"
                            ),
                        },

                        items:
                          items.map(
                            (item) => ({
                              productSlug:
                                item.productSlug,

                              qty:
                                item.qty,
                            })
                          ),

                        offers:
                          offers.map(
                            (offer) => ({
                              code:
                                offer.code,

                              productSlugs:
                                offer.productSlugs,
                            })
                          ),

                        couponCode:
                          appliedCoupon?.code ??
                          null,

                        partnerCouponCode:
                          appliedPartnerCoupon?.code ??
                          null,

                        storeCreditCode:
                          appliedStoreCredit?.code ??
                          null,

                        // Cupom único: o total que a cliente está vendo (o servidor recusa se o dele for outro).
                        ...(quote?.singleCoupon
                          ? { expectedTotalCents: confirmedTotal?.screenCents === checkoutTotalCents ? confirmedTotal.serverCents : checkoutTotalCents }
                          : {}),

                        orderNote:
                          readField("orderNote"),

                        /*
                         * O navegador envia apenas
                         * a modalidade escolhida.
                         * O servidor recalcula o preco.
                         */
                        // BIO_PAYMENT_METHOD_TO_ORDER_V1
                         paymentMethod,
                        shippingServiceName:
                          selectedShipping.serviceName,
                      }),
                    },
                    ORDER_SCREEN_TIMEOUT_MS
                  );

                const data =
                  await readJsonSafe<any>(response); // eslint-disable-line @typescript-eslint/no-explicit-any

                // Cupom único: cupom recusado agora sai da sacola com o motivo; só o valor mudou, a cliente confirma o novo.
                if (response.status === 409 && data?.code === "COUPON_REFUSED") {
                  setCouponNotice("");
                  if (data.field === "partnerCoupon") {
                    setAppliedPartnerCoupon(null);
                    setPartnerCouponError(data.error);
                  } else {
                    setAppliedCoupon(null);
                    setCouponError(data.error);
                  }
                } else if (response.status === 409 && data?.code === "TOTAL_CHANGED" && Number.isInteger(data.totalCents)) {
                  setConfirmedTotal({ screenCents: checkoutTotalCents, serverCents: data.totalCents });
                }

                if (!data || response.status >= 500) marcarEtapa("erro_tecnico", "pedido_falhou");

                if (!response.ok || !data) {
                  throw new Error(
                    data?.error ??
                      ORDER_NO_ANSWER_MESSAGE
                  );
                }

                const orderId =
                  data?.order?.id;

                if (!orderId) {
                  throw new Error(
                    "Pedido criado sem identificador."
                  );
                }

                const cardEmail =
                  paymentMethod === "card"
                    ? String(readField("email") ?? "").trim()
                    : "";

                const cardTotal =
                  paymentMethod === "card"
                    ? Number(data.order.totalCents)
                    : null;

                window.sessionStorage.setItem(
                  "bio-payment-pending",
                  JSON.stringify({
                    orderId: data.order.id,
                    paymentMethod,
                    ...(paymentMethod === "card"
                      ? {
                          cardOrderTotalCents: cardTotal,
                          cardPayerEmail: cardEmail,
                          cartRequestKey: requestKey,
                        }
                      : {}),
                  })
                );

                marcarEtapa("pedido_criado", undefined, String(data.order.id));
                setPendingOrderId(data.order.id);
                setPendingOrderStatus(
                  data.order.status ?? (paymentMethod === "card" ? "checkout_pending" : "pending")
                );

                if (paymentMethod === "card") {
                  setCardOrderTotalCents(cardTotal);
                  setCardPayerEmail(cardEmail);
                  setPendingCartRequestKey(requestKey);
                }

                setOrderError("");

              }
              catch (err) {

                if (isTimeoutError(err) || err instanceof TypeError) marcarEtapa("erro_tecnico", "rede");
                setOrderError(requestErrorMessage(err, ORDER_NO_ANSWER_MESSAGE));

              }
              finally {
                creatingOrderNow.current = false;
                setCreatingOrder(false);
              }
            }}
          >
            {/* CEP primeiro (conversão, 10/12): o endereço (CEP preenche rua, bairro, cidade e estado) e o frete vêm antes dos dados pessoais. */}
            <section className="rounded-[28px] border border-[#26352c]/10 bg-white p-5 shadow-sm sm:p-6 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#26352c]/45">
                Etapa 1
              </p>

              <h2 className="mt-1 text-xl font-medium">
                Endereço de entrega
              </h2>

              <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
                <label className="text-sm font-medium">
                  CEP
                  <input
                    name="postalCode"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    required
                    onChange={handleCepChange}
                    onBlur={handleCepBlur}
                    className={inputClass}
                    placeholder="00000-000"
                  />

                  {searchingCep ? (
                    <span className="mt-2 block text-xs text-[#26352c]/50">
                      Buscando endereço...
                    </span>
                  ) : null}

                  {cepError ? (
                    <span className="mt-2 block text-xs text-red-700">
                      {cepError}
                    </span>
                  ) : null}

                  {!cepError && loadingShipping ? (
                    <span className="mt-2 block text-xs text-[#26352c]/50">Calculando o frete...</span>
                  ) : null}

                  {!cepError && !loadingShipping && selectedShipping ? (
                    <span className="mt-2 block text-xs font-semibold text-[#46644f]" data-testid="frete-sob-cep">
                      Frete: {customerShippingCents === 0 ? "grátis" : formatMoney(customerShippingCents)} · entrega em até {selectedShipping.etaDays} {selectedShipping.etaDays === 1 ? "dia útil" : "dias úteis"}
                    </span>
                  ) : null}
                </label>

                <div className="hidden md:block" />

                <label className="text-sm font-medium md:col-span-2">
                  Endereço
                  <input
                    name="street"
                    autoComplete="address-line1"
                    required
                    className={inputClass}
                    placeholder="Rua, avenida..."
                  />
                </label>

                <label className="text-sm font-medium">
                  <span className="flex items-center justify-between gap-2">
                    Número
                    {/* Teclado numérico no celular (14/11); "Sem número" preenche S/N (o campo aceita letras). */}
                    <button
                      type="button"
                      className="text-xs font-bold text-[#26352c]/60 underline"
                      data-testid="sem-numero"
                      onClick={(event) => {
                        const input = event.currentTarget.closest("label")?.querySelector<HTMLInputElement>('input[name="number"]');
                        if (!input) return;
                        input.value = "S/N";
                        input.dispatchEvent(new Event("input", { bubbles: true }));
                      }}
                    >
                      Sem número
                    </button>
                  </span>
                  <input
                    name="number"
                    inputMode="numeric"
                    required
                    className={inputClass}
                    placeholder="123"
                  />
                </label>

                <label className="text-sm font-medium">
                  Complemento
                  <input
                    name="complement"
                    autoComplete="address-line2"
                    className={inputClass}
                    placeholder="Apto, bloco..."
                  />
                  <span className="mt-1 block text-xs font-normal text-[#26352c]/55">
                    {COMPLEMENT_HELP}
                  </span>
                </label>

                <label className="text-sm font-medium">
                  Bairro
                  <input
                    name="neighborhood"
                    required
                    className={inputClass}
                    placeholder="Bairro"
                  />
                </label>

                <label className="text-sm font-medium">
                  Cidade
                  <input
                    name="city"
                    autoComplete="address-level2"
                    required
                    className={inputClass}
                    placeholder="Cidade"
                  />
                </label>

                <label className="text-sm font-medium">
                  Estado
                  <input
                    name="state"
                    autoComplete="address-level1"
                    required
                    maxLength={2}
                    className={inputClass}
                    placeholder="SP"
                  />
                </label>
              </div>

              <details className="mt-4 text-sm" data-testid="campo-opcional-observacoes">
                <summary className="cursor-pointer font-medium text-[#46644f]">Adicionar observação ao pedido (opcional)</summary>
              <label className="mt-3 block font-medium">
                Observações do pedido
                <textarea
                  name="orderNote"
                  maxLength={ORDER_NOTE_MAX}
                  rows={3}
                  className={`${inputClass} min-h-[84px] resize-y`}
                  placeholder="Horário de entrega, ponto de referência, instruções..."
                  data-testid="observacoes-pedido"
                />
                <span className="mt-1 block text-xs font-normal text-[#26352c]/55">
                  Até {ORDER_NOTE_MAX} caracteres.
                </span>
              </label>
              </details>
            </section>

            <section className="rounded-[28px] border border-[#26352c]/10 bg-white p-5 shadow-sm sm:p-6 md:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#26352c]/45">
                    Etapa 2
                  </p>

                  <h2 className="mt-1 text-xl font-medium">
                    Seus dados
                  </h2>
                </div>              </div>

              <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
                <label className="text-sm font-medium md:col-span-2">
                  Nome completo
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    className={inputClass}
                    placeholder="Seu nome completo"
                  />
                </label>

                <label className="text-sm font-medium">
                  E-mail
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className={inputClass}
                    placeholder="voce@email.com"
                  />
                </label>

                {/* Lembrete da sacola (Luis 22/12, LGPD): caixa de aceite DESMARCADA logo abaixo do e-mail (src/lib/cart-recovery.ts). */}
                <CartReminderOptIn items={reminderItems} />

                <label className="text-sm font-medium">
                  Telefone
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    className={inputClass}
                    placeholder="(11) 99999-9999"
                  />
                </label>

                <label className="text-sm font-medium">
                  CPF ou CNPJ
                  <input
                    name="document"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    maxLength={18}
                    onChange={(event) => {
                      event.currentTarget.value =
                        formatDocument(
                          event.currentTarget.value
                        );
                      if (documentFieldError && !documentError(event.currentTarget.value)) setDocumentFieldError("");
                    }}
                    onBlur={(event) => {
                      const value = event.currentTarget.value;
                      setDocumentFieldError(value.replace(/\D/g, "").length > 0 ? documentError(value) ?? "" : "");
                    }}
                    aria-invalid={documentFieldError ? true : undefined}
                    className={inputClass}
                    placeholder="CPF ou CNPJ, só números"
                  />
                  {documentFieldError ? (
                    <span className="mt-2 block text-xs text-red-700" data-testid="erro-documento">
                      {documentFieldError}
                    </span>
                  ) : null}
                </label>

                <details className="text-sm md:col-span-2" data-testid="campo-opcional-rg">
                  <summary className="cursor-pointer font-medium text-[#46644f]">Informar RG ou Inscrição Estadual (opcional)</summary>
                  <label className="mt-3 block font-medium">
                    RG ou Inscrição Estadual
                    <input
                      name="secondaryDocument"
                      className={inputClass}
                      placeholder="RG ou Inscrição Estadual"
                    />
                  </label>
                </details>
              </div>
            </section>

            <section
              id="bio-delivery-section"
              className="rounded-[28px] border border-[#26352c]/10 bg-white p-5 shadow-sm sm:p-6 md:p-8"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#26352c]/45">
                Etapa 3
              </p>

              <h2 className="mt-1 text-xl font-medium">
                Entrega e benefícios
              </h2>

              <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#26352c]/10 bg-[#f8f5ee] p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        Frete
                      </p>

                      {calculatedCep ? (
                        <p className="mt-1 text-xs text-[#26352c]/45">
                          CEP{" "}
                          {calculatedCep.slice(0, 5)}
                          -
                          {calculatedCep.slice(5)}
                        </p>
                      ) : null}
                    </div>

                    {hasFreeShipping ? (
                      <span className="rounded-full bg-[#46644f]/10 px-3 py-1 text-[11px] font-semibold text-[#46644f]">
                        Frete grátis
                      </span>
                    ) : null}
                  </div>

                  {hasFreeShipping ? (
                    <div className="mt-3 rounded-2xl border border-[#46644f]/15 bg-[#f3f6f1] p-4">
                      <p className="text-xs font-medium text-[#46644f]">
                        Você ganhou frete grátis{" "}
                        <span aria-hidden="true">
                          ✓
                        </span>
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-[#26352c]/55">
                        Na modalidade econômica.
                      </p>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#46644f]/10">
                        <div className="h-full w-full rounded-full bg-[#46644f]" />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-2xl border border-[#46644f]/15 bg-[#f3f6f1] p-4">
                      <p className="text-xs font-medium text-[#26352c]">
                        Faltam{" "}
                        <strong className="font-semibold text-[#46644f]">
                          {formatMoney(
                            freeShippingRemainingCents
                          )}
                        </strong>{" "}
                        para você ganhar frete grátis.
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-[#26352c]/55">
                        Enquanto isso, a Bio Florais subsidia {B2C_SHIPPING_SUBSIDY_PERCENT}% do seu frete.
                      </p>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#46644f]/10">
                        <div
                          className="h-full rounded-full bg-[#46644f] transition-[width] duration-300 ease-out"
                          style={{
                            width: `${freeShippingProgress}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {loadingShipping ? (
                    <p className="mt-4 text-xs text-[#26352c]/55">
                      Consultando opções de entrega...
                    </p>
                  ) : null}

                  {shippingError ? (
                    <p className="mt-4 text-xs leading-5 text-red-700">
                      {shippingError}
                    </p>
                  ) : null}

                  {!loadingShipping &&
                  !shippingError &&
                  shippingOptions.length === 0 ? (
                    <p className="mt-4 text-xs leading-5 text-[#26352c]/55">
                      Informe seu CEP para calcular as opções de entrega.
                    </p>
                  ) : null}

                  {shippingOptions.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      {shippingOptions.map(
                        (option) => {
                          const selected =
                            selectedShipping?.serviceName ===
                              option.serviceName &&
                            selectedShipping?.priceCents ===
                              option.priceCents;

                          return (
                            <button
                              key={`${option.serviceName}-${option.priceCents}`}
                              type="button"
                              onClick={() =>
                                {
                                  if (!selected) {
                                    resetPendingCardAttempt();
                                  }
                                  setSelectedShipping(option);
                                }
                              }
                              className={`w-full rounded-2xl border p-3 text-left transition ${
                                selected
                                  ? "border-[#26352c]/45 bg-white"
                                  : "border-[#26352c]/10 bg-white/60 hover:border-[#26352c]/25"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div>
                                  <p className="text-xs font-medium">
                                    {option.serviceName}
                                  </p>

                                  <p className="mt-1 text-[11px] text-[#26352c]/50">
                                    Prazo estimado:{" "}
                                    {option.etaDays}{" "}
                                    {option.etaDays === 1
                                      ? "dia útil"
                                      : "dias úteis"}
                                  </p>
                                </div>

                                <div className="shrink-0 text-right">
                                  {(() => {
                                    // A mesma conta do total e do servidor (shipping-b2c.ts).
                                    const { benefitCents: optionBenefitCents, customerCents: optionCustomerCents } =
                                      computeB2CShipping({
                                        subtotalCents: shippingBaseCents,
                                        optionCostCents: option.priceCents,
                                        cheapestCostCents: cheapestShippingCents,
                                        uf: ufFromCep(calculatedCep),
                                      });

                                    return (
                                      <>
                                        <p className="text-[10px] text-[#26352c]/45">
                                          Preço cheio{" "}
                                          <span className="font-medium text-[#26352c]/65">
                                            {formatMoney(
                                              option.priceCents
                                            )}
                                          </span>
                                        </p>

                                        <p className="mt-0.5 text-[10px] text-[#46644f]">
                                          Benefício Bio{" "}
                                          <span className="font-medium">
                                            −{" "}
                                            {formatMoney(
                                              optionBenefitCents
                                            )}
                                          </span>
                                        </p>

                                        <p className="mt-1 text-xs font-semibold text-[#26352c]">
                                          Você paga{" "}
                                          {optionCustomerCents ===
                                          0 ? (
                                            <span className="text-[#46644f]">
                                              Grátis
                                            </span>
                                          ) : (
                                            formatMoney(
                                              optionCustomerCents
                                            )
                                          )}
                                        </p>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  ) : null}


                </div>

                <details
                  className="rounded-2xl border border-[#26352c]/10 bg-[#f8f5ee] p-5"
                  open={Boolean(appliedCoupon || appliedPartnerCoupon || couponCode || partnerCouponCode)}
                  data-testid="cupom-recolhido"
                >
                  <summary className="cursor-pointer text-sm font-medium text-[#46644f]">Tem cupom de desconto?</summary>
                  <div className="mt-3">
                  <label className="text-sm font-medium">
                    Cupom de desconto
                  </label>

                  <div className="mt-2 flex gap-2">
                    <input
                      name="coupon"
                      value={couponCode}
                      onChange={(event) => {
                        setCouponCode(
                          event.target.value
                        );
                        setCouponError("");
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleApplyCommercialCoupon();
                        }
                      }}
                      className="min-w-0 flex-1 rounded-full border border-[#26352c]/15 bg-white px-4 py-3 text-sm outline-none"
                      placeholder="Digite seu cupom"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        void handleApplyCommercialCoupon()
                      }
                      disabled={
                        loadingCoupon ||
                        couponBusy ||
                        !couponCode.trim() ||
                        !quote
                      }
                      className="rounded-full border border-[#26352c]/20 px-5 py-3 text-xs font-medium transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {loadingCoupon
                        ? "Validando..."
                        : "Aplicar"}
                    </button>
                  </div>

                  {couponError ? (
                    <p className="mt-2 text-xs leading-5 text-red-700">
                      {couponError}
                    </p>
                  ) : null}

                  {appliedCoupon ? (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 text-xs">
                      <div>
                        <strong className="block font-medium">
                          {appliedCoupon.code}
                        </strong>
                        <span className="text-[#26352c]/55">
                          {singleCoupon && !commercialInUse ? (
                            `Cupom comercial · ${couponNotUsedText}`
                          ) : (
                            <>
                              Cupom comercial · −{" "}
                              {formatMoney(
                                couponDiscountCents
                              )}
                            </>
                          )}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={removeCommercialCoupon}
                        className="text-[#26352c]/55 underline underline-offset-2"
                      >
                        Remover
                      </button>
                    </div>
                  ) : null}

                  <div className="mt-4 border-t border-[#26352c]/10 pt-4">
                    <label className="text-sm font-medium">
                      Cupom UGC/parceira
                    </label>

                    <p className="mt-1 text-[11px] leading-5 text-[#26352c]/45">
                      Recebeu um código de uma parceira? Digite aqui.
                    </p>

                    <div className="mt-2 flex gap-2">
                      <input
                        name="partnerCoupon"
                        value={partnerCouponCode}
                        onChange={(event) => {
                          setPartnerCouponCode(
                            event.target.value
                          );
                          setPartnerCouponError("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleApplyPartnerCoupon();
                          }
                        }}
                        className="min-w-0 flex-1 rounded-full border border-[#26352c]/15 bg-white px-4 py-3 text-sm outline-none"
                        placeholder="Digite o cupom da parceira"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          void handleApplyPartnerCoupon()
                        }
                        disabled={
                          loadingPartnerCoupon ||
                          couponBusy ||
                          !partnerCouponCode.trim() ||
                          !quote
                        }
                        className="rounded-full border border-[#26352c]/20 px-5 py-3 text-xs font-medium transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {loadingPartnerCoupon
                          ? "Validando..."
                          : "Aplicar"}
                      </button>
                    </div>

                    {partnerCouponError ? (
                      <p className="mt-2 text-xs leading-5 text-red-700">
                        {partnerCouponError}
                      </p>
                    ) : null}
                  </div>

                  {appliedPartnerCoupon ? (
                    <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 text-xs">
                      <div>
                        <strong className="block font-medium">
                          {appliedPartnerCoupon.code}
                        </strong>
                        <span className="text-[#26352c]/55">
                          {singleCoupon && !partnerInUse
                            ? `Cupom UGC/parceira · ${couponNotUsedText}`
                            : `Cupom UGC/parceira · − ${formatMoney(partnerCouponDiscountCents)}`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={removePartnerCoupon}
                        className="text-[#26352c]/55 underline underline-offset-2"
                      >
                        Remover
                      </button>
                    </div>
                  ) : null}


                  {couponNotice ? (
                    <p className="mt-3 rounded-xl border border-[#26352c]/15 bg-white px-3 py-3 text-xs leading-5 text-[#26352c]/75" role="status" aria-live="polite" data-testid="cupom-trocado">
                      {couponNotice}
                    </p>
                  ) : null}

                  {couponChoiceText && appliedCoupon && appliedPartnerCoupon ? (
                    <div className="mt-3 rounded-xl border border-[#26352c]/15 bg-white px-3 py-3 text-xs leading-5 text-[#26352c]/75" role="alert" data-testid="cupom-escolha">
                      <p>{couponChoiceText}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={removePartnerCoupon} className="rounded-full border border-[#26352c]/20 px-4 py-2 font-medium">
                          Usar {appliedCoupon.code}
                        </button>
                        <button type="button" onClick={removeCommercialCoupon} className="rounded-full border border-[#26352c]/20 px-4 py-2 font-medium">
                          Usar {appliedPartnerCoupon.code}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {comboInCart || singleCouponText ? (
                    <div className="mt-3 rounded-xl border border-[#26352c]/15 bg-white px-3 py-3 text-xs leading-5 text-[#26352c]/75" role="status" aria-live="polite" data-testid="cupom-x-combo">
                      {singleCouponText ? (
                        <>
                          <p className="text-[13px] font-semibold text-[#26352c]">
                            <span aria-hidden="true">{singleCoupon?.versusCombo?.status === "needs-shipping" ? "ⓘ " : "✓ "}</span>
                            {singleCouponText.title}
                          </p>
                          {singleCouponText.lines.map((line) =>
                            line === COMBO_COUPON_FIXED_TEXT ? (
                              <p key={line} className="mt-2 text-[11px] text-[#26352c]/55">{line}</p>
                            ) : (
                              <p key={line} className="mt-1">{line}</p>
                            )
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-[#26352c]/60">{COMBO_COUPON_FIXED_TEXT}</p>
                      )}
                    </div>
                  ) : null}

                  <p className="mt-3 text-[11px] leading-5 text-[#26352c]/45">
                    {quote?.singleCoupon
                      ? ONE_COUPON_HELP_TEXT
                      : "Você pode usar 1 cupom comercial e 1 cupom de parceira/UGC no mesmo pedido. O cupom vale em cima das promoções do site."}
                  </p>
                </div>
                </details>
              </div>
            </section>

            <section
              id="bio-payment-section"
              className="rounded-[28px] border border-[#26352c]/10 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#26352c]/45">
                    Etapa 4
                  </p>

                  <h2 className="mt-1 text-xl font-medium">
                    Pagamento
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-[#26352c]/60">
                    Escolha como deseja pagar o seu pedido.
                  </p>
                </div>

                <span className="rounded-full bg-[#f2f4ef] px-3 py-1.5 text-xs font-medium text-[#46644f]">
                  Pagamento seguro
                </span>
              </div>

              <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    if (paymentLocked) return;
                    markStep("pagamento");
                    setPaymentMethod("pix");
                  }}
                  aria-pressed={paymentMethod === "pix"}
                  disabled={paymentLocked && paymentMethod !== "pix"}
                  data-testid="forma-pix"
                  className={`relative min-h-36 rounded-2xl border p-5 text-left transition ${
                    paymentMethod === "pix"
                      ? "border-[#46644f] bg-[#f5f7f2] shadow-sm"
                      : paymentLocked
                        ? "cursor-not-allowed border-[#26352c]/10 bg-white opacity-45"
                        : "border-[#26352c]/10 bg-white hover:border-[#46644f]/50"
                  }`}
                >
                  {paymentMethod === "pix" ? (
                    <span className="absolute right-4 top-4 rounded-full bg-[#46644f] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white">
                      Selecionado
                    </span>
                  ) : null}

                  <div className="text-2xl">⚡</div>

                  <p className="mt-4 font-medium">
                    Pix
                  </p>

                  <p className="mt-1 max-w-xs text-sm leading-5 text-[#26352c]/55">
                    Pagamento à vista com QR Code e Pix Copia e Cola.
                  </p>

                  {pixSavingsCents > 0 ? (
                    <p className="mt-2 text-sm font-semibold text-[#46644f]" data-testid="pix-economia">
                      {formatMoney(pixSavingsCents)} a menos no Pix
                    </p>
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (paymentLocked) return;
                    markStep("pagamento");
                    setPaymentMethod("card");
                  }}
                  aria-pressed={paymentMethod === "card"}
                  disabled={paymentLocked && paymentMethod !== "card"}
                  data-testid="forma-card"
                  className={`relative min-h-36 rounded-2xl border p-5 text-left transition ${
                    paymentMethod === "card"
                      ? "border-[#46644f] bg-[#f5f7f2] shadow-sm"
                      : paymentLocked
                        ? "cursor-not-allowed border-[#26352c]/10 bg-white opacity-45"
                        : "border-[#26352c]/10 bg-white hover:border-[#46644f]/50"
                  }`}
                >
                  {paymentMethod === "card" ? (
                    <span className="absolute right-4 top-4 rounded-full bg-[#46644f] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white">
                      Selecionado
                    </span>
                  ) : null}

                  <div className="text-2xl">💳</div>

                  <p className="mt-4 font-medium">
                    Cartão de crédito
                  </p>

                  <p className="mt-1 max-w-xs text-sm leading-5 text-[#26352c]/55">
                    Pagamento com cartão de crédito. Consulte as opções de parcelamento na próxima etapa.
                  </p>
                </button>
              </div>

              {paymentLocked && pendingOrderStatus !== "paid" ? (
                <div className="mt-4 rounded-2xl border border-[#26352c]/10 bg-[#f7f4ed] p-4 text-sm leading-5 text-[#26352c]/75" data-testid="forma-travada">
                  <p>
                    Este pedido foi criado para pagamento com {paymentMethod === "pix" ? "Pix" : "cartão de crédito"}.
                  </p>
                  <button
                    type="button"
                    onClick={switchPaymentMethod}
                    className="mt-3 rounded-full border border-[#46644f]/40 bg-white px-4 py-2.5 text-sm font-medium text-[#26352c] transition hover:bg-[#f5f7f2]"
                    data-testid="trocar-forma"
                  >
                    {paymentMethod === "pix" ? "Prefiro pagar com cartão" : "Prefiro pagar com Pix"}
                  </button>
                </div>
              ) : null}
            </section>
          </form>

          <aside className="h-fit rounded-[28px] border border-[#26352c]/10 bg-white p-6 shadow-sm lg:sticky lg:top-6">
            <h2 className="text-xl font-medium">
              Resumo do pedido
            </h2>

            <CheckoutBenefitsBar benefits={checkoutBenefits} className="mt-4" />

            {orderError ? (
              <div className="mt-4 rounded-2xl bg-red-50 p-4 text-sm leading-5 text-red-900">
                {orderError}
              </div>
            ) : null}

            {error ? (
              <div className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-900">
                {error}
              </div>
            ) : null}

            <div className="mt-6 space-y-4">
              {quote?.items.map(
                (item) => {
                  // Nome completo (tipo + nome + linha + volume) e foto pelo catálogo.
                  const display = cartItemDisplay({
                    slug: item.productSlug,
                    name: item.name,
                    image: cartImages[item.productSlug],
                  });

                  return (
                  <div
                    key={item.productSlug}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-3 text-[#26352c]/70">
                      {display.image ? (
                        <span className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f2eee5]">
                          <FotoLeve src={display.image} alt="" size={56} className="h-full w-full object-contain p-1" />
                        </span>
                      ) : null}
                      <span className="min-w-0">
                        {item.qty}×{" "}
                        {display.name}
                      </span>
                    </span>

                    <strong className="shrink-0 font-medium">
                      {campaignWins && item.sitePriceCents && item.sitePriceCents > item.unitPriceCents ? (
                        <s className="mr-1.5 text-xs text-[#26352c]/50">{formatMoney(item.sitePriceCents * item.qty)}</s>
                      ) : null}
                      {formatMoney(
                        (campaignWins ? item.unitPriceCents : item.sitePriceCents ?? item.unitPriceCents) *
                          item.qty
                      )}
                    </strong>
                  </div>
                  );
                }
              )}
            </div>

            {comboUpsell ? (
              <div className="mt-4 rounded-2xl border-2 border-[#c39745] bg-[#fffaf1] p-3 text-sm leading-5 text-[#26352c]" data-testid="sacola-combo-maior">
                <p className="font-extrabold">Complete o combo {comboUpsell.title}</p>
                <p className="mt-1 text-[#26352c]/75">
                  Leve também {comboUpsell.addSlugs.map(upsellName).join(" e ")}: fica o combo {comboUpsell.productSlugs.map(upsellName).join(" + ")}, com frete econômico grátis. Sua sacola passa de {formatMoney(comboUpsell.currentTotalCents)} para {formatMoney(comboUpsell.newTotalCents)}.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    applyComboUpsell({
                      code: comboUpsell.code,
                      productSlugs: comboUpsell.productSlugs,
                      add: comboUpsell.addSlugs.map((slug) => ({ productSlug: slug, name: upsellName(slug), image: getProduct(slug)?.image || null })),
                      replacesOfferId: comboUpsell.replacesOfferId,
                    })
                  }
                  className="mt-2 min-h-[44px] w-full rounded-full bg-[#a0742b] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#8b6524]"
                  data-testid="sacola-combo-maior-botao"
                >
                  Adicionar e levar o combo
                </button>
              </div>
            ) : null}

            {couponDiscountCents > 0 ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]">
                <span>Cupom comercial</span>
                <strong className="font-medium">
                  − {formatMoney(couponDiscountCents)}
                </strong>
              </div>
            ) : null}

            {partnerCouponDiscountCents > 0 ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]">
                <span>Cupom UGC/parceira</span>
                <strong className="font-medium">
                  − {formatMoney(partnerCouponDiscountCents)}
                </strong>
              </div>
            ) : null}
            <div className="my-6 h-px bg-[#26352c]/10" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-5">
                <span className="text-[#26352c]/60">
                  Subtotal
                </span>

                <strong className="font-medium">
                  {quote
                    ? formatMoney(
                        quote.grossSubtotalCents
                      )
                    : loading
                      ? "Calculando..."
                      : "—"}
                </strong>
              </div>

              {pricingQuote?.offerBreakdown?.map(
                (offer, index) => (
                  <div
                    key={
                      offer.code ??
                      index
                    }
                    className="flex justify-between gap-5 text-[#46644f]"
                  >
                    <span>
                      {offer.label ||
                        "Desconto de combo"}
                    </span>

                    <strong className="font-medium">
                      −{" "}
                      {formatMoney(
                        offer.discountCents
                      )}
                    </strong>
                  </div>
                )
              )}

              <div className="flex justify-between gap-5 text-[#26352c]/55">
                <span>
                  Entrega

                  {selectedShipping ? (
                    <span className="mt-0.5 block text-[10px]">
                      {selectedShipping.serviceName}
                    </span>
                  ) : null}
                </span>

                <span
                  className={
                    hasFreeShipping &&
                    selectedShipping
                      ? "font-medium text-[#46644f]"
                      : ""
                  }
                >
                  {loadingShipping
                    ? "Calculando..."
                    : selectedShipping
                      ? customerShippingCents === 0
                        ? "Grátis"
                        : formatMoney(
                            customerShippingCents
                          )
                      : "A calcular"}
                </span>
              </div>
            </div>

            {campaignWins && quote?.campaign ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]" data-testid="desconto-campanha">
                <span>{quote.campaign.priceLabel}</span>
                <strong className="font-medium">− {formatMoney(campaignSavingsCents)}</strong>
              </div>
            ) : null}

            {couponDiscountCents > 0 ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]">
                <span>Cupom comercial</span>
                <strong className="font-medium">
                  − {formatMoney(couponDiscountCents)}
                </strong>
              </div>
            ) : null}

            {partnerCouponDiscountCents > 0 ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]">
                <span>Cupom UGC/parceira</span>
                <strong className="font-medium">
                  − {formatMoney(partnerCouponDiscountCents)}
                </strong>
              </div>
            ) : null}
            {appliedStoreCredit ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]" data-testid="linha-saldo-academia">
                <span>
                  Saldo da Academia ({appliedStoreCredit.code})
                  {!pendingOrderId ? (
                    <button
                      type="button"
                      onClick={() => {
                        resetPendingCardAttempt();
                        setAppliedStoreCredit(null);
                        setCouponError("");
                      }}
                      className="ml-2 text-xs underline text-[#26352c]/55"
                    >
                      remover
                    </button>
                  ) : null}
                </span>
                <strong className="font-medium">
                  {storeCreditSplit
                    ? `− ${formatMoney(storeCreditSplit.creditCents)}`
                    : `até ${formatMoney(appliedStoreCredit.valueCents)}`}
                </strong>
              </div>
            ) : null}
            {pixDiscountAppliedCents > 0 ? (
              <div className="mb-3 flex justify-between gap-5 text-sm text-[#46644f]" data-testid="linha-desconto-pix">
                <span>Desconto no Pix</span>
                <strong className="font-medium">
                  − {formatMoney(pixDiscountAppliedCents)}
                </strong>
              </div>
            ) : null}
            <div className="my-6 h-px bg-[#26352c]/10" />

                        <div className="mb-5 rounded-2xl bg-[#f5f7f2] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#26352c]/45">
                Forma de pagamento selecionada
              </p>

              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <strong className="font-medium">
                  {paymentMethod === "pix"
                    ? "⚡ Pix"
                    : "💳 Cartão de crédito"}
                </strong>

                <span className="text-right text-[#26352c]/55">
                  {paymentMethod === "pix"
                    ? pixSavingsCents > 0
                      ? `À vista · ${formatMoney(pixSavingsCents)} a menos`
                      : "À vista"
                    : "Parcelamento conforme adquirente"}
                </span>
              </div>
            </div>
{!pendingOrderId && quote ? (
              <div className="mb-5" data-testid="sugestoes-resumo-checkout">
                <CartShippingSuggestions baseCents={shippingBaseCents} variant="compact" />
              </div>
            ) : null}

            <div className="flex items-end justify-between gap-5">
              <span className="font-medium">
                  Total
                </span>

              <strong className="text-2xl font-medium">
                {quote
                  ? formatMoney(
                        checkoutTotalCents
                      )
                  : loading
                    ? "..."
                    : "—"}
              </strong>
            </div>

            {pendingOrderId && <TrackOrderCard orderId={pendingOrderId} />}
            {pendingOrderId && <AdsPurchaseTag orderId={pendingOrderId} active={pendingOrderStatus === "paid"} />}
            {pendingOrderId && <PurchaseMeasurement orderId={pendingOrderId} active={pendingOrderStatus === "paid"} />}


            {pendingOrderId ? (

              <div

                id="bio-payment-pending-state"
                className="mt-6 scroll-mt-6 rounded-2xl border border-[#46644f]/20 bg-[#f5f7f2] p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#46644f] text-sm text-white">
                    ✓
                  </div>

                  <div>
                    <p className="font-medium text-[#26352c]">
                      {paymentMethod === "card" &&
                      pendingOrderStatus !== "paid"
                        ? "Pagamento pronto"
                        : "Pedido criado"}
                    </p>

                    <p className="mt-1 text-sm leading-5 text-[#26352c]/60">
                      {pendingOrderStatus === "paid"
                        ? "Pagamento confirmado."
                        : paymentMethod === "pix"
                          ? "Aguardando pagamento via Pix."
                          : "Preencha os dados do cartão abaixo para concluir sua compra."}
                    </p>

                    <p className="mt-2 text-xs text-[#26352c]/45">
                      Pedido {pendingOrderId}
                    </p>

                    {pendingOrderStatus !== "paid" ? (
                      <p className="mt-3 text-xs leading-5 text-[#26352c]/45">
                        Estamos acompanhando automaticamente o status do pagamento.
                      </p>
                    ) : null}
                    {paymentMethod === "card" &&
                    pendingOrderStatus !== "paid" &&
                    (!cardOrderTotalCents || !cardPayerEmail) ? (
                      <div className="mt-5 border-t border-[#26352c]/10 pt-5">
                        <p className="text-sm leading-5 text-[#26352c]/65">
                          Esta tentativa de pagamento não pode ser retomada.
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            window.sessionStorage.removeItem(
                              "bio-payment-pending"
                            );
                            setPendingOrderId(null);
                            setPendingOrderStatus(null);
                            setCardOrderTotalCents(null);
                            setCardPayerEmail("");
                            setOrderError("");
                          }}
                          className="mt-3 w-full rounded-full border border-[#46644f]/30 bg-white px-4 py-3 text-sm font-medium text-[#26352c] transition hover:bg-[#f5f7f2]"
                        >
                          Fazer nova tentativa de pagamento
                        </button>
                      </div>
                    ) : null}

                    {paymentMethod === "pix" &&
                    pendingOrderStatus !== "paid" ? (
                      <div className="mt-5 border-t border-[#26352c]/10 pt-5">
                        {loadingPix ? (
                          <div className="rounded-xl bg-white/70 p-4 text-sm text-[#26352c]/60">
                            Gerando seu Pix...
                          </div>
                        ) : null}

                        {pixError ? (
                          <div className="rounded-xl border border-red-900/10 bg-white p-4">
                            <p className="text-sm font-medium text-[#26352c]">
                              Não foi possível carregar o Pix.
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#26352c]/55">
                              {pixError}
                            </p>

                            <button
                              type="button"
                              onClick={() => {
                                setPixError("");
                                setPixPayment(null);
                                setPixRetryNonce(
                                  (value) => value + 1
                                );
                              }}
                              disabled={loadingPix}
                              className="mt-4 w-full rounded-full border border-[#26352c]/20 bg-[#26352c] px-4 py-3 text-xs font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {loadingPix
                                ? "Tentando novamente..."
                                : "Tentar gerar Pix novamente"}
                            </button>
                          </div>
                        ) : null}

                        {pixPayment ? (
                          <div className="space-y-4">
                            <PixPayBox code={pixPayment.qrCode} fallbackImageUrl={pixPayment.qrImageUrl} onCopied={() => marcarEtapa("pix_copiado", undefined, pendingOrderId)} />

                            {pixPayment.expiresAt ? (
                              <p className="text-center text-xs text-[#26352c]/45">
                                Esta cobrança possui prazo de expiração definido pelo provedor.
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            <CheckoutBenefitsBar benefits={checkoutBenefits} variant="compact" className="mt-6" />

            <button
              type="submit"
              form="bio-checkout-form"
              disabled={submitDisabled}
              data-botao-pagar
              onClick={() => {
                markStep("pagamento");
                marcarEtapa("forma_escolhida", paymentMethod === "card" ? "cartao" : "pix");
              }}
              className="mt-3 w-full rounded-full bg-[#26352c] px-6 py-3.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitLabel}
            </button>

            {submitHint ? (
              <p className="mt-2 text-center text-xs font-semibold text-[#8a5a12]" data-testid="motivo-botao-apagado">
                {submitHint}
              </p>
            ) : null}

            <p className="mt-3 text-center text-xs leading-5 text-[#26352c]/45">
              {pendingOrderId
                ? pendingOrderStatus === "paid"
                  ? "Pagamento confirmado."
                  : "Sua compra ainda não foi confirmada. Conclua o pagamento abaixo ou continue comprando."
                : "O pedido será criado com os valores, descontos e entrega confirmados acima."}
            </p>
          </aside>
        </div>
      </div>

      {/* Celular: total e botão de continuar sempre à vista (o botão do resumo fica no fim da página). */}
      {!pendingOrderId ? (
        <div
          className="fixed inset-x-0 bottom-0 z-[65] border-t border-[#26352c]/10 bg-white/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_24px_rgba(38,53,44,0.12)] backdrop-blur lg:hidden"
          data-testid="barra-checkout-fixa"
        >
          {fixedBarAlert ? (
            <p
              role="alert"
              data-testid="erro-barra-fixa"
              className="mx-auto mb-2 max-w-[560px] rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold leading-5 text-red-900"
            >
              {fixedBarAlert}
            </p>
          ) : null}
          <div className="mx-auto flex max-w-[560px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#26352c]/50">Total</p>
              <p className="text-lg font-semibold leading-tight">{quote ? formatMoney(checkoutTotalCents) : loading ? "..." : "—"}</p>
              {submitHint && !fixedBarAlert ? <p className="truncate text-[11px] font-semibold text-[#8a5a12]">{submitHint}</p> : null}
            </div>
            <button
              type="submit"
              form="bio-checkout-form"
              disabled={submitDisabled}
              data-botao-pagar
              onClick={() => {
                markStep("pagamento");
                marcarEtapa("forma_escolhida", paymentMethod === "card" ? "cartao" : "pix");
              }}
              className="shrink-0 rounded-full bg-[#26352c] px-6 py-3.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
              data-testid="continuar-fixo"
            >
              {submitLabel}
            </button>
          </div>
        </div>
      ) : null}

      {/* BIO_WIDE_CARD_PAYMENT_SECTION_V1 */}
      {pendingOrderId &&
      paymentMethod === "card" &&
      pendingOrderStatus !== "paid" &&
      cardOrderTotalCents &&
      cardPayerEmail ? (
        <section
          id="bio-card-payment-section"
          className="mx-auto mt-8 w-full max-w-5xl scroll-mt-6 px-4 sm:px-6 lg:px-8"
        >
          <div className="rounded-[28px] border border-[#26352c]/10 bg-white p-4 shadow-[0_18px_60px_rgba(38,53,44,0.08)] sm:p-6 lg:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8b7445]">
                Finalize seu pagamento
              </p>

              <h2 className="mt-2 text-2xl font-medium text-[#26352c]">
                Cartão de crédito
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#26352c]/60">
                Preencha os dados do cartão e escolha as parcelas em ambiente seguro.
              </p>
            </div>

          {/* BIO_CONTINUE_SHOPPING_CARD_BUTTON_V1 */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#756674]">
              Ainda não quer finalizar? Seu carrinho continuará disponível.
            </p>

            <button
              type="button"
              onClick={continueShoppingFromCard}
              className="rounded-full border border-[#422347] bg-white px-5 py-2.5 text-sm font-extrabold text-[#422347] transition hover:bg-[#f7f1f5]"
            >
              ← Continuar comprando
            </button>
          </div>
            <MercadoPagoCardPayment
              orderId={pendingOrderId}
              amountCents={cardOrderTotalCents}
              payerEmail={cardPayerEmail}
              onStatusChange={(status) => {
                setPendingOrderStatus(status);
              }}
            />
          </div>
        </section>
      ) : null}
</main>
  );
}




