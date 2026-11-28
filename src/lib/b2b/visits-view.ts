/**
 * VISITAS DOS VENDEDORES (item 44): tipos e regras puras usadas pela tela e pelo servidor (sem banco).
 * O relatório responde: o que falta enviar, quem chamar e quando voltar.
 */

export type Visit = {
  id: string;
  clientId: string | null;
  storeName: string;
  contactName: string | null;
  phone: string | null;
  result: string | null;
  sendCatalog: boolean;
  catalogSentAt: string | null;
  /** "AAAA-MM-DD" (dia de Brasília). */
  returnOn: string | null;
  salesChance: boolean;
  important: boolean;
  doneAt: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  createdAt: string;
};

export type VisitAction = "catalog_sent" | "done" | "reschedule";

/** Hoje no calendário de São Paulo, "AAAA-MM-DD". */
export function todaySaoPaulo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);

  return date.toISOString().slice(0, 10);
}

/** "AAAA-MM-DD" -> "dd/mm". */
export const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

export function buildVisitReport(visits: readonly Visit[], today: string) {
  const open = visits.filter((visit) => !visit.doneAt);
  const byReturn = (a: Visit, b: Visit) => String(a.returnOn).localeCompare(String(b.returnOn));

  return {
    /** Voltar hoje ou atrasados. */
    due: open.filter((visit) => visit.returnOn && visit.returnOn <= today).sort(byReturn),
    upcoming: open.filter((visit) => visit.returnOn && visit.returnOn > today).sort(byReturn),
    /** Catálogo pedido e ainda não marcado como enviado (continua aqui mesmo depois de "Já voltei"). */
    catalog: visits.filter((visit) => visit.sendCatalog && !visit.catalogSentAt),
    /** Importantes primeiro, depois as chances de venda. */
    call: open.filter((visit) => visit.important || visit.salesChance).sort((a, b) => Number(b.important) - Number(a.important)),
  };
}

export function catalogMessage(contactName: string | null, url: string): string {
  const first = String(contactName ?? "").trim().split(/\s+/)[0];

  return `Olá${first ? `, ${first}` : ""}! Aqui está o catálogo da Bio Florais com preço de lojista: ${url}`;
}

export const mapsUrl = (latitude: number, longitude: number) => `https://www.google.com/maps?q=${latitude},${longitude}`;
