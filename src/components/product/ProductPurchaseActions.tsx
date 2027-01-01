"use client";

/**
 * Compra na página de produto (B2C): quantidade, "Adicionar à sacola" / "Comprar agora", frete e prazo para o CEP, "leve N e ganhe
 * frete grátis", selos de confiança e "como usar" curto. No celular o botão "Adicionar à sacola" fica FIXO no rodapé, com o preço.
 * Todas as formas de adicionar passam pelo mesmo addProduct do carrinho (que dispara o evento "sacola").
 */

import { useState } from "react";

import { useCampaign } from "@/components/campaign/useCampaign";
import { useCart } from "@/components/cart/CartProvider";
import ProductShippingEstimate from "@/components/product/ProductShippingEstimate";
import ComboSuggestionsV42, { comboV42Numbers, type ComboV42Item, type ComboV42View } from "@/components/product/ComboSuggestionsV42";
import TwoFloralsHighlight from "@/components/product/TwoFloralsHighlight";
import FlormedPairHighlight from "@/components/product/FlormedPairHighlight";
import { COMBO_V42_DOIS_FLORAIS, COMBO_V42_FLORMED_FLORAL, FLORMED_PET_V42, PET_DROPS_V42 } from "@/lib/commerce/combos-v42";
import WhatsAppHelp from "@/components/layout/WhatsAppHelp";
import { productWhatsappMessage } from "@/lib/whatsapp";
import { installmentsHint } from "@/lib/checkout/installments";
import { campaignUnitPriceCents } from "@/lib/campaign/esquenta-black";
import { freeShippingKitDisplay, pixPrice, type TrustBadge } from "@/lib/product-conversion";
import { twoFloralsShippingLine } from "@/lib/content/human-floral-extras";

interface Props {
  product: {
    productSlug: string;
    name: string;
    image?: string | null;
  };
  priceCents?: number | null;
  badges?: TrustBadge[];
  howToUse?: string | null;
  /** false = sem o quadro "Leve N e ganhe frete grátis" (Flormed e florais). */
  showKit?: boolean;
  /** Combos V4.2 da página ("Veja mais 3 sugestões"); null = a página não tem. */
  combosV42?: { combos: ComboV42View[]; items: Record<string, ComboV42Item>; couponNote?: boolean } | null;
}

