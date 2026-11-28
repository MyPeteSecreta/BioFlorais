"use client";

/**
 * Visitas do vendedor (item 44), pensado para o celular: um campo de texto como no WhatsApp, 4 marcas de um toque e
 * "Salvar". A localização só é pedida quando o vendedor toca no botão. Se o envio falhar, nada digitado se perde.
 */

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { buildWhatsAppUrl } from "@/lib/b2b/invite-links";
import { addDays, buildVisitReport, catalogMessage, mapsUrl, shortDay, type Visit, type VisitAction } from "@/lib/b2b/visits-view";

type Client = { id: string; name: string; contactName: string | null; phone: string | null };
type Place = { latitude: number; longitude: number; accuracy: number };

const EMPTY = { storeName: "", contactName: "", phone: "", result: "", returnOn: "", sendCatalog: false, salesChance: false, important: false };

const field = "mt-1 w-full rounded-2xl border border-[#d9c7dc] bg-white px-4 py-3 text-base";
const chip = (active: boolean) =>
  `min-h-[44px] rounded-full border-2 px-4 text-sm font-extrabold ${active ? "border-[#55245f] bg-[#55245f] text-white" : "border-[#d9c7dc] bg-white text-[#55245f]"}`;
const small = "inline-flex min-h-[40px] items-center rounded-full border-2 border-[#55245f] px-4 text-xs font-extrabold text-[#55245f] disabled:opacity-50";

