/**
 * COMBOS V4.2 (Luis, 25/12/2026): "Veja mais 3 sugestões para você" na página do produto.
 *  - Combinações escolhidas por nós (matriz V3); a cliente pode trocar versões depois.
 *  - Desconto em % sobre os preços EFETIVOS de cada item (5% ou 8%), arredondado ao centavo: a conta é SEMPRE do servidor
 *    (calculateSelectedOffers), a tela só mostra.
 *  - Frete econômico grátis próprio do combo (mesmo abaixo de R$ 70, depois do desconto e do Pix). Tirar ou trocar um item
 *    desfaz o combo e volta a regra geral de R$ 70.
 *  - Cupom NÃO soma com estes combos na prévia (até decisão do Luis).
 *  - Não somam com campanha (Esquenta/Black): na campanha ficam de fora (campaign-offers.ts).
 *  - Textos sem promessa de saúde e sem orientação de uso conjunto.
 *  - Custo e margem: AUSENTE (sem fonte); validar antes de publicar.
 */

import { getProduct } from "@/lib/catalog/bio-products";
import { FLORMED_PET_BY_DROPS, flormedPetCounterpart } from "@/lib/catalog/flormed-pet-pairs";

/** Liga os combos V4.2 (Meta 1 e 2). Nada vai ao ar sem o push do Luis. */
export const COMBOS_V42_ON = true;

/** Teste das 3 apresentações (A faixa, B lista, C abas) por visitante. DESLIGADO: com false, todo mundo vê a A. */
export const COMBOS_V42_TESTE_ABC_ON = false;

export type ComboV42Presentation = "A" | "B" | "C";
export const COMBOS_V42_PRESENTATIONS: readonly ComboV42Presentation[] = ["A", "B", "C"];

export type ComboV42Code =
  | "BIO_V42_ADULTO_TRIO"
  | "BIO_V42_ADULTO_DUPLA"
  | "BIO_V42_ADULTO_AMBIENTE"
  | "BIO_V42_FLORMED_DUPLA"
  | "BIO_V42_FLORMED_FLORAL"
  | "BIO_V42_FLORMED_AMBIENTE"
  | "BIO_V42_FLORMED_TRIO";

const adult = (key: string) => `adulto-floral-em-gotas-${key}`;
const aroma = (key: string) => `home-care-aromatizador-spray-${key}`;

export const AROMAS_V42 = ["serenidade", "harmonia", "bem-estar", "reequilibrio-do-ambiente", "limpeza-e-protecao"].map(aroma);
export const FLORMED_PET_V42 = Object.values(FLORMED_PET_BY_DROPS);
export const PET_DROPS_V42 = Object.keys(FLORMED_PET_BY_DROPS);

/** Adulto: o floral da página (âncora) e o 2º floral, na ordem em que aparecem (o 1º é o sugerido; matriz V3). */
export const ADULT_ANCHORS_V42: Readonly<Record<string, readonly string[]>> = {
  [adult("sensacao-de-ansiedade")]: [adult("rescue"), adult("stress"), adult("sono"), adult("falta-de-tolerancia")],
  [adult("falta-de-tolerancia")]: [adult("perfeccionismo"), adult("stress"), adult("sono"), adult("rescue")],
};

/**
 * "Leve 2 florais" nos adultos prioritários (COM-2608, Mestre 26/12/2026): só o combo "Dois florais" (5%), sem trio nem
 * "Floral + ambiente". Todos R$ 35,90 e 31 ml (conferido no catálogo); o 1º da lista é o par sugerido, a cliente troca o 2º.
 * Pares por afinidade de momento do dia a dia, sem promessa de saúde.
 */
