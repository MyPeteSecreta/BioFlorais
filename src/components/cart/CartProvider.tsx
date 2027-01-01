"use client";

import { trackEvent } from "@/lib/analytics-events";
import { googleAddToCartEvent, metaAddToCartEvent } from "@/lib/measurement";
import { trackGoogleFunnel, trackMetaWithServer } from "@/lib/measurement-client";
import { announceCartAdded } from "@/components/cart/cart-added";
import { funnelStep } from "@/lib/funnel-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const BIO_CART_STORAGE_KEY =
  "bioflorais-cart-v1";

export const BIO_COMBO_CODE =
  "BIO_SHAMPOO_CONDICIONADOR_10";

export interface CartItem {
  productSlug: string;
  name: string;
  qty: number;
  image?: string | null;
}

export interface CartOffer {
  id: string;
  code: string;
  productSlugs: string[];
  qty: number;
}

interface AddProductInput {
  productSlug: string;
  name: string;
  image?: string | null;
}

interface AddComboInput {
  shampoo: AddProductInput;
  conditioner: AddProductInput;
}

interface AddBundleInput {
  /** Código do combo de preço fechado (lib/commerce/combos.ts). */
  code: string;
  products: AddProductInput[];
}

interface CartState {
  items: CartItem[];
  offers: CartOffer[];
}

interface CartContextValue {
  items: CartItem[];
  offers: CartOffer[];
  itemCount: number;
  /** false até a sacola ser lida do navegador (no servidor e no 1º render): as páginas mostram "carregando", nunca "vazia". */
  hydrated: boolean;
  addProduct: (
    product: AddProductInput,
    quantity?: number,
    /** "sugestao": veio do cartão de sugestões do carrinho (mede como sugestao_adicionada, não como sacola da página de produto). */
    source?: "sugestao"
  ) => void;
  addCombo: (
    combo: AddComboInput
  ) => void;
  addBundle: (bundle: AddBundleInput) => void;
  /** Aviso da sacola (#120, só combo MAIOR): põe os produtos que faltam, tira 1 unidade do combo antigo (se houver) e marca o combo maior. */
  applyComboUpsell: (upsell: { code: string; productSlugs: string[]; add: AddProductInput[]; replacesOfferId: string | null }) => void;
  setQuantity: (
    productSlug: string,
    qty: number
  ) => void;
  removeProduct: (
    productSlug: string
  ) => void;
  clearCart: () => void;
}

const EMPTY_CART: CartState = {
  items: [],
  offers: [],
};

const CartContext =
  createContext<CartContextValue | null>(
    null
  );

function sanitizeState(
  value: unknown
): CartState {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return EMPTY_CART;
  }

  const candidate =
    value as Partial<CartState>;

  const items =
    Array.isArray(candidate.items)
      ? candidate.items.filter(
          (
            item
          ): item is CartItem =>
            Boolean(
              item &&
                typeof item.productSlug ===
                  "string" &&
                typeof item.name ===
                  "string" &&
                Number.isInteger(
                  item.qty
                ) &&
                item.qty > 0
            )
        )
      : [];

  const slugs =
    new Set(
      items.map(
        (item) =>
          item.productSlug
      )
    );

  const offers =
    Array.isArray(candidate.offers)
      ? candidate.offers.filter(
          (
            offer
          ): offer is CartOffer =>
            Boolean(
              offer &&
                typeof offer.id ===
                  "string" &&
                typeof offer.code ===
                  "string" &&
                Array.isArray(
                  offer.productSlugs
                ) &&
                offer.productSlugs
                  .length > 0 &&
                offer.productSlugs.every(
                  (slug) =>
                    typeof slug ===
                      "string" &&
                    slugs.has(slug)
                ) &&
                Number.isInteger(
                  offer.qty
                ) &&
                offer.qty > 0
            )
        )
      : [];

  return {
    items,
    offers,
  };
}

function addOne(
  items: CartItem[],
  product: AddProductInput
) {
  const existing =
    items.find(
      (item) =>
        item.productSlug ===
        product.productSlug
    );

  if (!existing) {
    return [
      ...items,
      {
        productSlug:
          product.productSlug,
        name:
          product.name,
        image:
          product.image ?? null,
        qty: 1,
      },
    ];
  }

  return items.map(
    (item) =>
      item.productSlug ===
      product.productSlug
        ? {
            ...item,
            qty:
              item.qty + 1,
          }
        : item
  );
}

