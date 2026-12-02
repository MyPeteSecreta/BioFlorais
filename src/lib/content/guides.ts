/**
 * Guias explicativos por produto (item 64): resposta no começo, uso conforme o rótulo, perguntas frequentes e links.
 * Regras: sem promessa de saúde ou cura, sem estudo, matéria ou depoimento inventado, sem marca de terceiros, sempre
 * com o aviso de que floral não é medicamento. Um guia por entrada; página em /guia/<slug>.
 */

export type GuideLink = { label: string; path: string; about: string };

export type Guide = {
  slug: string;
  productSlug: string;
  title: string;
  description: string;
  /** Resposta direta, no começo da página. */
  answer: string;
  /** Foto inteira, nunca cortada: frasco recortado quando existir; senão, a foto ambientada do produto. */
  image: { src: string; alt: string; width: number; height: number };
  facts: Array<{ label: string; value: string }>;
  /** Texto do rótulo (cadastro do produto), sem reescrever. */
  howToUse: string;
  ingredients: string;
  labelNotice: string;
  faq: Array<{ question: string; answer: string }>;
  related: GuideLink[];
  /** AAAA-MM-DD da última revisão do texto. */
  updatedAt: string;
};

export const GUIDES: readonly Guide[] = [
  {
    slug: "floral-sono",
    productSlug: "adulto-floral-em-gotas-sono",
    title: "Floral Sono Bio Florais: o que é e como usar",
    description: "O que é o Floral Sono Bio Florais, como tomar conforme o rótulo, composição e perguntas frequentes. Sem álcool. Não é medicamento.",
    answer:
      "O Floral Sono Bio Florais é um composto de essências florais brasileiras em gotas, sem álcool, em frasco de 31 ml, de uso adulto, para acompanhar a rotina da noite. Pelo rótulo, tomam-se 4 gotas, três vezes ao dia, sob a língua ou diluídas em água. Não é medicamento nem calmante.",
    // Foto ambientada do produto, inteira (Luis, 29/11): usada quando não há frasco recortado.
    image: { src: "/products/floral-adulto/sono/sono.png", alt: "Floral Sono Bio Florais, linha Adulto, sobre a mesa", width: 1023, height: 1537 },
    facts: [
      { label: "Produto", value: "Floral em gotas Sono, linha Adulto" },
      { label: "Apresentação", value: "Frasco de 31 ml com conta-gotas" },
      { label: "Álcool", value: "Sem álcool" },
      { label: "Uso", value: "Adulto" },
      { label: "Marca", value: "Bio Florais, desde 1997" },
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
    ingredients:
      "3 ppm de essências florais líquidas (Mimosa – Fuchsia x hybida, Alba – Catharanthus roseus, Nivus – Rhododendron x simsii, Cosmos – Bidens sulphurea), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      { question: "O que é o Floral Sono?", answer: "É um composto de essências florais em gotas, sem álcool, da linha Adulto da Bio Florais, para quem quer incluir os florais na rotina da noite." },
      { question: "Como tomar?", answer: "Conforme o rótulo: 4 gotas, três vezes ao dia, sob a língua ou diluídas em água, se quiser atenuar o gosto." },
      { question: "É um calmante ou remédio para dormir?", answer: "Não. Não é medicamento, calmante nem indutor do sono. Se o seu sono mudar de forma persistente, procure um médico." },
      { question: "Tem álcool?", answer: "O Floral Sono em gotas não tem álcool. Atenção: o Floral Sono em Dose Única (7 ml) é diferente e contém álcool, porque é conservado em brandy." },
      { question: "Posso usar junto com os meus remédios?", answer: "O floral não substitui medicamento. Não interrompa nenhum tratamento e converse com o seu médico." },
      { question: "Serve para crianças ou bebês?", answer: "Esta versão é de uso adulto. Para crianças e bebês há linhas próprias, com o seu rótulo." },
      { question: "Qual a diferença para o Flormed Sono?", answer: "O Floral Sono é em gotas, em frasco de 31 ml. O Flormed Sono leva as essências Bio Florais Sono em bisnaga de 31 g, com sabor de baunilha, também sem álcool." },
      { question: "Onde comprar e como pagar?", answer: "Na loja oficial, com entrega em todo o Brasil, Pix ou cartão de crédito. Frete grátis a partir de R$ 70,00 em produtos." },
    ],
    related: [
      { label: "Comprar o Floral Sono", path: "/produto/adulto-floral-em-gotas-sono", about: "preço e compra" },
      { label: "Flormed Sono", path: "/produto/adulto-flormed-sono", about: "em bisnaga de 31 g" },
      { label: "Floral Sono em dose única", path: "/produto/dose-unica-floral-dose-unica-sono", about: "7 ml, contém álcool (conservado em brandy)" },
      { label: "Floral Sono Infantil", path: "/produto/infantil-floral-em-gotas-sono", about: "linha Infantil" },
      { label: "Floral Sono Baby", path: "/produto/baby-floral-em-gotas-sono", about: "linha Baby" },
      { label: "Linha Adulto", path: "/linha/adulto", about: "todos os florais adultos" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-11-29",
  },
];

export const findGuide = (slug: string) => GUIDES.find((guide) => guide.slug === slug) ?? null;
export const guideForProduct = (productSlug: string) => GUIDES.find((guide) => guide.productSlug === productSlug) ?? null;
