/**
 * Páginas de venda com texto de busca próprio (SEO Bio, lote 2, 24/12/2026: itens 1 a 3 de OPORTUNIDADES_E_PAUTAS_BIO_24_12).
 * Título e descrição de busca, abertura e perguntas frequentes de produtos que já aparecem no Google; abertura e guias da Linha Pet.
 *
 * Regras: sem promessa de saúde ou cura, sem a palavra "calmante"; gotas e composição iguais ao rótulo/cadastro
 * (product-content.ts); nenhum preço escrito aqui (o preço vem sempre do catálogo). Fica fora das páginas para mexer pouco nelas.
 */

export type SalesFaq = { question: string; answer: string };
export type SalesLink = { label: string; path: string; about: string };

export type ProductSalesSeo = {
  /** <title> completo (já com "| Bio Florais"), até 65 caracteres. */
  title: string;
  /** meta description, até 160 caracteres. */
  description: string;
  /** Abertura logo abaixo do nome do produto. */
  intro: string;
  faq: SalesFaq[];
  links: SalesLink[];
};

const GUIA_ALCOOL: SalesLink = {
  label: "Florais e álcool",
  path: "/guia/florais-e-alcool",
  about: "quais produtos da Bio Florais têm álcool e quais não têm",
};

export const PRODUCT_SALES_SEO: Record<string, ProductSalesSeo> = {
  "pet-floral-em-gotas-ansiedade": {
    title: "Floral Ansiedade Pet para cães e gatos, 31 ml | Bio Florais",
    description:
      "Floral Ansiedade Pet em gotas, sem álcool, para cães e gatos agitados na rotina. Frasco de 31 ml. Veja quantas gotas dar por porte.",
    intro:
      "Para o cão ou o gato que fica agitado, inquieto ou não consegue relaxar com a rotina e as novidades da casa. O Floral Ansiedade Pet é um dos mais pedidos da linha Pet da Bio Florais: vem em gotas, sem álcool, em frasco de 31 ml, e pode ser dado direto na boca ou no bebedouro.",
    faq: [
      {
        question: "Quantas gotas do Floral Ansiedade dar ao cachorro ou ao gato?",
        answer:
          "Pelo modo de uso da embalagem: pequeno porte, 2 gotas 3 vezes ao dia; médio porte, 4 gotas 3 vezes ao dia; grande porte, 6 gotas 3 vezes ao dia, direto na boca.",
      },
      {
        question: "Posso colocar no bebedouro?",
        answer:
          "Pode. Use 10 gotas (pequeno porte), 20 gotas (médio porte) ou 30 gotas (grande porte) em 300 ml de água e troque a água 2 vezes ao dia.",
      },
      {
        question: "Serve para gatos?",
        answer: "Sim. A embalagem indica o floral para cães e gatos.",
      },
      {
        question: "O Floral Ansiedade Pet tem álcool?",
        answer:
          "Não. A composição é: 3 ppm de essências florais líquidas, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água.",
      },
      {
        question: "Tem em petisco?",
        answer: "Tem. O Snack Floral Ansiedade, em pacote de 40 g, faz parte da mesma linha Pet.",
      },
      {
        question: "O floral substitui o veterinário?",
        answer:
          "Não. Floral não é medicamento. Se a mudança de comportamento continuar ou o pet mostrar sinais de sofrimento, leve-o ao veterinário.",
      },
    ],
    links: [
      { label: "Snack Floral Ansiedade", path: "/produto/pet-snack-floral-ansiedade", about: "a mesma proposta em petisco, 40 g" },
      { label: "Carência e Abandono Pet", path: "/guia/floral-carencia-pet", about: "para o pet que sofre quando fica sozinho" },
      { label: "Latido Excessivo Pet", path: "/guia/floral-latido-excessivo-pet", about: "para o cão que late muito" },
      { label: "Medo Pet", path: "/guia/floral-medo-pet", about: "para o animal que se assusta com facilidade" },
      { label: "Como dar floral ao pet", path: "/guia/como-dar-floral-ao-pet", about: "na boca, no petisco ou no bebedouro, passo a passo" },
      { label: "Florais para gatos", path: "/guia/florais-para-gatos", about: "quais florais da linha Pet servem para o seu gato" },
      { label: "Todos os florais Pet", path: "/linha/pet", about: "escolha pela situação do seu pet" },
    ],
  },

  "adulto-floral-em-gotas-sensacao-de-ansiedade": {
    title: "Floral Sensação de Ansiedade em gotas, sem álcool | Bio Florais",
    description:
      "Floral Sensação de Ansiedade Bio Florais: gotas sem álcool, 31 ml, para dias de tensão e pressa. Veja como tomar e as dúvidas mais comuns.",
    intro:
      "O Floral Sensação de Ansiedade reúne 3 essências florais brasileiras (Genái, Nivus e Alba) em gotas, sem álcool, em frasco de 31 ml.",
    faq: [
      {
        question: "Como tomar o Floral Sensação de Ansiedade?",
        answer:
          "4 gotas, três vezes ao dia. Pode pingar embaixo da língua ou em um pouco de água, se quiser atenuar o gosto.",
      },
      {
        question: "Tem álcool?",
        answer:
          "Não. A composição é: 3 ppm de essências florais líquidas, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água.",
      },
      {
        question: "É um remédio para ansiedade?",
        answer:
          "Não. O nome fala de um estado de espírito, e não da doença ansiedade. O floral não é ansiolítico, não é medicamento e não substitui acompanhamento médico ou psicológico. Se a ansiedade atrapalha a sua vida, procure um profissional de saúde.",
      },
      {
        question: "Quais flores fazem parte do composto?",
        answer: "Genái (Ixora coccinea), Nivus (Rhododendron x simsii) e Alba (Catharanthus roseus).",
      },
      {
        question: "Qual a diferença para o Dose Única Ansiedade?",
        answer:
          "O Dose Única Ansiedade vem em 7 ml, para levar na bolsa, e contém álcool. O Sensação de Ansiedade em gotas tem 31 ml e não tem álcool.",
      },
      {
        question: "Tem versão para crianças?",
        answer: "Tem. Há o Floral Infantil Ansiedade e o Floral Kids Ansiedade, ambos em frasco de 31 ml.",
      },
    ],
    links: [
      { label: "Dose Única Ansiedade", path: "/produto/dose-unica-floral-dose-unica-ansiedade", about: "7 ml para levar na bolsa (contém álcool)" },
      { label: "Floral Kids Ansiedade", path: "/produto/kids-floral-em-gotas-ansiedade", about: "versão da linha Kids, 31 ml" },
      GUIA_ALCOOL,
      { label: "Bio Florais e Florais de Bach", path: "/guia/bio-florais-e-florais-de-bach", about: "o que muda entre os dois" },
    ],
  },
};

