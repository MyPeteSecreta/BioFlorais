"use client";

/**
 * ADMIN B2B — aba "Preços por distribuidor" (item 105, Luis 08/12): preço ou desconto EXCLUSIVO de um cliente B2B,
 * por linha ou por produto. Preço = lojista cheio × (100 − desconto) / 100, ou preço fixo. A promoção da oferta não soma.
 * Vale só no link de oferta do próprio cliente (não na vitrine /parceiros). Nada se apaga: "Desativar" guarda o histórico.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import { applyB2BPercentDiscount } from "@/lib/b2b/promotion-engine";
import { resolveB2BUnitPriceCents } from "@/lib/b2b/pricing";

import { useAdminApi } from "./useAdminApi";

type Client = { id: string; displayName: string; document: string | null; city: string | null; state: string | null; responsible: string | null };
type Group = { id: string; name: string; active: boolean; productIds: string[] };
type Product = { id: string; slug: string; name: string; category: string | null; priceCents: number; active: boolean };
type Rule = {
  id: string;
  commercialGroupId: string | null;
  productId: string | null;
  discountPercent: number | null;
  fixedPriceCents: number | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  targetName: string;
  note: string | null;
  createdAt: string | null;
  deactivatedAt: string | null;
};

const EMPTY_FORM = { target: "group", commercialGroupId: "", productId: "", kind: "percent", value: "", startsAt: "", endsAt: "", note: "" };

function brl(cents: number) {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function day(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : null;
}

function percentText(value: number) {
  return String(value).replace(".", ",");
}

export default function SpecialPricesTab() {
  const api = useAdminApi();
  const [query, setQuery] = useState("");
  const [clients, setClients] = useState<Client[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [history, setHistory] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [productFilter, setProductFilter] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const [groupsResult, productsResult] = await Promise.all([api("/api/admin/b2b/commercial-groups"), api("/api/admin/b2b/products")]);
      if (groupsResult.ok) setGroups((groupsResult.data.groups ?? []) as Group[]);
      if (productsResult.ok) setProducts((productsResult.data.products ?? []) as Product[]);
    })();
  }, [api]);

  async function search() {
    const { ok, data } = await api(`/api/admin/b2b/clients?q=${encodeURIComponent(query.trim())}`);
    if (ok) setClients((data.clients ?? []) as Client[]);
    else setMessage(data.error ?? "Erro ao buscar clientes.");
  }

  const loadRules = useCallback(
    async (clientId: string, withHistory: boolean) => {
      const { ok, data } = await api(`/api/admin/b2b/special-prices?clientId=${clientId}${withHistory ? "&historico=1" : ""}`);
      if (ok) {
        setTableMissing(Boolean(data.tableMissing));
        setRules((data.rules ?? []) as Rule[]);
      } else {
        setMessage(data.error ?? "Erro ao carregar os preços.");
      }
    },
    [api]
  );

  useEffect(() => {
    // Carga vinda da API ao trocar o cliente: o setState só ocorre depois do fetch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (client) void loadRules(client.id, history);
  }, [client, history, loadRules]);

  const productsById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);

  const listPrice = useCallback(
    (productId: string) => {
      const product = productsById.get(productId);
      return product ? resolveB2BUnitPriceCents(product.priceCents, product.category, product.slug) : null;
    },
    [productsById]
  );

  /** Exemplo do preço final, para conferir antes de salvar. */
  const preview = useMemo(() => {
    const ids = form.target === "product" ? (form.productId ? [form.productId] : []) : groups.find((group) => group.id === form.commercialGroupId)?.productIds ?? [];
    const sample = ids.map((id) => ({ id, list: listPrice(id) })).filter((item) => item.list !== null).slice(0, 3);
    const value = form.value.trim().replace("%", "").replace(/^R\$\s*/i, "");

    if (sample.length === 0 || !value) return null;

    return sample.map(({ id, list }) => {
      const name = productsById.get(id)?.name ?? "?";
      if (form.kind === "percent") {
        const percent = Number(value.replace(",", "."));
        return Number.isFinite(percent) && percent > 0 && percent < 100
          ? `${name}: ${brl(list!)} → ${brl(applyB2BPercentDiscount(list!, percent))}`
          : null;
      }
      return `${name}: ${brl(list!)} → preço fixo`;
    }).filter(Boolean) as string[];
  }, [form, groups, listPrice, productsById]);

  const filteredProducts = useMemo(() => {
    const term = productFilter.trim().toLowerCase();
    return products.filter((product) => product.active && (!term || product.name.toLowerCase().includes(term))).slice(0, 200);
  }, [products, productFilter]);

  async function save() {
    if (!client) return;
    setSaving(true);
    const { ok, data } = await api("/api/admin/b2b/special-prices", { method: "POST", body: { ...form, clientId: client.id } });
    setSaving(false);
    if (ok) {
      setMessage(data.replaced ? "Salvo. A regra anterior desta linha/produto foi desativada (fica no histórico)." : "Salvo.");
      setForm({ ...EMPTY_FORM, target: form.target, kind: form.kind });
      void loadRules(client.id, history);
    } else {
      setMessage(data.error ?? "Erro ao salvar.");
    }
  }

  async function deactivate(rule: Rule) {
    if (!client) return;
    if (!window.confirm(`Desativar o preço exclusivo de "${rule.targetName}" para ${client.displayName}? (fica no histórico)`)) return;
    const { ok, data } = await api(`/api/admin/b2b/special-prices?id=${rule.id}`, { method: "DELETE" });
    setMessage(ok ? `Desativado: ${rule.targetName}.` : data.error ?? "Erro ao desativar.");
    if (ok) void loadRules(client.id, history);
  }

  function ruleValue(rule: Rule) {
    if (rule.fixedPriceCents !== null) return `Preço fixo ${brl(rule.fixedPriceCents)}`;
    const base = rule.productId ? listPrice(rule.productId) : null;
    const percent = rule.discountPercent ?? 0;
    return base !== null
      ? `−${percentText(percent)}% (${brl(base)} → ${brl(applyB2BPercentDiscount(base, percent))})`
      : `−${percentText(percent)}% sobre o preço de lojista`;
  }

  const input = "min-h-[44px] rounded-xl border border-[#eadfd9] bg-white px-3 text-sm";

  return (
    <div className="space-y-5" data-testid="special-prices-tab">
      <p className="max-w-3xl text-sm text-[#7b6a77]">
        Preço ou desconto <strong>exclusivo de um distribuidor</strong>, por linha ou por produto. Conta: preço de lojista cheio × desconto
        (ex.: florais −38%: R$ 19,90 → R$ 12,34). A promoção da oferta <strong>não soma</strong>. Regra do produto vence a da linha. Vale no{" "}
        <strong>link de oferta do cliente</strong> (não na loja pública /parceiros). Pix e cartão continuam com o desconto deles.
      </p>
      {message && <p className="rounded-xl bg-[#f6eef7] p-3 text-sm font-semibold">{message}</p>}

      <div className="flex flex-wrap gap-2">
        <input
          className={`${input} w-72`}
          placeholder="Cliente: nome, CNPJ/CPF ou cidade"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && void search()}
        />
        <button type="button" onClick={() => void search()} className="min-h-[44px] rounded-full bg-[#342737] px-5 text-sm font-extrabold text-white">
          Buscar
        </button>
      </div>

      {clients.length > 0 && !client && (
        <ul className="grid gap-2 lg:grid-cols-2">
          {clients.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setClient(item);
                  setMessage("");
                }}
                className="w-full rounded-2xl border border-[#eadfd9] bg-white p-3 text-left"
              >
                <span className="block font-extrabold text-[#342737]">{item.displayName}</span>
                <span className="block text-xs text-[#7b6a77]">
                  {[item.document, item.city && item.state ? `${item.city}/${item.state}` : item.city, item.responsible ? `Vendedor: ${item.responsible}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {client && (
        <section className="space-y-4 rounded-2xl border border-[#eadfd9] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#342737]">{client.displayName}</h2>
            <div className="flex gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={history} onChange={(event) => setHistory(event.target.checked)} /> Ver desativadas
              </label>
              <button type="button" onClick={() => setClient(null)} className="text-sm font-bold underline">
                Trocar cliente
              </button>
            </div>
          </div>

          {tableMissing && (
            <p className="rounded-xl bg-amber-100 p-3 text-sm font-semibold text-amber-900">
              Falta rodar o SQL dos preços por distribuidor (62b) no banco da Bio. Até lá, nada é salvo e o site usa o preço normal.
            </p>
          )}

          {rules.length === 0 ? (
            <p className="text-sm text-[#7b6a77]">Nenhum preço exclusivo para este cliente.</p>
          ) : (
            <ul className="space-y-2">
              {rules.map((rule) => (
                <li key={rule.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${rule.active ? "border-[#eadfd9]" : "border-dashed border-stone-300 opacity-60"}`}>
                  <div className="min-w-0 text-sm">
                    <p className="font-extrabold text-[#342737]">
                      {rule.productId ? "Produto" : "Linha"}: {rule.targetName}
                    </p>
                    <p>{ruleValue(rule)}</p>
                    <p className="text-xs text-[#7b6a77]">
                      {[
                        rule.startsAt || rule.endsAt ? `Vale ${day(rule.startsAt) ? `de ${day(rule.startsAt)}` : ""} ${day(rule.endsAt) ? `até ${day(rule.endsAt)}` : "sem data final"}` : "Sem data final",
                        rule.note,
                        !rule.active && rule.deactivatedAt ? `Desativada em ${day(rule.deactivatedAt)}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {rule.active && (
                    <button type="button" onClick={() => void deactivate(rule)} className="min-h-[44px] rounded-full bg-stone-200 px-4 text-sm font-extrabold text-stone-800">
                      Desativar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-3 border-t border-[#eadfd9] pt-4">
            <h3 className="font-extrabold text-[#342737]">Novo preço exclusivo</h3>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.target === "group"} onChange={() => setForm({ ...form, target: "group" })} /> Linha inteira
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.target === "product"} onChange={() => setForm({ ...form, target: "product" })} /> Um produto
              </label>
            </div>

            {form.target === "group" ? (
              <select className={`${input} w-full max-w-md`} value={form.commercialGroupId} onChange={(event) => setForm({ ...form, commercialGroupId: event.target.value })}>
                <option value="">Escolha a linha</option>
                {groups.filter((group) => group.active).map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex flex-wrap gap-2">
                <input className={`${input} w-56`} placeholder="Filtrar produto" value={productFilter} onChange={(event) => setProductFilter(event.target.value)} />
                <select className={`${input} w-full max-w-md`} value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}>
                  <option value="">Escolha o produto</option>
                  {filteredProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — lojista {brl(resolveB2BUnitPriceCents(product.priceCents, product.category, product.slug))}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.kind === "percent"} onChange={() => setForm({ ...form, kind: "percent" })} /> Desconto (%)
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.kind === "fixed"} onChange={() => setForm({ ...form, kind: "fixed" })} /> Preço fixo (R$)
              </label>
              <input
                className={`${input} w-32`}
                inputMode="decimal"
                placeholder={form.kind === "percent" ? "ex.: 38" : "ex.: 12,34"}
                value={form.value}
                onChange={(event) => setForm({ ...form, value: event.target.value })}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                Começa em <input type="date" className={input} value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} />
              </label>
              <label className="flex items-center gap-2">
                Termina em <input type="date" className={input} value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} />
              </label>
              <span className="text-xs text-[#7b6a77]">(vazio = já vale / sem fim)</span>
            </div>

            <input
              className={`${input} w-full max-w-xl`}
              placeholder="Observação (ex.: Proposta de 01/12, 6 primeiros meses)"
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
            />

            {preview && preview.length > 0 && (
              <ul className="rounded-xl bg-[#f6eef7] p-3 text-xs">
                {preview.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            <button
              type="button"
              disabled={saving || tableMissing}
              onClick={() => void save()}
              className="min-h-[44px] rounded-full bg-emerald-600 px-6 text-sm font-extrabold text-white disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar preço exclusivo"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