export const ADULT_DUO_ONLY_ANCHORS_V42: Readonly<Record<string, readonly string[]>> = {
  [adult("stress")]: [adult("sono"), adult("rescue"), adult("sensacao-de-ansiedade"), adult("medo")],
  [adult("rescue")]: [adult("sensacao-de-ansiedade"), adult("stress"), adult("sono"), adult("medo")],
  [adult("sono")]: [adult("stress"), adult("sensacao-de-ansiedade"), adult("rescue"), adult("carencia-de-alegria")],
  [adult("medo")]: [adult("sensacao-de-ansiedade"), adult("rescue"), adult("stress"), adult("sono")],
  [adult("carencia-de-alegria")]: [adult("tristeza-estado-depressivo"), adult("sono"), adult("stress"), adult("sensacao-de-ansiedade")],
  [adult("tristeza-estado-depressivo")]: [adult("carencia-de-alegria"), adult("sono"), adult("stress"), adult("sensacao-de-ansiedade")],
  [adult("reducao-de-peso")]: [adult("stress"), adult("sono"), adult("sensacao-de-ansiedade"), adult("fase-da-menopausa")],
  [adult("fase-da-menopausa")]: [adult("sono"), adult("stress"), adult("carencia-de-alegria"), adult("sensacao-de-ansiedade")],
};

/** Todos os florais com "Dois florais": os do trio/ambiente (acima) e os prioritários só com a dupla. */
export const ADULT_DUO_ANCHORS_V42: Readonly<Record<string, readonly string[]>> = { ...ADULT_ANCHORS_V42, ...ADULT_DUO_ONLY_ANCHORS_V42 };
const ADULT_SECONDS = [...new Set(Object.values(ADULT_ANCHORS_V42).flat())];
const ADULT_DUO_SECONDS = [...new Set(Object.values(ADULT_DUO_ANCHORS_V42).flat())];

type Definition = {
  code: ComboV42Code;
  title: string;
  percent: number;
  /** Produtos permitidos em cada posição (a ordem dos productSlugs enviados segue estas posições). */
  slots: readonly (readonly string[])[];
  /** true = os produtos têm de ser diferentes entre si. */
  distinct: boolean;
};

export const COMBOS_V42: readonly Definition[] = [
  { code: "BIO_V42_ADULTO_TRIO", title: "Dois florais + ambiente", percent: 8, slots: [Object.keys(ADULT_ANCHORS_V42), ADULT_SECONDS, AROMAS_V42], distinct: true },
  { code: "BIO_V42_ADULTO_DUPLA", title: "Dois florais", percent: 5, slots: [Object.keys(ADULT_DUO_ANCHORS_V42), ADULT_DUO_SECONDS], distinct: true },
  { code: "BIO_V42_ADULTO_AMBIENTE", title: "Floral + ambiente", percent: 8, slots: [Object.keys(ADULT_ANCHORS_V42), AROMAS_V42], distinct: true },
  { code: "BIO_V42_FLORMED_DUPLA", title: "2 Flormed Pet", percent: 5, slots: [FLORMED_PET_V42, FLORMED_PET_V42], distinct: false },
  { code: "BIO_V42_FLORMED_FLORAL", title: "Flormed Pet + floral em gotas", percent: 5, slots: [FLORMED_PET_V42, PET_DROPS_V42], distinct: false },
  { code: "BIO_V42_FLORMED_AMBIENTE", title: "Flormed Pet + aromatizador", percent: 8, slots: [FLORMED_PET_V42, AROMAS_V42], distinct: false },
  { code: "BIO_V42_FLORMED_TRIO", title: "2 Flormed Pet + aromatizador", percent: 8, slots: [FLORMED_PET_V42, FLORMED_PET_V42, AROMAS_V42], distinct: false },
];

/** "Dois florais" (BIO-2602, 26/12): na página fica em destaque, fora de "Veja mais sugestões". */
export const COMBO_V42_DOIS_FLORAIS: ComboV42Code = "BIO_V42_ADULTO_DUPLA";

/**
 * "Flormed Pet + Floral Pet" (#120, Mestre 01/01/2027): na página de cada floral pet em gotas com Flormed par, o combo que já
 * existe fica aberto, logo depois dos botões de compra do avulso. Sem Flormed par com preço no catálogo, nada aparece.
 */
export const COMBO_V42_FLORMED_FLORAL: ComboV42Code = "BIO_V42_FLORMED_FLORAL";