function reconcileOffers(
  state: CartState
): CartState {
  const qtyMap =
    new Map(
      state.items.map(
        (item) => [
          item.productSlug,
          item.qty,
        ]
      )
    );

  const offers =
    state.offers.filter(
      (offer) =>
        // O mesmo produto pode entrar 2 vezes no combo (2 Flormed Pet, V4.2): conta cada vez. Faltou unidade = o combo sai.
        offer.productSlugs.every(
          (slug) =>
            (
              qtyMap.get(slug) ??
              0
            ) >= offer.qty * offer.productSlugs.filter((other) => other === slug).length
        )
    );

  return {
    ...state,
    offers,
  };
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [
    state,
    setState,
  ] =
    useState<CartState>(
      EMPTY_CART
    );

  const [
    hydrated,
    setHydrated,
  ] =
    useState(false);

  useEffect(() => {
    try {
      const raw =
        window.localStorage.getItem(
          BIO_CART_STORAGE_KEY
        );

      if (raw) {
        setState(
          sanitizeState(
            JSON.parse(raw)
          )
        );
      }
    } catch {
      setState(
        EMPTY_CART
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    window.localStorage.setItem(
      BIO_CART_STORAGE_KEY,
      JSON.stringify(state)
    );
  }, [
    hydrated,
    state,
  ]);

  const addProduct =
    useCallback(
      (
        product:
          AddProductInput,
        quantity: number = 1,
        source?: "sugestao"
      ) => {
        // Um clique em "adicionar" = UM evento "sacola", mesmo levando várias unidades (mede a decisão, não a quantidade).
        // Sugestão do carrinho conta como "sugestao_adicionada" (o funil ver_produto → sacola fica só com a página de produto).
        void trackEvent(source === "sugestao" ? "sugestao_adicionada" : "sacola");
        // Contagem interna anônima (só com a chave; a sacola do lojista é outra). A sacola da Bio não guarda preço.
        funnelStep("sacola", { product: product.productSlug });
        {
          // Meta AddToCart (só com o pixel carregado e o aceite de marketing; produto sensível não envia nada)
          const event = metaAddToCartEvent(product.productSlug);
          if (event) trackMetaWithServer(event.name, event.params);
        }
        // GA4 add_to_cart (só com o aceite de marketing; a sacola não guarda preço: vai o produto e a quantidade)
        trackGoogleFunnel(googleAddToCartEvent([{ slug: product.productSlug, name: product.name, qty: quantity }]));
        // Aviso "Adicionado ✓ — Ver sacola / Continuar comprando" (conversão, 10/12).
        announceCartAdded({ name: product.name, qty: quantity });
        setState(
          (current) =>
            reconcileOffers({
              ...current,
              items: Array.from({ length: Math.max(1, Math.floor(quantity)) }).reduce<typeof current.items>(
                (items) => addOne(items, product),
                current.items
              ),
            })
        );
      },
      []
    );

  const addCombo =
    useCallback(
      (
        combo:
          AddComboInput
      ) => {
        void trackEvent("sacola");
        funnelStep("sacola"); // contagem interna anônima (combo: sem produto)
        trackGoogleFunnel(
          googleAddToCartEvent([combo.shampoo, combo.conditioner].map((item) => ({ slug: item.productSlug, name: item.name })))
        );
        announceCartAdded({ name: `Combo ${combo.shampoo.name}`, qty: 1 });
        setState(
          (current) => {
            let items =
              addOne(
                current.items,
                combo.shampoo
              );

            items =
              addOne(
                items,
                combo.conditioner
              );

            const id =
              [
                BIO_COMBO_CODE,
                combo.shampoo
                  .productSlug,
                combo.conditioner
                  .productSlug,
              ].join(":");

            const existing =
              current.offers.find(
                (offer) =>
                  offer.id === id
              );

            const offers =
              existing
                ? current.offers.map(
                    (offer) =>
                      offer.id ===
                      id
                        ? {
                            ...offer,
                            qty:
                              offer.qty +
                              1,
                          }
                        : offer
                  )
                : [
                    ...current.offers,
                    {
                      id,
                      code:
                        BIO_COMBO_CODE,
                      productSlugs: [
                        combo.shampoo
                          .productSlug,
                        combo.conditioner
                          .productSlug,
                      ],
                      qty: 1,
                    },
                  ];

            return reconcileOffers({
              items,
              offers,
            });
          }
        );
      },
      []
    );

  // Combo de preço fechado: põe os produtos na sacola e guarda o combo escolhido (o preço é conferido no servidor).
  const addBundle = useCallback((bundle: AddBundleInput) => {
    void trackEvent("sacola");
    funnelStep("sacola"); // contagem interna anônima (combo: sem produto)
    trackGoogleFunnel(googleAddToCartEvent(bundle.products.map((item) => ({ slug: item.productSlug, name: item.name }))));
    announceCartAdded({ name: bundle.products.length > 1 ? `Combo com ${bundle.products.length} produtos` : (bundle.products[0]?.name ?? "Combo"), qty: 1 });
    setState((current) => {
      const items = bundle.products.reduce<CartItem[]>((list, product) => addOne(list, product), current.items);
      const productSlugs = bundle.products.map((product) => product.productSlug);
      const id = [bundle.code, ...productSlugs].join(":");
      const offers = current.offers.some((offer) => offer.id === id)
        ? current.offers.map((offer) => (offer.id === id ? { ...offer, qty: offer.qty + 1 } : offer))
        : [...current.offers, { id, code: bundle.code, productSlugs, qty: 1 }];

      return reconcileOffers({ items, offers });
    });
  }, []);

  // Combo maior (aviso da sacola, #120): sempre acrescenta produto; o servidor refaz a conta e o frete.
  const applyComboUpsell = useCallback((upsell: { code: string; productSlugs: string[]; add: AddProductInput[]; replacesOfferId: string | null }) => {
    void trackEvent("sacola");
    setState((current) => {
      const items = upsell.add.reduce<CartItem[]>((list, product) => addOne(list, product), current.items);
      const id = [upsell.code, ...upsell.productSlugs].join(":");
      const kept = current.offers
        .map((offer) => (offer.id === upsell.replacesOfferId ? { ...offer, qty: offer.qty - 1 } : offer))
        .filter((offer) => offer.qty > 0);
      const offers = kept.some((offer) => offer.id === id)
        ? kept.map((offer) => (offer.id === id ? { ...offer, qty: offer.qty + 1 } : offer))
        : [...kept, { id, code: upsell.code, productSlugs: [...upsell.productSlugs], qty: 1 }];

      return reconcileOffers({ items, offers });
    });
  }, []);

  const setQuantity =
    useCallback(
      (
        productSlug:
          string,
        qty:
          number
      ) => {
        setState(
          (current) => {
            const items =
              qty <= 0
                ? current.items.filter(
                    (item) =>
                      item.productSlug !==
                      productSlug
                  )
                : current.items.map(
                    (item) =>
                      item.productSlug ===
                      productSlug
                        ? {
                            ...item,
                            qty,
                          }
                        : item
                  );

            return reconcileOffers({
              ...current,
              items,
            });
          }
        );
      },
      []
    );

  const removeProduct =
    useCallback(
      (
        productSlug:
          string
      ) => {
        setState(
          (current) =>
            reconcileOffers({
              ...current,
              items:
                current.items.filter(
                  (item) =>
                    item.productSlug !==
                    productSlug
                ),
            })
        );
      },
      []
    );

  const clearCart =
    useCallback(
      () => {
        setState(
          EMPTY_CART
        );
      },
      []
    );

  const itemCount =
    useMemo(
      () =>
        state.items.reduce(
          (sum, item) =>
            sum + item.qty,
          0
        ),
      [state.items]
    );

  const value =
    useMemo(
      () => ({
        items:
          state.items,
        offers:
          state.offers,
        itemCount,
        hydrated,
        addProduct,
        addCombo,
        addBundle,
        applyComboUpsell,
        setQuantity,
        removeProduct,
        clearCart,
      }),
      [
        state,
        itemCount,
        hydrated,
        addProduct,
        addCombo,
        addBundle,
        applyComboUpsell,
        setQuantity,
        removeProduct,
        clearCart,
      ]
    );

  return (
    <CartContext.Provider
      value={value}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context =
    useContext(
      CartContext
    );

  if (!context) {
    throw new Error(
      "useCart deve ser usado dentro de CartProvider."
    );
  }

  return context;
}
