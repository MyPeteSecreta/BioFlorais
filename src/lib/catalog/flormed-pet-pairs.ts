/**
 * Floral Pet em gotas (frasco de 31 ml) <-> Flormed Pet (bisnaga de 31 g, sem álcool), mesma situação (Luis, 24/12).
 * A página de cada um mostra o outro. Rescue (Flormed) = S.O.S. (gotas): mesma proposta de momentos pontuais.
 */
export const FLORMED_PET_BY_DROPS: Readonly<Record<string, string>> = {
  "pet-floral-em-gotas-agressividade": "pet-flormed-agressividade",
  "pet-floral-em-gotas-ansiedade": "pet-flormed-ansiedade",
  "pet-floral-em-gotas-carencia-e-sindrome-do-abandono": "pet-flormed-carencia-e-sindrome-do-abandono",
  "pet-floral-em-gotas-coprofagia": "pet-flormed-coprofagia",
  "pet-floral-em-gotas-filhotes": "pet-flormed-filhotes",
  "pet-floral-em-gotas-hiperatividade": "pet-flormed-hiperatividade",
  "pet-floral-em-gotas-lambedura-e-automutilacao": "pet-flormed-lambedura",
  "pet-floral-em-gotas-latido-excessivo": "pet-flormed-latido-excessivo",
  "pet-floral-em-gotas-medo": "pet-flormed-medo",
  "pet-floral-em-gotas-s-o-s": "pet-flormed-rescue",
  "pet-floral-em-gotas-stress": "pet-flormed-stress",
};

export const DROPS_BY_FLORMED_PET: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(FLORMED_PET_BY_DROPS).map(([drops, flormed]) => [flormed, drops])
);

/** Slug da outra versão (gotas <-> Flormed Pet) ou null. */
export function flormedPetCounterpart(slug: string): string | null {
  return FLORMED_PET_BY_DROPS[slug] ?? DROPS_BY_FLORMED_PET[slug] ?? null;
}
