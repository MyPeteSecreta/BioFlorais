/*
 * Prazo de entrega de fim de ano (Luis, 17/12/2026; substitui as regras de 10/12 e 11/12): soma dias ao prazo que o
 * cliente vê, conforme o DIA DA COMPRA no horário de São Paulo. Datas num lugar só: edite NATAL_FAIXAS (dia inicial e final, inclusive).
 *   30/12, 31/12 e 01/01 = +3 dias | 02/01 e 03/01 = +1 dia |
 *   qualquer outro dia (inclusive 18 a 29/12) = prazo normal da transportadora.
 * Nenhuma mensagem de prazo para o cliente ("peça até", contagem): ele vê o prazo no CEP e decide.
 * Usado na cotação do Melhor Envio (melhorenvio.ts): página do produto, sacola, checkout, B2B e mostruário.
 * Mesma regra e mesmo arquivo da My Pet (consistência entre as marcas).
 */

export type FaixaNatal = { de: string; ate: string; diasExtras: number };

export const NATAL_FAIXAS: FaixaNatal[] = [
  { de: "2026-12-30", ate: "2027-01-01", diasExtras: 3 },
  { de: "2027-01-02", ate: "2027-01-03", diasExtras: 1 },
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
