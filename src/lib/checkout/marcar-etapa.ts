/**
 * Marca uma etapa da compra a partir da tela (nomes e regras em etapas.ts). Uma vez por etapa, código e pedido em cada visita. Não espera
 * resposta e nunca atrapalha o pagamento. Não usa cookie e não depende do aceite de marketing (consent.ts). O PostHog entrará aqui dentro.
 */
import { checkoutEtapasOn, cleanStepCode, screenRange, type ScreenStep } from "@/lib/checkout/etapas";

const SENT_KEY = "bio_etapas_v1";
const VISIT_KEY = "bio_etapas_visita_v1";

/** Número aleatório desta visita: só na sessão do navegador, nunca em cookie nem ligado à pessoa. */
function visitNumber(storage: Storage): string {
  const saved = storage.getItem(VISIT_KEY);

  if (saved) return saved;

  const created = crypto.randomUUID();
  storage.setItem(VISIT_KEY, created);

  return created;
}

export function marcarEtapa(etapa: ScreenStep, codigo?: string, pedidoId?: string): void {
  if (!checkoutEtapasOn() || typeof window === "undefined") return;

  try {
    const code = cleanStepCode(etapa, codigo);
    const mark = [etapa, code ?? "", pedidoId ?? ""].join("|");
    const sent = JSON.parse(window.sessionStorage.getItem(SENT_KEY) ?? "[]") as string[];

    if (sent.includes(mark)) return;

    window.sessionStorage.setItem(SENT_KEY, JSON.stringify([...sent, mark].slice(-80)));

    void fetch("/api/checkout/etapa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etapa, codigo: code, tela: screenRange(window.innerWidth), visita: visitNumber(window.sessionStorage), pedidoId: pedidoId ?? null }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // sem armazenamento ou bloqueado: a compra segue sem medir
  }
}
