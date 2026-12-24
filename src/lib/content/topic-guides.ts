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
  {
    slug: "como-dar-floral-ao-pet",
    title: "Como dar floral ao pet: gotas por porte e no bebedouro",
    description: "Como dar o floral em gotas ao cão ou ao gato: quantas gotas por porte, direto na boca ou no bebedouro, como diz o rótulo da linha Pet Bio Florais.",
    answer:
      "Pelo rótulo dos florais em gotas da linha Pet da Bio Florais: 2 gotas (porte pequeno), 4 (médio) ou 6 (grande), 3 vezes ao dia, direto na boca; ou 10, 20 ou 30 gotas no bebedouro com 300 ml de água, trocada 2 vezes ao dia. Não é medicamento e não substitui o veterinário.",
    cta: { label: "Ver os florais da linha Pet", path: "/linha/pet" },
    sections: [
      {
        heading: "Quantas gotas: quem decide é o porte",
        paragraphs: [
          "Todos os florais em gotas da linha Pet trazem a mesma orientação no rótulo. A quantidade muda conforme o porte do animal (pequeno, médio ou grande), e não conforme a versão escolhida.",
          "São frascos de 31 ml com conta-gotas, sem álcool, de uso veterinário. Se você não sabe em que porte o seu pet se encaixa, pergunte ao veterinário na próxima consulta.",
        ],
      },
      {
        heading: "Direto na boca",
        paragraphs: [
          "É a primeira forma do rótulo: 2, 4 ou 6 gotas, três vezes ao dia, conforme o porte.",
          "Escolha um momento tranquilo da rotina, como depois do passeio ou da refeição, e faça um carinho em seguida. Assim o momento das gotas vira parte do dia, sem disputa. Depois de usar, feche bem o frasco.",
        ],
      },
      {
        heading: "No bebedouro, para quem não aceita as gotas na boca",
        paragraphs: [
          "A segunda forma do rótulo é pingar o floral na água: 10 gotas para porte pequeno, 20 para médio e 30 para grande, sempre em 300 ml de água. Essa água deve ser trocada duas vezes por dia.",
          "Se mais de um animal bebe da mesma vasilha, todos vão tomar a água com floral. Para dar só a um deles, as gotas na boca são o caminho mais simples.",
        ],
      },
      {
        heading: "Como escolher a versão",
        paragraphs: [
          "Na linha Pet, cada frasco tem o nome de uma situação do dia a dia, como Viagens, Filhotes, Adaptação a um Novo Lar, Aceitando um Novo Animal e Aversão a Banho. Escolha pela situação mais presente na casa.",
          "Floral não é medicamento. Se o comportamento do animal mudou de repente ou vem com outros sinais, como falta de apetite, procure primeiro o veterinário.",
        ],
      },
    ],
    table: {
      caption: "Gotas por porte, pelo rótulo",
      head: ["Porte do animal", "Direto na boca", "No bebedouro (300 ml de água)"],
      rows: [
        ["Pequeno", "2 gotas, 3 vezes ao dia", "10 gotas, água trocada 2 vezes ao dia"],
        ["Médio", "4 gotas, 3 vezes ao dia", "20 gotas, água trocada 2 vezes ao dia"],
        ["Grande", "6 gotas, 3 vezes ao dia", "30 gotas, água trocada 2 vezes ao dia"],
      ],
    },
    faq: [
      {
        question: "Quantas gotas de floral dou ao meu pet?",
        answer: "Depende do porte. Pelo rótulo da linha Pet: 2 gotas para pequeno, 4 para médio e 6 para grande, três vezes ao dia. A quantidade é igual em todas as versões em gotas da linha.",
      },
      {
        question: "Posso pingar o floral na ração ou no petisco?",
        answer: "O rótulo indica duas formas: direto na boca ou na água do bebedouro. Ele não fala em ração nem em petisco, então use uma dessas duas formas.",
      },
      {
        question: "Preciso trocar a água do bebedouro com floral?",
        answer: "Sim. O rótulo pede a troca duas vezes por dia. A cada troca, coloque água limpa e pingue de novo 10, 20 ou 30 gotas, conforme o porte do animal.",
      },
      {
        question: "O floral da linha Pet tem álcool?",
        answer: "Não. Os florais em gotas da linha Pet são sem álcool, em frasco de 31 ml. No rótulo, a composição traz as essências florais, sorbitol e flavorizante de baunilha, entre outros itens.",
      },
      {
        question: "Por quanto tempo dou o floral ao pet?",
        answer: "O rótulo traz a quantidade e quantas vezes por dia, sem um prazo fixo. Observe a rotina do animal e converse com o veterinário sobre o acompanhamento.",
      },
      {
        question: "O floral Pet substitui a consulta?",
        answer: "Não. Floral não é medicamento e não substitui o veterinário. Vacinas, alimentação e consultas continuam como o veterinário orientar; o floral entra como parte da rotina.",
      },
      {
        question: "A mesma dose vale para cães e gatos?",
        answer: "O rótulo da linha Pet dá a dose pelo porte do animal, sem separar espécies. Várias versões citam cães e gatos no cadastro, como Filhotes, Viagens e S.O.S.; veja o guia de florais para gatos.",
      },
    ],
    related: [
      { label: "Linha Pet", path: "/linha/pet", about: "todos os florais em gotas para pets" },
      { label: "Floral Viagens Pet", path: "/produto/pet-floral-em-gotas-viagens", about: "linha Pet, 31 ml" },
      { label: "Floral Filhotes Pet", path: "/produto/pet-floral-em-gotas-filhotes", about: "linha Pet, 31 ml" },
      { label: "Florais para gatos", path: "/guia/florais-para-gatos", about: "versões cujo cadastro cita gatos" },
      { label: "Guia de Carência e Abandono", path: "/guia/floral-carencia-pet", about: "o pet que fica sozinho" },
      { label: "Florais e álcool", path: "/guia/florais-e-alcool", about: "quais produtos têm e quais não têm" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-12-24",
  },
  {
    slug: "florais-para-gatos",
    title: "Florais para gatos: versões em gotas da linha Pet",
    description: "Florais em gotas da linha Pet Bio Florais indicados para cães e gatos: Filhotes, Viagens, Aversão a Banho, S.O.S. e outros. Como dar e quando ir ao veterinário.",
    answer:
      "Na linha Pet da Bio Florais, florais em gotas como Filhotes, Viagens, Aversão a Banho, Adestramento, Fase do Cio e S.O.S. são indicados no cadastro para cães e gatos. São frascos de 31 ml, sem álcool, de uso veterinário. Não é medicamento e não substitui o veterinário.",
    cta: { label: "Ver a linha Pet", path: "/linha/pet" },
    sections: [
      {
        heading: "Qual floral para cada momento do gato",
        paragraphs: [
          "Filhotes: para gatos filhotes, nos períodos de adaptação, socialização e mudanças das primeiras fases da vida. Viagens: para o desconforto, a inquietação ou a dificuldade de adaptação em viagens e deslocamentos.",
          "Aversão a Banho: para resistência, medo ou agitação diante do banho e de outros momentos de higiene. Adestramento: para fases de educação e de aprendizado de novas rotinas.",
          "Fase do Cio: apoio floral aos aspectos emocionais desse período; não interrompe o cio e não é contraceptivo. S.O.S.: para situações inesperadas e mudanças repentinas. Agressividade e Hiperatividade também citam gatos no cadastro.",
        ],
      },
      {
        heading: "Como dar as gotas ao gato",
        paragraphs: [
          "A dose segue o porte do animal, como está no rótulo: 2 gotas (pequeno), 4 (médio) ou 6 (grande), três vezes ao dia, direto na boca. Na dúvida sobre o porte do seu gato, pergunte ao veterinário.",
          "Se ele não aceita as gotas na boca, o rótulo traz a opção do bebedouro: 10, 20 ou 30 gotas em 300 ml de água, trocada duas vezes por dia. O passo a passo está no guia de como dar floral ao pet.",
        ],
      },
      {
        heading: "Rotina que ajuda o gato",
        paragraphs: [
          "Gatos gostam de previsibilidade: horários parecidos para comer e brincar, caixa de areia limpa em lugar sossegado e um canto alto ou escondido para ficar quando a casa está movimentada.",
          "Antes de uma viagem, deixar a caixa de transporte aberta em casa, com um pano conhecido dentro, ajuda o gato a se acostumar com ela aos poucos.",
        ],
      },
      {
        heading: "Quando procurar o veterinário",
        paragraphs: [
          "Gato que para de comer, se esconde por dias, faz xixi fora da caixa de repente ou muda de comportamento sem motivo claro precisa de consulta. Essas mudanças podem ter causa física.",
          "Floral não é medicamento e não substitui o veterinário. Ele acompanha a rotina do animal.",
        ],
      },
    ],
    table: {
      caption: "Florais em gotas cujo cadastro cita gatos",
      head: ["Floral em gotas (linha Pet)", "Momento indicado no cadastro", "Frasco"],
      rows: [
        ["Filhotes", "Gatos filhotes: adaptação, socialização e primeiras fases da vida", "31 ml, sem álcool"],
        ["Viagens", "Desconforto e inquietação em viagens e deslocamentos", "31 ml, sem álcool"],
        ["Aversão a Banho", "Resistência ou medo diante do banho e da higiene", "31 ml, sem álcool"],
        ["Adestramento", "Educação e aprendizado de novas rotinas", "31 ml, sem álcool"],
        ["Fase do Cio", "Aspectos emocionais do período do cio", "31 ml, sem álcool"],
        ["S.O.S.", "Situações inesperadas e mudanças repentinas", "31 ml, sem álcool"],
        ["Agressividade", "Dificuldade de aceitar limites e forte defesa de território, alimento e objetos", "31 ml, sem álcool"],
        ["Hiperatividade", "Gatos muito agitados, com dificuldade de relaxar", "31 ml, sem álcool"],
      ],
    },
    faq: [
      {
        question: "Existe floral para gato?",
        answer: "Sim. Na linha Pet da Bio Florais, várias versões em gotas são indicadas no cadastro para cães e gatos, como Filhotes, Viagens, Aversão a Banho e S.O.S. Leia o rótulo da versão escolhida.",
      },
      {
        question: "Quantas gotas dou ao meu gato?",
        answer: "O rótulo orienta pelo porte: 2 gotas para pequeno, 4 para médio e 6 para grande, três vezes ao dia, direto na boca. Se tiver dúvida sobre o porte, confirme com o veterinário.",
      },
      {
        question: "Meu gato não deixa pingar na boca. E agora?",
        answer: "Use a outra forma do rótulo: as gotas na água do bebedouro, em 300 ml, com a água trocada duas vezes por dia. Se outros animais dividem a vasilha, eles também vão beber essa água.",
      },
      {
        question: "Qual floral para o gato que vai viajar?",
        answer: "O Viagens é indicado no cadastro para cães e gatos em viagens e deslocamentos. Ele não substitui a caixa de transporte adequada nem a consulta, se o gato enjoar ou ficar muito assustado.",
      },
      {
        question: "Todos os florais da linha Pet citam gatos?",
        answer: "Não. Alguns cadastros falam só do cão ou do pet em geral. Aqui estão versões que citam gatos; para as outras, leia o rótulo de cada uma antes de escolher.",
      },
      {
        question: "O floral Fase do Cio evita a gravidez da gata?",
        answer: "Não. Pelo cadastro, ele não interrompe o cio, não é contraceptivo e não altera a função reprodutiva. Castração e reprodução são assuntos para conversar com o veterinário.",
      },
      {
        question: "Gato escondido ou sem comer: o floral resolve?",
        answer: "Não há essa promessa. Ficar sem comer ou escondido por dias pede consulta com o veterinário, porque pode haver causa física. O floral não é medicamento e só acompanha a rotina.",
      },
    ],
    related: [
      { label: "Linha Pet", path: "/linha/pet", about: "todos os florais em gotas para pets" },
      { label: "Floral Viagens Pet", path: "/produto/pet-floral-em-gotas-viagens", about: "para cães e gatos" },
      { label: "Floral Filhotes Pet", path: "/produto/pet-floral-em-gotas-filhotes", about: "para cães e gatos filhotes" },
      { label: "Floral Aversão a Banho Pet", path: "/produto/pet-floral-em-gotas-aversao-a-banho", about: "para cães e gatos" },
      { label: "Floral S.O.S. Pet", path: "/produto/pet-floral-em-gotas-s-o-s", about: "para cães e gatos" },
      { label: "Como dar floral ao pet", path: "/guia/como-dar-floral-ao-pet", about: "gotas por porte e no bebedouro" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-12-24",
  },
];

export const findTopicGuide = (slug: string) => TOPIC_GUIDES.find((guide) => guide.slug === slug) ?? null;
