/**
 * Guias por assunto (item 64, lote 2): páginas que respondem a uma dúvida que vale para várias linhas, não para um produto só.
 * Mesmas regras dos guias de produto: resposta no começo, nada inventado, sem promessa de saúde ou cura, sem superioridade
 * terapêutica, sem marca de terceiros, sem identificar o fundador e sempre com o aviso de que floral não é medicamento.
 * Página em /guia/<slug> (a mesma rota dos guias de produto).
 */

import type { GuideLink } from "@/lib/content/guides";

export type TopicGuide = {
  slug: string;
  title: string;
  description: string;
  /** Resposta direta, no começo da página. */
  answer: string;
  /** Botão principal (linha ou página de compra). */
  cta: { label: string; path: string };
  sections: Array<{ heading: string; paragraphs: string[] }>;
  /** Tabela opcional, feita só com dados do cadastro dos produtos. */
  table?: { caption: string; head: [string, string, string]; rows: Array<[string, string, string]> };
  faq: Array<{ question: string; answer: string }>;
  related: GuideLink[];
  /** AAAA-MM-DD da última revisão do texto. */
  updatedAt: string;
};

export const TOPIC_GUIDES: readonly TopicGuide[] = [
  {
    slug: "bio-florais-e-florais-de-bach",
    title: "Bio Florais e Florais de Bach: qual a diferença?",
    description: "Florais de Bach é o sistema criado por Edward Bach. Bio Florais é uma marca brasileira, desde 1997, de florais prontos para uso. Veja o que muda.",
    answer:
      "Florais de Bach é o nome do sistema de essências florais criado pelo médico inglês Edward Bach. A Bio Florais é uma marca brasileira, desde 1997, inspirada nessa filosofia, com essências de flores frescas brasileiras em fórmulas prontas para uso. Não é medicamento.",
    cta: { label: "Conhecer os florais Bio Florais", path: "/linha/adulto" },
    sections: [
      {
        heading: "Filosofia, sistema e marca: três coisas diferentes",
        paragraphs: [
          "A filosofia é a ideia de usar essências de flores para acompanhar o equilíbrio emocional. Ela ficou conhecida pelo trabalho de Edward Bach, na Inglaterra, na primeira metade do século XX.",
          "O sistema de Bach reúne 38 essências preparadas com flores da Inglaterra. No Brasil, muita gente chama qualquer floral de \"floral de Bach\", mas o nome se refere a esse sistema.",
          "A Bio Florais é uma marca brasileira. Ela se inspira na filosofia de Bach, mas tem essências próprias, preparadas com flores frescas brasileiras, e fórmulas próprias.",
        ],
      },
      {
        heading: "O que é um floral pronto para uso",
        paragraphs: [
          "Antes, era comum consultar um terapeuta floral, receber uma fórmula individual e levá-la a uma farmácia de manipulação para preparar.",
          "A Bio Florais nasceu para disseminar e popularizar a terapia floral. Com esse propósito, criou o sistema Bio Florais de florais prontos para uso: cada frasco já traz uma composição de várias essências, com um nome ligado a uma situação do dia a dia, como Sono, Stress ou Mudanças na Vida. Você escolhe a versão e compra pronta, sem precisar mandar preparar.",
        ],
      },
      {
        heading: "Linhas para cada fase e para pets",
        paragraphs: [
          "Os florais Bio Florais em gotas vêm em frascos de 31 ml e são divididos por público: Adulto, Teen, Kids, Infantil, Baby e Pet. A linha Virtudes Divinas tem frascos de 15 ml.",
          "Os florais em gotas são sem álcool. A exceção é a linha Dose Única (7 ml), que contém álcool porque é conservada em brandy. Leia sempre o rótulo do produto que você escolher.",
        ],
      },
    ],
    table: {
      caption: "Resumo das diferenças",
      head: ["", "Florais de Bach", "Bio Florais"],
      rows: [
        ["O que é", "Sistema de essências criado por Edward Bach", "Marca brasileira de florais, desde 1997"],
        ["Flores", "Flores da Inglaterra", "Flores frescas brasileiras"],
        ["Como chega a você", "Essências avulsas, usadas sozinhas ou combinadas", "Fórmulas prontas, cada uma com várias essências e um nome"],
        ["Álcool", "Depende do fabricante: leia o rótulo", "Gotas sem álcool; a Dose Única contém álcool"],
        ["Linhas", "Depende do fabricante", "Adulto, Teen, Kids, Infantil, Baby, Pet, Dose Única e Virtudes Divinas"],
      ],
    },
    faq: [
      {
        question: "Bio Florais é a mesma coisa que Florais de Bach?",
        answer: "Não. Florais de Bach é o sistema criado por Edward Bach. A Bio Florais é uma marca brasileira, inspirada nessa filosofia, com essências e fórmulas próprias.",
      },
      {
        question: "Quem foi Edward Bach?",
        answer: "Um médico inglês que, na década de 1930, organizou um sistema de 38 essências florais feitas com flores da Inglaterra. A filosofia dele inspirou muitas marcas de florais pelo mundo, inclusive a Bio Florais.",
      },
      {
        question: "Por que a Bio Florais usa flores brasileiras?",
        answer: "Porque a marca nasceu no Brasil e quis valorizar a natureza que temos ao nosso redor. As essências são preparadas com flores frescas brasileiras, e cada rótulo informa as essências da fórmula.",
      },
      {
        question: "Preciso de receita ou de farmácia de manipulação para comprar Bio Florais?",
        answer: "Não. Os florais Bio Florais já vêm prontos, com a composição e o modo de uso no rótulo. Você escolhe a versão pelo nome e pela linha.",
      },
      {
        question: "Um sistema é melhor do que o outro?",
        answer: "Não fazemos essa comparação. São propostas diferentes: essências avulsas de um lado e fórmulas prontas do outro. Floral não é medicamento e não substitui o acompanhamento de um profissional de saúde.",
      },
      {
        question: "Os Florais de Bach têm álcool?",
        answer: "Depende do fabricante e do produto: muitos florais são conservados em brandy ou em outra base alcoólica. Confira no rótulo. Na Bio Florais, as gotas são sem álcool e só a Dose Única contém álcool.",
      },
      {
        question: "Como escolher um floral Bio Florais?",
        answer: "Primeiro, escolha a linha pelo público (adulto, adolescente, criança, bebê ou pet). Depois, escolha o nome que combina com o momento. Se tiver dúvida, faça o teste rápido do site ou fale com a nossa equipe no WhatsApp.",
      },
    ],
    related: [
      { label: "Linha Adulto", path: "/linha/adulto", about: "florais em gotas para adultos, 31 ml" },
      { label: "Linha Pet", path: "/linha/pet", about: "florais em gotas para cães e gatos" },
      { label: "Florais e álcool", path: "/guia/florais-e-alcool", about: "quais produtos têm e quais não têm" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
      { label: "Conheça a Bio Florais", path: "/sobre", about: "a nossa história" },
      { label: "Qual floral combina com você", path: "/quiz", about: "teste rápido" },
    ],
    updatedAt: "2026-12-24",
  },
  {
    slug: "florais-e-alcool",
    title: "Florais e álcool: quais têm e quais não têm",
    description: "Os florais Bio Florais em gotas são sem álcool. A Dose Única contém álcool (brandy). Veja produto a produto e como ler o rótulo.",
    answer:
      "Os florais Bio Florais em gotas (Adulto, Teen, Kids, Infantil, Baby e Pet) e os Flormed em bisnaga são sem álcool. A exceção é a Dose Única, de 7 ml, conservada em brandy. Alguns sprays e cosméticos também levam álcool. Não é medicamento.",
    cta: { label: "Ver os florais em gotas", path: "/linha/adulto" },
    sections: [
      {
        heading: "Como saber se um floral tem álcool",
        paragraphs: [
          "Leia a composição no rótulo. Palavras como \"álcool\", \"brandy\" ou \"solução hidroalcoólica\" indicam que o produto contém álcool.",
          "Nos florais em gotas da Bio Florais, a composição traz as essências florais, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água, sem álcool. Nas linhas Baby e Infantil, o rótulo também traz a frase \"Não contém álcool\".",
        ],
      },
      {
        heading: "A exceção: Dose Única",
        paragraphs: [
          "A Dose Única tem 7 ml e é conservada em solução hidroalcoólica a 20% de brandy, um destilado de vinho. Por isso, ela contém álcool.",
          "Se você não pode ou não quer consumir álcool, escolha a versão em gotas ou o Flormed e deixe a Dose Única de lado.",
        ],
      },
      {
        heading: "E os sprays e cosméticos?",
        paragraphs: [
          "A regra \"sem álcool\" vale para os florais de tomar. Sprays e cosméticos têm outra fórmula: o Perfume Pet leva álcool de cereais, e o Floral de Ambiente Pet e os aromatizadores de ambiente levam álcool. Eles são para o pelo ou para o ambiente, nunca para beber.",
          "Nos shampoos, condicionadores, cremes e sabonetes, confira a lista de ingredientes no rótulo de cada produto.",
        ],
      },
    ],
    table: {
      caption: "Produto a produto, pelo cadastro",
      head: ["Produto", "Apresentação", "Álcool"],
      rows: [
        ["Florais em gotas Adulto, Teen, Kids, Infantil e Baby", "Frasco de 31 ml", "Sem álcool"],
        ["Florais em gotas Pet", "Frasco de 31 ml", "Sem álcool"],
        ["Flormed (adulto e baby)", "Bisnaga de 31 g", "Sem álcool"],
        ["Dose Única", "Frasco de 7 ml", "Contém álcool (brandy)"],
        ["Virtudes Divinas", "Frasco de 15 ml", "Veja no rótulo da versão"],
        ["Perfume Pet", "Spray de 120 ml", "Contém álcool de cereais (uso no pelo)"],
        ["Floral de Ambiente Pet", "Spray de 250 ml", "Contém álcool (uso no ambiente)"],
        ["Aromatizadores de ambiente", "Spray de 240 ml", "Contém álcool (uso no ambiente)"],
      ],
    },
    faq: [
      {
        question: "Os florais em gotas da Bio Florais têm álcool?",
        answer: "Não. Os florais em gotas das linhas Adulto, Teen, Kids, Infantil, Baby e Pet são sem álcool. Leia sempre o rótulo do produto que você escolher.",
      },
      {
        question: "O que a Dose Única leva de diferente?",
        answer: "Ela é conservada em solução hidroalcoólica a 20% de brandy, conforme o cadastro do produto. Por isso, contém álcool, e o modo de uso também é diferente do das gotas.",
      },
      {
        question: "Não posso consumir álcool. Qual escolher?",
        answer: "Escolha os florais em gotas ou o Flormed, que são sem álcool. Evite a Dose Única. Se você está grávida, amamenta ou usa remédios, fale antes com o seu médico.",
      },
      {
        question: "O Perfume Pet tem álcool?",
        answer: "Tem. Ele leva álcool de cereais e é feito para borrifar no pelo, como indica o rótulo. Não é o floral de tomar: para dar ao pet, a opção é o floral em gotas da linha Pet, sem álcool.",
      },
      {
        question: "Os cosméticos da Bio Florais são sem álcool?",
        answer: "A frase \"sem álcool\" vale para os florais de tomar. Cosméticos e sprays têm fórmulas próprias, e alguns levam álcool. Confira a lista de ingredientes no rótulo de cada um.",
      },
      {
        question: "Que florais posso oferecer às crianças?",
        answer: "Use a linha feita para a idade (Baby, Infantil, Kids ou Teen) e siga o rótulo. Essas linhas são sem álcool. A Dose Única contém álcool. Em caso de dúvida, converse com o pediatra.",
      },
    ],
    related: [
      { label: "Linha Adulto", path: "/linha/adulto", about: "florais em gotas, sem álcool" },
      { label: "Linha Infantil", path: "/linha/infantil", about: "florais em gotas para crianças, sem álcool" },
      { label: "Linha Pet", path: "/linha/pet", about: "florais em gotas para pets, sem álcool" },
      { label: "Linha Dose Única", path: "/linha/dose-unica", about: "7 ml, contém álcool (conservada em brandy)" },
      { label: "Bio Florais e Florais de Bach", path: "/guia/bio-florais-e-florais-de-bach", about: "qual a diferença" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-12-24",
  },
];

export const findTopicGuide = (slug: string) => TOPIC_GUIDES.find((guide) => guide.slug === slug) ?? null;