export const productSalesSeo = (slug: string): ProductSalesSeo | null => PRODUCT_SALES_SEO[slug] ?? null;

export type LineSalesSeo = {
  /** Abertura logo abaixo da descrição curta da linha (sem abertura, a linha mostra só os guias). */
  intro?: string;
  /** Aviso no FIM da página da linha, legível (BIO-2603, Luis 26/12: fora do destaque do alto, nunca apagado). */
  notice?: string;
  /** Mostrar nome e preço em texto nos cartões (a arte do cartão é só imagem). */
  cardNameAndPrice: boolean;
  guides: SalesLink[];
};

export const LINE_SALES_SEO: Record<string, LineSalesSeo> = {
  pet: {
    intro:
      "Florais Bio Florais Pet para cães e gatos, sem álcool. Os florais em gotas vêm em frasco de 31 ml, cada um com o nome da situação do dia a dia: Ansiedade, Medo, Carência e Síndrome do Abandono, Latido Excessivo, Viagens, Adaptação a um Novo Lar e outros. Dá para pingar direto na boca ou no bebedouro, com as gotas pelo porte que estão na embalagem. Também há o Snack Floral, em petisco de 40 g.",
    notice: "Floral não é medicamento e não substitui o veterinário.",
    cardNameAndPrice: true,
    guides: [
      { label: "Carência e Abandono Pet: o pet que fica sozinho", path: "/guia/floral-carencia-pet", about: "o que observar e qual floral escolher" },
      { label: "Latido Excessivo Pet: o que observar no seu cão", path: "/guia/floral-latido-excessivo-pet", about: "como usar e perguntas frequentes" },
      { label: "Floral Medo: adulto, infantil ou pet?", path: "/guia/floral-medo", about: "as versões do floral Medo, lado a lado" },
      { label: "Hiperatividade Pet: o pet que não para", path: "/guia/floral-hiperatividade-pet", about: "como usar e perguntas frequentes" },
      { label: "Como dar floral ao pet: o passo a passo", path: "/guia/como-dar-floral-ao-pet", about: "na boca, no petisco ou no bebedouro" },
      { label: "Florais para gatos: quais escolher", path: "/guia/florais-para-gatos", about: "os florais da linha Pet indicados para gatos" },
      GUIA_ALCOOL,
    ],
  },
  adulto: {
    cardNameAndPrice: false,
    guides: [
      { label: "Floral Sono: como usar na rotina da noite", path: "/guia/floral-sono", about: "o que é, como tomar e perguntas frequentes" },
      { label: "Floral Stress: para os dias de tensão", path: "/guia/floral-stress", about: "como tomar e as versões em gotas, bisnaga e dose única" },
      { label: "Floral Autoestima: o que é e como usar", path: "/guia/floral-autoestima", about: "para a fase de olhar mais para si" },
      { label: "Momento do Estudante: para a época de provas", path: "/guia/floral-momento-do-estudante", about: "como usar na rotina de estudo" },
      { label: "Reequilíbrio dos Chakras: o floral e o ritual", path: "/guia/floral-reequilibrio-dos-chakras", about: "gotas, creme e sabonete da mesma linha" },
      { label: "Floral Sensação de Ansiedade: o que é e como tomar", path: "/guia/floral-sensacao-de-ansiedade", about: "para a cabeça que não desliga dos afazeres" },
      { label: "Floral Rescue: para os momentos marcantes", path: "/guia/floral-rescue", about: "como usar e as versões por idade" },
      { label: "Floral Redução de Peso: o que ele faz e o que não faz", path: "/guia/floral-reducao-de-peso", about: "como tomar e as dúvidas mais comuns" },
      { label: "Bio Florais e Florais de Bach: o que muda", path: "/guia/bio-florais-e-florais-de-bach", about: "as diferenças entre os dois" },
      GUIA_ALCOOL,
    ],
  },
};

