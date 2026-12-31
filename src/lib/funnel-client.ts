/**
 * Navegador: manda uma etapa do funil ao NOSSO servidor (/api/funil). Só funciona depois que o FunnelCounter (layout) ligar,
 * o que só acontece com a chave CONTAGEM_FUNIL=1 no servidor. Sem a chave, funnelStep não faz nada (nenhum envio).
 * Sem cookie novo, sem localStorage, sem identificador. A origem da entrada fica só na memória da aba (some ao recarregar);
 * depois disso usa os rótulos do cookie de origem que já existe (bio_origem; nunca gclid/fbclid).
 */

import { readAttributionCookie } from "@/lib/attribution";
import { FUNNEL_ENDPOINT, deviceFromWidth, isFunnelPath, type FunnelStep } from "@/lib/funnel-count";

type Origin = { source: string; campaign: string; content: string };

let enabled = false;
let entryOrigin: Origin | null = null;

export function setFunnelEnabled(on: boolean) {
  enabled = on;
}

export function setFunnelEntryOrigin(origin: Origin) {
  entryOrigin = origin;
}

function currentOrigin(): Origin {
  if (entryOrigin) return entryOrigin;

  const attribution = readAttributionCookie(typeof document !== "undefined" ? document.cookie : "");
  if (!attribution) return { source: "direto", campaign: "", content: "" };

  return { source: attribution.utm_source ?? attribution.referrer_domain ?? "direto", campaign: attribution.utm_campaign ?? "", content: attribution.utm_content ?? "" };
}

export function funnelStep(step: FunnelStep, extra: { product?: string; valueCents?: number; origin?: Origin } = {}) {
  if (!enabled || typeof window === "undefined" || navigator.webdriver || !isFunnelPath(window.location.pathname)) return;

  const origin = extra.origin ?? currentOrigin();
  const data = JSON.stringify({
    step,
    source: origin.source,
    campaign: origin.campaign,
    content: origin.content,
    device: deviceFromWidth(window.innerWidth),
    product: extra.product ?? "",
    valueCents: extra.valueCents ?? 0,
  });

  try {
    if (navigator.sendBeacon?.(FUNNEL_ENDPOINT, new Blob([data], { type: "text/plain" }))) return;
  } catch {
    // segue para o fetch
  }
  void fetch(FUNNEL_ENDPOINT, { method: "POST", body: data, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => undefined);
}
