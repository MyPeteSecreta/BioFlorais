"use client";

/**
 * Loja de amostras da criadora (celular primeiro): itens -> dados, entrega e frete -> Pix ou cartão.
 * A tela só apresenta: preço, limite, frete e total são refeitos no servidor.
 */

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

import type { StoreLine, StoreProduct, StoreSection } from "@/components/b2b/ShowcaseStore";
import B2BMercadoPagoCardPayment from "@/components/payments/B2BMercadoPagoCardPayment";
import { formatB2BCents } from "@/lib/b2b/format";
import { CEP_LOOKUP_MESSAGES, formatCepDigits, lookupCepAddress } from "@/lib/cep-lookup";
import type { PendingSampleOrder } from "@/lib/samples/checkout";

type Option = { serviceName: string; etaDays: number; priceCents: number; totalCents: number };
type Form = Record<"name" | "cpf" | "email" | "phone" | "cep" | "street" | "number" | "complement" | "district" | "city" | "state", string>;

const EMPTY: Form = { name: "", cpf: "", email: "", phone: "", cep: "", street: "", number: "", complement: "", district: "", city: "", state: "" };
const FIELDS: Array<{ key: keyof Form; label: string; span: string; auto: string; type?: string; numeric?: boolean; max?: number }> = [
  { key: "name", label: "Nome completo", span: "col-span-6", auto: "name" },
  { key: "cpf", label: "CPF", span: "col-span-6 sm:col-span-3", auto: "off", numeric: true, max: 14 },
  { key: "phone", label: "WhatsApp com DDD", span: "col-span-6 sm:col-span-3", auto: "tel-national", numeric: true, max: 16 },
  { key: "email", label: "E-mail", span: "col-span-6", auto: "email", type: "email" },
  // Endereço: o CEP vem primeiro e preenche rua, bairro, cidade e UF (mesma busca do checkout); tudo continua editável.
  { key: "cep", label: "CEP", span: "col-span-6 sm:col-span-2", auto: "postal-code", numeric: true, max: 9 },
  { key: "street", label: "Rua", span: "col-span-6 sm:col-span-4", auto: "address-line1" },
  { key: "number", label: "Número", span: "col-span-2", auto: "off", max: 20 },
  { key: "complement", label: "Complemento", span: "col-span-4", auto: "address-line2", max: 60 },
  { key: "district", label: "Bairro", span: "col-span-6 sm:col-span-2", auto: "address-level3" },
  { key: "city", label: "Cidade", span: "col-span-4 sm:col-span-3", auto: "address-level2" },
  { key: "state", label: "UF", span: "col-span-2 sm:col-span-1", auto: "address-level1", max: 2 },
];
const REQUOTE: ReadonlyArray<keyof Form> = ["cep", "state", "cpf"];

// Amostras de outras marcas: cada marca é um pedido separado, escolhido na Academia (nova aba; este pedido continua aqui).
const OTHER_BRANDS_URL = "https://academia.angelblanc.com/suas-amostras";

function OtherBrands() {
  return (
    <p className="rounded-2xl border border-[#eadfd9] bg-white p-3 text-sm text-[#422347]" data-testid="sample-other-brands">
      <a href={OTHER_BRANDS_URL} target="_blank" rel="noopener noreferrer" className="font-extrabold text-[#55245f] underline">Quer amostras das outras marcas?</a>{" "}
      Cada marca é um pedido separado. Termine este primeiro e depois escolha outra na Academia.
    </p>
  );
}

// Miniatura leve: o Next entrega a foto já reduzida para o tamanho do quadrado e só carrega quando aparece na tela.
function Thumb({ src, size }: { src: string | null | undefined; size: 56 | 64 }) {
  const box = size === 56 ? "h-14 w-14" : "h-16 w-16";
  return src ? (
    <Image src={src} alt="" width={size} height={size} sizes={`${size}px`} loading="lazy" className={`${box} shrink-0 rounded-xl bg-[#f6eef7] object-contain`} />
  ) : <span className={`${box} shrink-0 rounded-xl bg-[#f6eef7]`} aria-hidden />;
}

const card = "rounded-[24px] border border-[#eadfd9] bg-white p-4 sm:p-5";
const primary = "w-full rounded-full bg-[#55245f] py-3.5 font-extrabold text-white disabled:opacity-50";
const dateBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const timeBr = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