export const lineSalesSeo = (slug: string): LineSalesSeo | null => LINE_SALES_SEO[slug] ?? null;

/**
 * Só título e descrição de busca (sem abertura nem perguntas novas) dos adultos prioritários (COM-2608, Mestre 26/12/2026).
 * As descrições antigas não diziam gotas, sem álcool nem 31 ml. Situação do dia a dia, sem promessa e sem preço.
 */
export const PRODUCT_SEARCH_META: Readonly<Record<string, { title: string; description: string }>> = {
  "adulto-floral-em-gotas-stress": {
    title: "Floral Stress em gotas, sem álcool | Bio Florais",
    description: "Casa, trabalho e mil coisas para resolver? Floral Stress Bio Florais: gotas sem álcool, 31 ml, para a sua pausa do dia. Veja as essências e como tomar.",
  },
  "adulto-floral-em-gotas-rescue": {
    title: "Floral Rescue em gotas, sem álcool | Bio Florais",
    description: "Dia de imprevisto e correria? Floral Rescue Bio Florais: gotas sem álcool, 31 ml, para levar na bolsa. Veja as essências e como tomar.",
  },
  "adulto-floral-em-gotas-sono": {
    title: "Floral Sono em gotas, sem álcool | Bio Florais",
    description: "Luz baixa, celular longe e o seu ritual da noite. Floral Sono Bio Florais: gotas sem álcool, 31 ml. Veja as essências e como tomar.",
  },
  "adulto-floral-em-gotas-medo": {
    title: "Floral Medo em gotas, sem álcool | Bio Florais",
    description: "Prova, viagem ou conversa difícil pela frente? Floral Medo Bio Florais: gotas sem álcool, 31 ml, para adultos. Veja as essências e como tomar.",
  },
  "adulto-floral-em-gotas-carencia-de-alegria": {
    title: "Floral Carência de Alegria em gotas | Bio Florais",
    description: "Dias sem graça e vontade de retomar o que você gosta? Floral Carência de Alegria Bio Florais: gotas sem álcool, 31 ml. Veja como tomar.",
  },
  "adulto-floral-em-gotas-tristeza-estado-depressivo": {
    title: "Floral Tristeza em gotas, sem álcool | Bio Florais",
    description: "Para acompanhar dias mais quietos e fases de mudança. Floral Tristeza Bio Florais: gotas sem álcool, 31 ml. Veja as essências e como tomar.",
  },
  "adulto-floral-em-gotas-reducao-de-peso": {
    title: "Floral Redução de Peso em gotas | Bio Florais",
    description: "Rotina nova e vontade de cuidar de você? Floral Redução de Peso Bio Florais: gotas sem álcool, 31 ml, para adultos. Veja como tomar.",
  },
  "adulto-floral-em-gotas-fase-da-menopausa": {
    title: "Floral Fase da Menopausa em gotas | Bio Florais",
    description: "Uma fase nova pede um tempo só seu. Floral Fase da Menopausa Bio Florais: gotas sem álcool, 31 ml. Veja as essências e como tomar.",
  },
};

/** Título e descrição de busca próprios, ou null quando a página usa os do cadastro. */
export const productSearchMeta = (slug: string): { title: string; description: string } | null => PRODUCT_SALES_SEO[slug] ?? PRODUCT_SEARCH_META[slug] ?? null;