export const findComboV42 = (code: string) => COMBOS_V42.find((combo) => combo.code === code) ?? null;

/** Preço do combo: soma dos preços efetivos menos o %, arredondado ao centavo (99,084 -> 99,08; 60,536 -> 60,54). */
export const comboV42PriceCents = (regularCents: number, percent: number) => Math.round((regularCents * (100 - percent)) / 100);

/** Os produtos enviados cabem nas posições do combo? (mesma quantidade, cada um na sua lista, e diferentes quando exigido). */
export function validComboV42Slugs(combo: Definition, slugs: readonly string[]): boolean {
  if (slugs.length !== combo.slots.length) return false;
  if (!slugs.every((slug, index) => combo.slots[index].includes(slug))) return false;

  return !combo.distinct || new Set(slugs).size === slugs.length;
}

/** Quantas unidades de cada produto um combo usa (2 Flormed iguais = 2 unidades do mesmo produto). */
export function comboV42Needs(slugs: readonly string[]): Map<string, number> {
  const needs = new Map<string, number>();
  for (const slug of slugs) needs.set(slug, (needs.get(slug) ?? 0) + 1);

  return needs;
}

export type ComboV42Suggestion = {
  code: ComboV42Code;
  title: string;
  percent: number;
  /** Produtos sugeridos (na ordem das posições). */
  slugs: string[];
  /** Opções de troca por posição (a posição 0 é o produto da página e não troca). */
  swaps: string[][];
};

/** As 3 sugestões da página (null = a página não tem combos V4.2). */
export function comboV42SuggestionsFor(slug: string): ComboV42Suggestion[] | null {
  if (!COMBOS_V42_ON) return null;

  const pick = (code: ComboV42Code, slugs: string[], swaps: string[][]): ComboV42Suggestion => {
    const combo = findComboV42(code)!;

    return { code, title: combo.title, percent: combo.percent, slugs, swaps: swaps.map((list) => list.filter((item) => Boolean(getProduct(item)))) };
  };

  const seconds = ADULT_ANCHORS_V42[slug];

  if (seconds) {
    const [second] = seconds;
    const [firstAroma] = AROMAS_V42;

    return [
      pick("BIO_V42_ADULTO_TRIO", [slug, second, firstAroma], [[slug], [...seconds], AROMAS_V42]),
      pick("BIO_V42_ADULTO_DUPLA", [slug, second], [[slug], [...seconds]]),
      pick("BIO_V42_ADULTO_AMBIENTE", [slug, firstAroma], [[slug], AROMAS_V42]),
    ];
  }

  const duoSeconds = ADULT_DUO_ONLY_ANCHORS_V42[slug];

  if (duoSeconds) return [pick("BIO_V42_ADULTO_DUPLA", [slug, duoSeconds[0]], [[slug], [...duoSeconds]])];

  if (FLORMED_PET_V42.includes(slug)) {
    const drops = flormedPetCounterpart(slug) ?? PET_DROPS_V42[0];
    const [firstAroma] = AROMAS_V42;

    // 4 combos aprovados para o Flormed; a página mostra os 3 de cima e o 4º fica na lista de "ver mais" (prévia: todos aparecem).
    return [
      pick("BIO_V42_FLORMED_DUPLA", [slug, slug], [[slug], FLORMED_PET_V42]),
      pick("BIO_V42_FLORMED_FLORAL", [slug, drops], [[slug], PET_DROPS_V42]),
      pick("BIO_V42_FLORMED_AMBIENTE", [slug, firstAroma], [[slug], AROMAS_V42]),
      pick("BIO_V42_FLORMED_TRIO", [slug, slug, firstAroma], [[slug], FLORMED_PET_V42, AROMAS_V42]),
    ];
  }

  // Floral pet em gotas: só o combo com o seu Flormed par (posição 0 = Flormed, posição 1 = o floral da página; ordem do cadastro).
  const flormedPair = FLORMED_PET_BY_DROPS[slug];

  if (flormedPair) return [pick(COMBO_V42_FLORMED_FLORAL, [flormedPair, slug], [[flormedPair], [slug]])];

  return null;
}