const brl = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export default function ProductPurchaseActions({ product, priceCents = null, badges = [], howToUse = null, showKit = true, combosV42 = null }: Props) {
  const { addProduct, addBundle } = useCart();
  // Combo V4.2 escolhido (null = avulso) e as versões escolhidas em cada combo.
  const [picked, setPicked] = useState<number | null>(null);
  const [choices, setChoices] = useState<string[][]>(() => (combosV42?.combos ?? []).map((combo) => [...combo.slugs]));
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState<"single" | "kit" | "dois" | "par" | null>(null);

  // Esquenta/Black: preço com desconto na tela; o frete grátis (R$ 70) e a quantidade do combo seguem o preço PRATICADO (Luis, 22/11).
  const phase = useCampaign();
  const salePriceCents = priceCents ? campaignUnitPriceCents(priceCents, phase, product.productSlug) : null;
  const kit = showKit ? freeShippingKitDisplay(priceCents, salePriceCents) : null;
  const chosenCombo = combosV42 && picked !== null ? combosV42.combos[picked] : null;
  const comboSlugs = chosenCombo && picked !== null ? choices[picked] ?? chosenCombo.slugs : null;
  const comboNumbers = chosenCombo && comboSlugs && combosV42 ? comboV42Numbers(comboSlugs, chosenCombo.percent, combosV42.items) : null;
  // Preço do botão fixo e do celular: o do combo (x quantidade) quando há combo; senão o do frasco.
  const shownUnitCents = comboNumbers ? comboNumbers.priceCents : salePriceCents;
  const pix = pixPrice(comboNumbers ? comboNumbers.priceCents * quantity : salePriceCents);

  // "Dois florais" em destaque (BIO-2602): fica fora da lista "Veja mais sugestões"; a lista usa os índices dos outros combos.
  const allCombos = combosV42?.combos ?? [];
  const duoIndex = allCombos.findIndex((combo) => combo.code === COMBO_V42_DOIS_FLORAIS);
  // "Flormed Pet + Floral Pet" (#120): na página do floral pet em gotas fica aberto, depois dos botões do avulso (fora da lista).
  const isPetDrops = PET_DROPS_V42.includes(product.productSlug);
  const pairIndex = isPetDrops ? allCombos.findIndex((combo) => combo.code === COMBO_V42_FLORMED_FLORAL) : -1;
  const restIndexes = allCombos.map((_, index) => index).filter((index) => index !== duoIndex && index !== pairIndex);
  // Página do Flormed Pet (#120): os combos já abertos, sem tocar em "Ver".
  const startOpen = FLORMED_PET_V42.includes(product.productSlug);

  function pickCombo(index: number | null) {
    setPicked(index);
    setQuantity(1);
  }

  function swapCombo(comboIndex: number, slot: number, slug: string) {
    setChoices((current) => current.map((list, index) => (index === comboIndex ? list.map((item, i) => (i === slot ? slug : item)) : list)));
  }

  function addMany(count: number) {
    addProduct(product, count);
  }

  function flash(kind: "single" | "kit" | "dois" | "par") {
    setAdded(kind);
    window.setTimeout(() => setAdded(null), 1400);
  }

  function addComboOrProduct() {
    if (chosenCombo && comboSlugs && combosV42) {
      const products = comboSlugs.map((slug) => ({ productSlug: slug, name: combosV42.items[slug]?.label ?? slug, image: combosV42.items[slug]?.image ?? null }));
      for (let i = 0; i < quantity; i += 1) addBundle({ code: chosenCombo.code, products });
      return;
    }

    addMany(quantity);
  }

  function handleAdd() {
    addComboOrProduct();
    flash("single");
  }

  function handleBuyNow() {
    addComboOrProduct();
    window.location.href = "/checkout";
  }

  function handleTwoFlorals() {
    if (!combosV42 || duoIndex < 0) return;

    const duo = combosV42.combos[duoIndex];
    const slugs = choices[duoIndex] ?? duo.slugs;
    const products = slugs.map((slug) => ({ productSlug: slug, name: combosV42.items[slug]?.label ?? slug, image: combosV42.items[slug]?.image ?? null }));
    addBundle({ code: duo.code, products });
    flash("dois");
  }

  function handleFlormedPair() {
    if (!combosV42 || pairIndex < 0) return;

    const pair = combosV42.combos[pairIndex];
    const products = pair.slugs.map((slug) => ({ productSlug: slug, name: combosV42.items[slug]?.label ?? slug, image: combosV42.items[slug]?.image ?? null }));
    addBundle({ code: pair.code, products });
    flash("par");
  }

  function handleKit() {
    if (!kit) return;

    addMany(kit.qty);
    flash("kit");
  }

  return (
    <div className="mt-5 lg:mt-8">
      {combosV42 && duoIndex >= 0 ? (
        <TwoFloralsHighlight
          combo={combosV42.combos[duoIndex]}
          items={combosV42.items}
          slugs={choices[duoIndex] ?? combosV42.combos[duoIndex].slugs}
          added={added === "dois"}
          onSwap={(slot, slug) => swapCombo(duoIndex, slot, slug)}
          onTake={handleTwoFlorals}
        />
      ) : null}

      {combosV42 && restIndexes.length > 0 ? (
        <ComboSuggestionsV42
          combos={restIndexes.map((index) => combosV42.combos[index])}
          items={combosV42.items}
          picked={picked !== null && restIndexes.includes(picked) ? restIndexes.indexOf(picked) : null}
          choices={restIndexes.map((index) => choices[index] ?? combosV42.combos[index].slugs)}
          onPick={(index) => pickCombo(index === null ? null : restIndexes[index])}
          onSwap={(index, slot, slug) => swapCombo(restIndexes[index], slot, slug)}
          couponNote={Boolean(combosV42.couponNote)}
          startOpen={startOpen}
        />
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-testid="frete-gratis-linha">
        <span className="font-semibold text-[#8b6524]">{chosenCombo ? "Frete grátis no combo" : ((duoIndex < 0 ? twoFloralsShippingLine(product.productSlug, priceCents) : null) ?? "Frete grátis a partir de R$ 70")}</span>
        <span className="text-[#6c5b69]">· na modalidade econômica</span>
      </div>

      {salePriceCents ? (
        <p className="-mt-1 mb-3 text-sm text-[#6c5b69]" data-testid="parcelamento-cartao">
          {installmentsHint((shownUnitCents ?? salePriceCents) * quantity)}
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2" data-testid="selos-confianca">
        {badges.map((badge) => (
          <span key={badge.key} className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d6df] bg-white px-3 py-1.5 text-xs font-bold text-[#55245f]">
            <span aria-hidden className="text-[#a0742b]">
              ✓
            </span>
            {badge.label}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center overflow-hidden rounded-full border border-[#d9c7dc] bg-white">
          <button type="button" aria-label="Diminuir quantidade" onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="h-12 w-14 text-xl text-[#63326d] transition hover:bg-[#faf6f8]">
            −
          </button>
          <span className="min-w-12 text-center font-bold text-[#422347]" data-testid="quantidade">
            {quantity}
          </span>
          <button type="button" aria-label="Aumentar quantidade" onClick={() => setQuantity((current) => current + 1)} className="h-12 w-14 text-xl text-[#63326d] transition hover:bg-[#faf6f8]">
            +
          </button>
        </div>
        <p className="text-sm font-bold text-[#5d465b]">{chosenCombo ? "Quantidade de combos" : "Quantidade"}</p>
        {comboNumbers ? (
          <p className="w-full text-sm font-extrabold text-[#55245f]" data-testid="combo-v42-total">
            Total {brl(comboNumbers.priceCents * quantity)}
            {pix ? <span className="ml-2 text-xs font-bold text-[#1f6b3a]">{brl(pix.priceCents)} no Pix</span> : null}
          </p>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={handleAdd} className="rounded-full bg-[#63326d] px-6 py-4 text-sm font-extrabold text-white transition hover:bg-[#55245f]" data-testid="adicionar-sacola">
          {added === "single" ? "Adicionado ✓" : chosenCombo ? "Adicionar combo" : "Adicionar à sacola"}
        </button>
        <button type="button" onClick={handleBuyNow} className="rounded-full border border-[#63326d] bg-white px-6 py-4 text-sm font-extrabold text-[#63326d] transition hover:bg-[#faf6f8]">
          Comprar agora
        </button>
      </div>

      {combosV42 && pairIndex >= 0 ? (
        <FlormedPairHighlight
          combo={combosV42.combos[pairIndex]}
          items={combosV42.items}
          slugs={combosV42.combos[pairIndex].slugs}
          added={added === "par"}
          onTake={handleFlormedPair}
        />
      ) : null}

      {kit && !chosenCombo && (
        <button
          type="button"
          onClick={handleKit}
          className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#c39745] bg-[#fff8e8] px-4 py-3 text-left"
          data-testid="kit-frete-gratis"
        >
          <span>
            <span className="block text-sm font-extrabold text-[#422347]">Leve {kit.qty} e ganhe frete grátis</span>
            <span className="block text-xs text-[#746471]">
              {kit.qty} unidades por {brl(kit.totalCents)} · frete grátis (modalidade econômica)
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-[#a0742b] px-4 py-2 text-xs font-extrabold text-white">{added === "kit" ? "Adicionado ✓" : `Levar ${kit.qty}`}</span>
        </button>
      )}

      {howToUse && (
        <p className="mt-4 rounded-2xl bg-[#f6efe6] px-4 py-3 text-sm leading-6 text-[#422347]" data-testid="como-usar-curto">
          <strong>Como usar:</strong> {howToUse}{" "}
          <a href="#como-usar" className="font-bold text-[#63326d] underline">
            ver mais
          </a>
        </p>
      )}

      <WhatsAppHelp message={productWhatsappMessage(product.name)} testId="whatsapp-produto" className="mt-4 w-full sm:w-auto" />

      <ProductShippingEstimate
        productSlug={product.productSlug}
        unitPriceCents={salePriceCents}
        qty={quantity}
        combo={chosenCombo && comboSlugs ? { code: chosenCombo.code, productSlugs: comboSlugs, qty: quantity } : null}
      />

      {/* Celular: barra fixa com preço e o botão principal sempre à vista. */}
      <div
        className="fixed inset-x-0 bottom-0 z-[65] border-t border-[#eadfd9] bg-white/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_24px_rgba(66,35,71,0.12)] backdrop-blur lg:hidden"
        data-testid="barra-compra-fixa"
      >
        <div className="mx-auto flex max-w-[560px] items-center gap-3">
          <div className="min-w-0 flex-1">
            {comboNumbers ? (
              <p className="text-lg font-extrabold leading-tight text-[#55245f]" data-testid="barra-preco-combo">
                <s className="mr-1.5 text-xs font-bold text-[#8d7789]">{brl(comboNumbers.regularCents * quantity)}</s>
                {brl(comboNumbers.priceCents * quantity)}
              </p>
            ) : priceCents && salePriceCents ? (
              <p className="text-lg font-extrabold leading-tight text-[#55245f]">
                {phase && <s className="mr-1.5 text-xs font-bold text-[#8d7789]">{brl(priceCents)}</s>}
                {brl(salePriceCents)}
              </p>
            ) : null}
            {pix && <p className="truncate text-xs font-bold text-[#1f6b3a]">{brl(pix.priceCents)} no Pix</p>}
          </div>
          <button type="button" onClick={handleAdd} className="shrink-0 rounded-full bg-[#63326d] px-6 py-3.5 text-sm font-extrabold text-white active:scale-[0.98]" data-testid="adicionar-sacola-fixo">
            {added === "single" ? "Adicionado ✓" : chosenCombo ? "Adicionar combo" : "Adicionar à sacola"}
          </button>
        </div>
      </div>
    </div>
  );
}