export default function VisitsScreen({ clients, visits, today, catalogUrl }: { clients: Client[]; visits: Visit[]; today: string; catalogUrl: string | null }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [draftId, setDraftId] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (patch: Partial<typeof EMPTY>) => setForm((current) => ({ ...current, ...patch }));
  const nextWeek = addDays(today, 7);
  const matched = clients.find((client) => client.name.trim().toLowerCase() === form.storeName.trim().toLowerCase());
  const report = buildVisitReport(visits, today);

  function chooseStore(storeName: string) {
    const client = clients.find((item) => item.name.trim().toLowerCase() === storeName.trim().toLowerCase());

    // Cliente já cadastrado: completa contato e telefone sem apagar o que já foi digitado.
    setForm((current) => ({
      ...current,
      storeName,
      contactName: current.contactName || client?.contactName || "",
      phone: current.phone || client?.phone || "",
    }));
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage({ ok: false, text: "Este aparelho não informa a localização. A visita pode ser salva sem ela." });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setMessage({ ok: false, text: "Localização não liberada. A visita pode ser salva sem ela." });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    // O mesmo id em um reenvio: não duplica a visita.
    const id = draftId || crypto.randomUUID();
    setDraftId(id);

    try {
      const response = await fetch("/api/b2b/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, id, clientId: matched?.id ?? null, location: place }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setMessage({ ok: false, text: data.error ?? "Não foi possível salvar. Tente de novo." });
        return;
      }

      setForm(EMPTY);
      setPlace(null);
      setDraftId("");
      setMessage({ ok: true, text: "Visita salva." });
      router.refresh();
    } catch {
      setMessage({ ok: false, text: "Sem conexão. Nada foi apagado: toque em Salvar de novo." });
    } finally {
      setSaving(false);
    }
  }

  async function act(visit: Visit, action: VisitAction, returnOn?: string) {
    setBusy(visit.id);
    setMessage(null);

    try {
      const response = await fetch(`/api/b2b/visits/${visit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, returnOn }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setMessage({ ok: false, text: data.error ?? "Não foi possível atualizar." });
        return;
      }

      router.refresh();
    } catch {
      setMessage({ ok: false, text: "Sem conexão. Tente de novo." });
    } finally {
      setBusy("");
    }
  }

  const card = (visit: Visit) => (
    <li key={visit.id} className="rounded-[20px] border border-[#eadfd9] bg-white p-4 shadow-sm">
      <p className="text-base font-extrabold">
        {visit.important && <span aria-label="Importante">⭐ </span>}
        {visit.storeName}
      </p>
      <p className="text-xs text-[#8a7886]">
        {[visit.contactName, visit.phone].filter(Boolean).join(" · ") || "Sem contato"} · visita em{" "}
        {new Date(visit.createdAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}
      </p>
      {visit.result && <p className="mt-2 whitespace-pre-wrap text-sm">{visit.result}</p>}
      <p className="mt-2 flex flex-wrap gap-1 text-[11px] font-extrabold">
        {visit.salesChance && <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-900">Chance de venda</span>}
        {visit.sendCatalog && (
          <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-900">{visit.catalogSentAt ? "Catálogo enviado" : "Enviar catálogo"}</span>
        )}
        {visit.returnOn && !visit.doneAt && (
          <span className={`rounded-full px-2 py-1 ${visit.returnOn <= today ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-950"}`}>
            {visit.returnOn === today ? "Voltar hoje" : `Voltar em ${shortDay(visit.returnOn)}`}
          </span>
        )}
        {visit.doneAt && <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-700">Retorno feito</span>}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {visit.phone && (
          <>
            <a className={small} href={buildWhatsAppUrl(visit.phone, "")} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className={small} href={`tel:${visit.phone}`}>Ligar</a>
          </>
        )}
        {visit.sendCatalog && !visit.catalogSentAt && (
          <>
            {catalogUrl && (
              <a className={small} href={buildWhatsAppUrl(visit.phone, catalogMessage(visit.contactName, catalogUrl))} target="_blank" rel="noopener noreferrer">
                Enviar catálogo
              </a>
            )}
            <button type="button" className={small} disabled={busy === visit.id} onClick={() => act(visit, "catalog_sent")}>Já enviei</button>
          </>
        )}
        {!visit.doneAt && (
          <>
            <button type="button" className={small} disabled={busy === visit.id} onClick={() => act(visit, "reschedule", nextWeek)}>Voltar em 7 dias</button>
            {(visit.returnOn || visit.important || visit.salesChance) && (
              <button type="button" className={small} disabled={busy === visit.id} onClick={() => act(visit, "done")}>Já voltei</button>
            )}
          </>
        )}
        {visit.latitude !== null && visit.longitude !== null && (
          <a className={small} href={mapsUrl(visit.latitude, visit.longitude)} target="_blank" rel="noopener noreferrer">Ver no mapa</a>
        )}
      </div>
    </li>
  );

  const section = (title: string, list: Visit[], testId: string) =>
    list.length > 0 && (
      <section className="mt-8" data-testid={testId}>
        <h2 className="text-lg font-extrabold">{title} ({list.length})</h2>
        <ul className="mt-3 space-y-3">{list.map(card)}</ul>
      </section>
    );

  return (
    <>
      <form onSubmit={save} className="mt-4 space-y-3 rounded-[24px] border border-[#eadfd9] bg-white p-4 shadow-sm" data-testid="nova-visita">
        <label className="block text-sm font-extrabold">
          Loja
          <input className={field} list="lojas-do-vendedor" required maxLength={120} value={form.storeName} onChange={(e) => chooseStore(e.target.value)} placeholder="Nome da loja" />
          <datalist id="lojas-do-vendedor">
            {clients.map((client) => <option key={client.id} value={client.name} />)}
          </datalist>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-extrabold">
            Contato
            <input className={field} maxLength={80} value={form.contactName} onChange={(e) => set({ contactName: e.target.value })} placeholder="Com quem falou" />
          </label>
          <label className="block text-sm font-extrabold">
            Telefone
            <input className={field} type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="(21) 99999-9999" />
          </label>
        </div>
        <label className="block text-sm font-extrabold">
          Como foi a visita?
          <textarea className={field} rows={3} maxLength={2000} value={form.result} onChange={(e) => set({ result: e.target.value })} placeholder="Escreva ou use o microfone do teclado" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={form.sendCatalog} className={chip(form.sendCatalog)} onClick={() => set({ sendCatalog: !form.sendCatalog })}>Enviar catálogo</button>
          <button type="button" aria-pressed={form.returnOn === nextWeek} className={chip(form.returnOn === nextWeek)} onClick={() => set({ returnOn: form.returnOn === nextWeek ? "" : nextWeek })}>Voltar semana que vem</button>
          <button type="button" aria-pressed={form.salesChance} className={chip(form.salesChance)} onClick={() => set({ salesChance: !form.salesChance })}>Chance de venda</button>
          <button type="button" aria-pressed={form.important} className={chip(form.important)} onClick={() => set({ important: !form.important })}>Importante</button>
        </div>
        <label className="block text-sm font-extrabold">
          Ou voltar no dia
          <input className={field} type="date" min={today} value={form.returnOn} onChange={(e) => set({ returnOn: e.target.value })} />
        </label>
        {place ? (
          <p className="text-sm font-bold text-[#1f6b3a]">
            Localização marcada (precisão de uns {Math.round(place.accuracy)} m).{" "}
            <button type="button" className="underline" onClick={() => setPlace(null)}>Tirar</button>
          </p>
        ) : (
          <button type="button" className={small} disabled={locating} onClick={locate} data-testid="marcar-localizacao">
            {locating ? "Procurando…" : "Marcar onde estou (opcional)"}
          </button>
        )}
        <button type="submit" disabled={saving} className="w-full rounded-full bg-[#55245f] py-4 text-base font-extrabold text-white disabled:opacity-50">
          {saving ? "Salvando…" : "Salvar visita"}
        </button>
        {message && (
          <p role="status" className={`rounded-xl p-3 text-sm font-bold ${message.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>{message.text}</p>
        )}
      </form>

      {section("Voltar hoje e atrasadas", report.due, "visitas-voltar")}
      {section("Falta enviar o catálogo", report.catalog, "visitas-catalogo")}
      {section("Quem chamar", report.call, "visitas-chamar")}
      {section("Próximos retornos", report.upcoming, "visitas-proximas")}
      {section("Todas as visitas", visits.slice(0, 100), "visitas-todas")}
      {visits.length === 0 && <p className="mt-8 text-center text-sm text-[#746471]">Nenhuma visita lançada ainda.</p>}
    </>
  );
}
