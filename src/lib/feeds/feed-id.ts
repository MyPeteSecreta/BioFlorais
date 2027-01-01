/**
 * Id do produto nos feeds (Google Merchant e Meta) e nos eventos de anúncio (purchase, ViewContent, AddToCart...).
 * O Google aceita no máximo 50 caracteres no id: os slugs mais longos ganham um id curto FIXO (não gerar de novo, senão o item
 * perde o histórico no Merchant). Os demais seguem com o próprio slug. O link do produto continua sendo o slug.
 */

export const FEED_ID_MAX_LENGTH = 50;

export const FEED_SHORT_IDS: Readonly<Record<string, string>> = {
  "kids-floral-em-gotas-momento-reequilibrio-alimentar": "kids-floral-momento-reequilibrio-alimentar",
  "infantil-floral-em-gotas-medos-infantis-e-pesadelos": "infantil-floral-medos-infantis-e-pesadelos",
  "infantil-floral-em-gotas-tirando-a-fralda-e-a-chupeta": "infantil-floral-tirando-a-fralda-e-a-chupeta",
  "pet-floral-em-gotas-carencia-e-sindrome-do-abandono": "pet-floral-carencia-e-sindrome-do-abandono",
  "cosmeticos-sabonete-liquido-reequilibrio-dos-chakras": "cosmeticos-sabonete-reequilibrio-dos-chakras",
  "cosmeticos-pet-condicionador-ansiedade-pelos-claros": "cosmeticos-pet-cond-ansiedade-pelos-claros",
  "cosmeticos-pet-condicionador-ansiedade-pelos-escuros": "cosmeticos-pet-cond-ansiedade-pelos-escuros",
  "cosmeticos-pet-condicionador-ansiedade-pelos-claros-5l": "cosmeticos-pet-cond-ansiedade-pelos-claros-5l",
  "cosmeticos-pet-condicionador-ansiedade-pelos-escuros-5l": "cosmeticos-pet-cond-ansiedade-pelos-escuros-5l",
  "cosmeticos-pet-higiene-oral-spray-para-halito-menta": "cosmeticos-pet-spray-para-halito-menta",
  // 24/12: aromatizadores entram no feed; este é o único deles com mais de 50 caracteres
  "home-care-aromatizador-spray-reequilibrio-do-ambiente": "home-care-aromatizador-reequilibrio-do-ambiente",
  // 01/01/2027 (#120): nomes com "Depress" liberados nos feeds; os dois com mais de 50 caracteres ganham id curto fixo
  "cosmeticos-pet-perfume-spray-tristeza-e-depressao-500ml": "cosmeticos-pet-perfume-tristeza-e-depressao-500ml",
  "cosmeticos-pet-floral-de-ambiente-tristeza-e-depressao": "cosmeticos-pet-ambiente-tristeza-e-depressao",
};

export const feedItemId = (slug: string) => FEED_SHORT_IDS[slug] ?? slug;
