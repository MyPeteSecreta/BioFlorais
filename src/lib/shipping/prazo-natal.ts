/*
 * Prazo de entrega de Natal (Luis, 10/12/2026): soma dias ao prazo que o cliente vê, conforme o DIA DA COMPRA
 * no horário de São Paulo. Datas num lugar só: para mudar, edite NATAL_FAIXAS (dia inicial e final, inclusive).
 *   18 a 22/12 = +10 dias | 23 a 25/12 = +7 | 26 a 30/12 = +4 | 31/12 e 01/01 = +3 (Luis, 11/12) |
 *   fora disso (a partir de 02/01) = prazo normal da transportadora.
 * Usado na cotação do Melhor Envio (melhorenvio.ts): página do produto, sacola, checkout, B2B e mostruário.
 * Mesma regra e mesmo arquivo da My Pet (consistência entre as marcas).
 */

export type FaixaNatal = { de: string; ate: string; diasExtras: number };

export const NATAL_FAIXAS: FaixaNatal[] = [
  { de: "2026-12-18", ate: "2026-12-22", diasExtras: 10 },
  { de: "2026-12-23", ate: "2026-12-25", diasExtras: 7 },
  { de: "2026-12-26", ate: "2026-12-30", diasExtras: 4 },
  { de: "2026-12-31", ate: "2027-01-01", diasExtras: 3 },
];

/** Dia de hoje em São Paulo no formato AAAA-MM-DD. */
export function diaEmSaoPaulo(agora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);
  const pega = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${pega("year")}-${pega("month")}-${pega("day")}`;
}

/** Dias a somar no prazo para uma compra feita agora (0 fora das faixas). */
export function diasExtrasNatal(agora: Date = new Date()): number {
  const dia = diaEmSaoPaulo(agora);
  const faixa = NATAL_FAIXAS.find((f) => dia >= f.de && dia <= f.ate);
  return faixa ? faixa.diasExtras : 0;
}

/** Prazo mostrado ao cliente: o da transportadora + os dias de Natal. Prazo 0 (desconhecido) fica 0. */
export function prazoComNatal(etaDias: number, agora: Date = new Date()): number {
  if (!Number.isFinite(etaDias) || etaDias <= 0) return etaDias;
  return etaDias + diasExtrasNatal(agora);
}