async function post(url: string, body: unknown) {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: response.ok, data: await response.json().catch(() => ({})) };
  } catch {
    return { ok: false, data: { error: "Sem conexão. Tente de novo." } };
  }
}

function Alert({ children }: { children: string }) {
  return children ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900">{children}</p> : null;
}

function Payment({ order }: { order: PendingSampleOrder }) {
  const [pix, setPix] = useState<{ qrCode: string; qrImageUrl: string | null } | null>(null);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expired, setExpired] = useState(false);

  async function startPix() {
    setBusy(true);
    setError("");
    const provider = process.env.NEXT_PUBLIC_PIX_PROVIDER === "lunium" ? "lunium" : "mercadopago";
    const { ok, data } = await post(`/api/b2b/payments/${provider}/pix`, { orderId: order.id, b2bToken: "" });
    if (ok && data?.pix?.qrCode) setPix({ qrCode: data.pix.qrCode, qrImageUrl: data.pix.qrImageUrl ?? null });
    else setError(data?.error ?? "Não foi possível gerar o Pix.");
    setBusy(false);
  }

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(async () => {
      setExpired(Date.now() > new Date(order.payUntil).getTime());
      if (!pix) return;
      const data = await fetch(`/api/orders/${order.id}/status`, { cache: "no-store" }).then((response) => response.json()).catch(() => null);
      if (data?.paid) setDone("Pagamento confirmado. Suas amostras serão preparadas!");
    }, 5000);
    return () => window.clearInterval(timer);
  }, [order, pix, done]);

  if (done) {
    return (
      <div className="mt-6 space-y-3">
        <p role="status" className="rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-900">{done}</p>
        <OtherBrands />
      </div>
    );
  }

  if (expired) {
    return (
      <div className={`mt-6 ${card}`} role="status">
        <p className="font-bold text-[#422347]">O prazo de 60 minutos acabou e este pedido não pode mais ser pago.</p>
        <p className="mt-1 text-sm text-[#746471]">Seu limite foi liberado. Se você já pagou, seu pedido vale: não pague de novo. Dúvidas no WhatsApp (21) 3955-3713.</p>
        <button type="button" className={`mt-4 ${primary}`} onClick={() => window.location.reload()}>Fazer um novo pedido</button>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4" data-testid="sample-payment">
      <div className={card}>
        <h2 className="text-xl font-extrabold text-[#55245f]">Pagamento</h2>
        <p className="mt-1">Total <strong>{formatB2BCents(order.totalCents)}</strong></p>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          Pague até <strong>{timeBr(order.payUntil)}</strong>. Depois de 60 minutos este pedido não pode mais ser pago, e seu limite fica livre para um novo pedido.
        </p>
      </div>
      <Alert>{error}</Alert>
      {order.paymentMethod === "card" ? (
        <B2BMercadoPagoCardPayment
          orderId={order.id}
          b2bToken=""
          amountCents={order.totalCents}
          payerEmail={order.payerEmail}
          onStatusChange={(status) => {
            if (status === "paid" || status === "authorized") setDone("Pagamento aprovado. Suas amostras serão preparadas!");
            else if (status === "pending") setDone("Pagamento em análise. Avisaremos por e-mail quando for aprovado.");
            else setError("Pagamento não aprovado. Confira os dados ou use outro cartão.");
          }}
        />
      ) : pix ? (
        <section className={`${card} text-center`}>
          {pix.qrImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pix.qrImageUrl} alt="QR Code Pix" className="mx-auto h-56 w-56" />
          )}
          <textarea readOnly aria-label="Código Pix" value={pix.qrCode} className="mt-3 h-24 w-full rounded-xl border border-[#d9c7dc] p-2 text-xs" />
          <button type="button" className={`mt-3 ${primary}`} onClick={() => void navigator.clipboard.writeText(pix.qrCode).then(() => setCopied(true), () => setCopied(false))}>
            {copied ? "Código copiado" : "Copiar código Pix"}
          </button>
          <p className="mt-3 text-xs text-[#746471]">Depois de pagar, esta tela atualiza sozinha.</p>
        </section>
      ) : (
        <button type="button" disabled={busy} className={primary} onClick={startPix}>{busy ? "Gerando o Pix..." : "Gerar o Pix"}</button>
      )}
    </div>
  );
}

export default function SampleStore({ sections, lines, maxDiscount, bought = [], salesRule, pending }: {
  sections: StoreSection[];
  lines: StoreLine[];
  maxDiscount: number;
  /** Versões (id do produto) já compradas no prazo: só 1 unidade de cada versão (ACA-3055). */
  bought?: string[];
  salesRule: boolean;
  pending: PendingSampleOrder | null;
}) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [options, setOptions] = useState<Option[]>([]);
  const [service, setService] = useState("");
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [order, setOrder] = useState<PendingSampleOrder | null>(pending);
  const boughtSet = useMemo(() => new Set(bought), [bought]);
  // Linhas abertas na lista (começa tudo fechado: a criadora vê as linhas, a foto e o saldo de cada uma).
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [focusLine, setFocusLine] = useState("");
  const [cepStatus, setCepStatus] = useState<"" | "loading" | "filled" | keyof typeof CEP_LOOKUP_MESSAGES>("");
  const lastCep = useRef("");
  const autoFilled = useRef(false); // rua/bairro/cidade/UF vieram da busca (não foram digitados por ela)
  // Carrinho usado no último frete calculado: se mudar, o frete é refeito ao voltar para o pedido.
  const [quotedFor, setQuotedFor] = useState("");
  const [requoted, setRequoted] = useState(false);

  const products = useMemo(() => new Map(sections.flatMap((section) => section.products.map((product) => [product.id, { ...product, section: section.key }] as const))), [sections]);
  const items = Object.entries(qty).filter(([, count]) => count > 0).map(([productId, count]) => ({ productId, qty: count }));
  const cartKey = items.map((item) => `${item.productId}:${item.qty}`).sort().join(",");
  const count = (match: (product: StoreProduct & { section: string }) => boolean) =>
    items.reduce((sum, item) => sum + (match(products.get(item.productId)!) ? item.qty : 0), 0);
  const total = count(() => true);
  const subtotalCents = items.reduce((sum, item) => sum + products.get(item.productId)!.priceCents * item.qty, 0);
  const option = options.find((candidate) => candidate.serviceName === service) ?? null;
  const complete = FIELDS.every(({ key }) => key === "complement" || form[key].trim());
  const left = (section: StoreSection, product: StoreProduct) => {
    const line = lines.find((candidate) => candidate.key === product.lineKey);
    return Math.max(0, Math.min(
      section.remaining - count((item) => item.section === section.key),
      line ? line.remaining - count((item) => item.lineKey === line.key) : Infinity
    ));
  };
  // Quanto ainda cabe nesta linha com o carrinho de agora: versões livres (1 de cada) dentro do saldo do grupo e do limite da linha.
  const canTake = (section: StoreSection) => {
    const free = section.products.filter((product) => !boughtSet.has(product.id) && !(qty[product.id] ?? 0) && left(section, product) > 0);
    return Math.min(free.length, Math.max(0, ...free.map((product) => left(section, product))));
  };
  const chosenIn = (section: StoreSection) => count((item) => item.section === section.key);
  // Esgotada para ela: sem saldo no período ou todas as versões já compradas. As outras vêm primeiro.
  const soldOut = (section: StoreSection) => section.remaining < 1 || section.products.every((product) => boughtSet.has(product.id));
  const ordered = [...sections.filter((section) => !soldOut(section)), ...sections.filter(soldOut)];
  const others = sections.filter((section) => canTake(section) > 0);

  const resetQuote = () => { setOptions([]); setService(""); };

  async function calculate() {
    setBusy(true);
    setError("");
    const { ok, data } = await post("/api/amostras-criadora/quote", { items, cep: form.cep, state: form.state, cpf: form.cpf });
    const found = ok ? ((data?.quote?.options ?? []) as Option[]) : [];
    setOptions(found);
    setService(found[0]?.serviceName ?? "");
    setQuotedFor(found.length ? cartKey : "");
    if (!found.length) setError(data?.error ?? "Não foi possível calcular o frete agora.");
    setBusy(false);
  }

  // Voltou das linhas com o carrinho diferente do último frete: recalcula sozinho (os dados dela continuam).
  useEffect(() => {
    if (!checkout || !quotedFor || quotedFor === cartKey || busy || !complete || !items.length) return;
    setRequoted(true);
    void calculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout, cartKey]);

  // "Quer ver as outras linhas?": abre a linha escolhida e rola até ela.
  useEffect(() => {
    if (checkout || !focusLine) return;
    document.getElementById(`linha-${focusLine}`)?.scrollIntoView({ block: "start" });
    setFocusLine("");
  }, [checkout, focusLine]);

  async function fillFromCep(value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 8 || digits === lastCep.current) return;
    lastCep.current = digits;
    setCepStatus("loading");
    const found = await lookupCepAddress(digits);
    if (lastCep.current !== digits) return; // ela já digitou outro CEP
    if (found.ok) {
      const { street, district, city, state } = found.address;
      setForm((current) => ({ ...current, cep: found.address.cep, street, district, city, state }));
      autoFilled.current = true;
      setCepStatus("filled");
    } else {
      // O endereço do CEP anterior não vale para o novo: limpa só o que a busca tinha posto.
      if (autoFilled.current) setForm((current) => ({ ...current, street: "", district: "", city: "", state: "" }));
      autoFilled.current = false;
      // Falhou: nada trava. Ela digita o endereço à mão e o frete sai do CEP e da UF digitados.
      setCepStatus(found.reason === "not_found" ? "not_found" : "unavailable");
    }
  }

  function showLine(key: string) {
    setOpen((current) => new Set(current).add(key));
    setFocusLine(key);
    setCheckout(false);
  }

  async function finish() {
    if (!option) return;
    setBusy(true);
    setError("");
    setNotice("");
    const { name, cpf, email, phone, ...address } = form;
    const { ok, data } = await post("/api/amostras-criadora/orders", {
      items, buyer: { name, cpf, email, phone }, address, shipping: { serviceName: option.serviceName },
      totalCents: option.totalCents, paymentMethod: method, installments: 1,
    });
    if (ok && data?.order) setOrder(data.order as PendingSampleOrder);
    // Contra abuso (só com a chave): endereço em conferência pela equipe. Não é erro; nada foi cobrado.
    else if (ok && data?.pending) setNotice(String(data.message ?? ""));
    else {
      setError(data?.error ?? "Não foi possível criar o pedido agora.");
      resetQuote();
    }
    setBusy(false);
  }

  if (order) return <Payment order={order} />;

  if (checkout) {
    return (
      <div className="mt-6 space-y-4 pb-10" data-testid="sample-checkout">
        <button type="button" onClick={() => setCheckout(false)} className="py-2 text-sm font-bold text-[#63326d] underline">← Voltar às amostras</button>
        <section className={card}>
          <h2 className="font-extrabold text-[#422347]">Seu pedido</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {items.map((item) => {
              const product = products.get(item.productId)!;
              return (
                <li key={item.productId} className="flex justify-between gap-3">
                  <span>{item.qty}× {product.label}{product.volume && ` · ${product.volume}`}</span>
                  <strong className="shrink-0">{formatB2BCents(product.priceCents * item.qty)}</strong>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex justify-between border-t border-[#eee5df] pt-3 text-sm"><span>Produtos</span><strong>{formatB2BCents(subtotalCents)}</strong></p>
          {others.length > 0 && (
            <div className="mt-4 rounded-2xl bg-[#f6eef7] p-3" data-testid="sample-other-lines">
              <p className="text-sm font-extrabold text-[#422347]">Quer ver as outras linhas?</p>
              <p className="mt-0.5 text-xs text-[#746471]">Você ainda tem saldo nestas. Seus itens e seus dados continuam aqui.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {others.map((section) => (
                  <button key={section.key} type="button" onClick={() => showLine(section.key)} className="rounded-full border border-[#55245f] bg-white px-3 py-2 text-left text-xs font-bold text-[#55245f]">
                    {section.title} · pode levar {canTake(section)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-3"><OtherBrands /></div>
        </section>

        <form className={card} onSubmit={(event) => { event.preventDefault(); setRequoted(false); void calculate(); }}>
          <h2 className="font-extrabold text-[#422347]">Seus dados e entrega</h2>
          <div className="mt-3 grid grid-cols-6 gap-3">
            {FIELDS.map(({ key, label, span, auto, type, numeric, max }) => (
              <label key={key} className={`${span} text-xs font-bold text-[#6b5a67]`}>
                {label}
                {/* 16px: o iPhone não dá zoom ao tocar no campo */}
                <input
                  className="mt-1 w-full rounded-xl border border-[#d9c7dc] bg-white px-3 py-2.5 text-base font-normal text-[#342737]"
                  type={type ?? "text"}
                  inputMode={numeric ? "numeric" : undefined}
                  autoComplete={auto}
                  maxLength={max ?? 120}
                  value={form[key]}
                  onChange={(event) => {
                    if (REQUOTE.includes(key)) resetQuote();
                    const value = key === "state" ? event.target.value.toUpperCase() : key === "cep" ? formatCepDigits(event.target.value) : event.target.value;
                    setForm((current) => ({ ...current, [key]: value }));
                    if (key === "cep") {
                      if (value.replace(/\D/g, "").length < 8) { lastCep.current = ""; setCepStatus(""); }
                      void fillFromCep(value);
                    }
                  }}
                />
                {key === "cep" && cepStatus && (
                  <span className={`mt-1 block font-normal ${cepStatus === "loading" || cepStatus === "filled" ? "text-[#746471]" : "text-red-900"}`} data-testid="sample-cep-status" role={cepStatus === "loading" || cepStatus === "filled" ? "status" : "alert"}>
                    {cepStatus === "loading" ? "Buscando o endereço..." : cepStatus === "filled" ? "Endereço preenchido pelo CEP. Confira a rua e o número." : CEP_LOOKUP_MESSAGES[cepStatus]}
                  </span>
                )}
              </label>
            ))}
          </div>
          <button disabled={busy || !complete} className="mt-4 w-full rounded-full border-2 border-[#55245f] py-3 font-extrabold text-[#55245f] disabled:opacity-50">
            {busy && !option ? "Calculando..." : "Calcular frete e total"}
          </button>
        </form>

        {option && (
          <section className={card} data-testid="sample-quote">
            {requoted && <p role="status" className="mb-3 rounded-xl bg-[#f6eef7] p-3 text-sm text-[#422347]" data-testid="sample-requoted">Seu pedido mudou, então recalculamos o frete.</p>}
            <fieldset>
              <legend className="font-extrabold text-[#422347]">Entrega</legend>
              {options.map((candidate) => (
                <label key={candidate.serviceName} className="mt-2 flex cursor-pointer items-center gap-3 rounded-2xl border border-[#eadfd9] p-3 text-sm">
                  <input type="radio" name="frete" checked={candidate.serviceName === service} onChange={() => setService(candidate.serviceName)} />
                  <span className="flex-1">{candidate.serviceName} (até {candidate.etaDays} dias úteis)</span>
                  <strong>{formatB2BCents(candidate.priceCents)}</strong>
                </label>
              ))}
            </fieldset>
            <fieldset className="mt-4">
              <legend className="font-extrabold text-[#422347]">Pagamento</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(["pix", "card"] as const).map((value) => (
                  <label key={value} className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 p-3 text-sm font-extrabold ${method === value ? "border-[#55245f] bg-[#f6eef7]" : "border-[#eadfd9]"}`}>
                    <input type="radio" name="pagamento" checked={method === value} onChange={() => setMethod(value)} />
                    {value === "pix" ? "Pix" : "Cartão"}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 flex justify-between border-t border-[#eee5df] pt-3 text-lg font-bold"><span>Total</span><span data-testid="sample-total">{formatB2BCents(option.totalCents)}</span></p>
            <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
              Depois de finalizar, você tem <strong>60 minutos</strong> para pagar. Passado esse prazo, o pedido não pode mais ser pago e seu limite fica livre de novo.
            </p>
            <button type="button" disabled={busy} onClick={finish} className={`mt-4 ${primary}`}>{busy ? "Registrando..." : "Finalizar e pagar"}</button>
          </section>
        )}
        <Alert>{error}</Alert>
        {notice ? <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" data-testid="sample-review-notice">{notice}</p> : null}
      </div>
    );
  }

  return (
    <div className="mt-4 pb-28" data-testid="sample-shop">
      <p className="text-[#746471]">Preço especial de criadora, com até {maxDiscount}% de desconto. O preço de cada item está ao lado dele.</p>
      <p className="mt-3 rounded-2xl bg-[#f6eef7] p-4 text-sm text-[#422347]">
        À medida que seus clientes compram os produtos divulgados com o seu cupom, você recebe de volta o valor pago pela amostra de cada produto vendido, junto com a sua premiação. O <strong>frete</strong> é calculado pelo seu CEP e <strong>não volta</strong>. Cupom e crédito não valem nesta compra.
      </p>

      {salesRule && <p className="mt-3 text-sm text-[#746471]" data-testid="sample-rule">No mês da sua primeira compra, é só escolher. Nos meses seguintes, a compra abre para quem vendeu com o próprio cupom no mês anterior.</p>}

      <p className="mt-3 text-sm text-[#746471]" data-testid="sample-one-per-version">Só 1 unidade de cada versão. Versões diferentes do mesmo produto podem.</p>

      <p className="mt-4 text-sm font-bold text-[#422347]">Toque numa linha para ver os itens.</p>
      <div className="mt-2 space-y-3" data-testid="sample-lines">
        {ordered.map((section) => {
          const isOpen = open.has(section.key);
          const out = soldOut(section);
          const chosen = chosenIn(section);
          const take = canTake(section);
          const photo = section.products.find((product) => product.image)?.image ?? null;
          return (
            <section key={section.key} id={`linha-${section.key}`} className={`${card} scroll-mt-4 !p-0 ${out ? "opacity-70" : ""}`} data-testid="sample-line">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen((current) => { const next = new Set(current); if (next.has(section.key)) next.delete(section.key); else next.add(section.key); return next; })}
                className="flex w-full items-center gap-3 p-3 text-left sm:p-4"
              >
                <Thumb src={photo} size={56} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-extrabold text-[#422347]">{section.title}</span>
                  <span className="mt-0.5 block text-xs text-[#746471]" data-testid="sample-line-balance">
                    {out ? (
                      <strong className="text-red-900">Esgotado para você{section.used > 0 && section.releasesAt ? `. Libera de novo em ${dateBr(section.releasesAt)}` : ""}</strong>
                    ) : take > 0 ? `Ainda pode levar ${take} · ${section.products.length} ${section.products.length === 1 ? "item" : "itens"}` : "Você já escolheu o máximo desta linha"}
                  </span>
                  {chosen > 0 && <span className="mt-0.5 block text-xs font-bold text-[#55245f]">{chosen} no seu pedido</span>}
                </span>
                <span aria-hidden className="shrink-0 text-xl font-extrabold text-[#55245f]">{isOpen ? "−" : "+"}</span>
              </button>
              {isOpen && (
                <div className="border-t border-[#eee5df] px-3 pb-1 sm:px-4">
                  <p className="mt-2 text-sm text-[#746471]">
                    {section.remaining > 0 ? `Você pode pegar ${section.remaining} de ${section.limit}.` : "Limite atingido."}
                    {section.used > 0 && section.releasesAt && ` Libera de novo em ${dateBr(section.releasesAt)}.`}
                  </p>
                  <ul className="mt-1 divide-y divide-[#f0e8e3]">
                    {section.products.map((product) => {
                      const chosen = qty[product.id] ?? 0;
                      const already = boughtSet.has(product.id);
                      const change = (delta: number) => {
                        resetQuote();
                        setRequoted(false);
                        setQty({ ...qty, [product.id]: chosen + delta });
                      };
                      return (
                        <li key={product.id} className="flex items-center gap-3 py-3">
                          <Thumb src={product.image} size={64} />
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm font-bold text-[#342737]">{product.label}</p>
                            {already && <p className="text-xs font-bold text-[#746471]" data-testid="sample-bought">Você já comprou esta versão neste período.</p>}
                            <p className="text-sm text-[#746471]">
                              {product.volume && `${product.volume} · `}
                              {!section.fixedPrice && <s className="mr-1 text-xs">{formatB2BCents(product.b2cPriceCents)}</s>}
                              <strong className="text-[#55245f]">{formatB2BCents(product.priceCents)}</strong>
                            </p>
                          </div>
                          <button type="button" aria-label={`Diminuir ${product.label}`} disabled={!chosen} onClick={() => change(-1)} className="h-11 w-11 shrink-0 rounded-full border border-[#d9c7dc] text-lg font-extrabold disabled:opacity-40">−</button>
                          <span className="w-5 text-center font-extrabold" aria-live="polite">{chosen}</span>
                          <button type="button" aria-label={`Aumentar ${product.label}`} disabled={chosen >= 1 || already || left(section, product) < 1} onClick={() => change(1)} className="h-11 w-11 shrink-0 rounded-full bg-[#55245f] text-lg font-extrabold text-white disabled:opacity-40">+</button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#eadfd9] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="text-sm"><strong>{total}</strong> {total === 1 ? "item" : "itens"} · <strong>{formatB2BCents(subtotalCents)}</strong><br /><span className="text-xs text-[#746471]">mais o frete</span></p>
          <button type="button" disabled={!total} onClick={() => { setCheckout(true); window.scrollTo(0, 0); }} className="rounded-full bg-[#55245f] px-7 py-3 font-extrabold text-white disabled:opacity-50">Continuar</button>
        </div>
      </div>
    </div>
  );
}
