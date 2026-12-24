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
  /** null = a página só manda ler a composição no rótulo (a grafia do cadastro diverge e precisa ser conferida). */
  ingredients: string | null;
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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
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
  {
    slug: "floral-stress",
    productSlug: "adulto-floral-em-gotas-stress",
    title: "Floral Stress: gotas, Flormed ou Dose Única?",
    description: "Compare o Floral Stress em gotas com o Flormed e a Dose Única: tamanho, álcool, composição e modo de uso. Não é medicamento.",
    answer: "O Floral Stress Bio Florais é um composto de essências florais em gotas, sem álcool, de uso adulto, em frasco de 31 ml, para acompanhar dias corridos. O Flormed Stress é outra opção, em bisnaga de 31 g. Não é medicamento nem calmante.",
    image: {
      src: "/products/floral-adulto/stress/01-stress.png",
      alt: "Floral Stress Bio Florais, linha Adulto, sobre a mesa",
      width: 1023,
      height: 1537
    },
    facts: [
      {
        label: "Produto",
        value: "Floral em gotas Stress, linha Adulto"
      },
      {
        label: "Apresentação",
        value: "Frasco de 31 ml com conta-gotas"
      },
      {
        label: "Álcool",
        value: "Sem álcool"
      },
      {
        label: "Uso",
        value: "Adulto"
      },
      {
        label: "Marca",
        value: "Bio Florais, desde 1997"
      }
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
    ingredients: "3 ppm de essências florais líquidas (Régia – Caesalpinia pulcherrima, Zanqui – Ruta graveolens, Lúmina – Nerium oleander, Alba – Catharanthus roseus), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      {
        question: "Stress em gotas ou Flormed Stress: o que muda?",
        answer: "A embalagem. As gotas vêm em frasco de 31 ml. O Flormed vem em bisnaga de 31 g e tem sabor suave de baunilha. Os dois são sem álcool. Siga o rótulo do produto que você escolher."
      },
      {
        question: "A Dose Única Stress também é sem álcool?",
        answer: "Não. Ela tem 7 ml e é conservada em brandy, uma bebida alcoólica. O modo de uso também é diferente. Se você não pode ou não quer consumir álcool, não escolha a Dose Única."
      },
      {
        question: "Quais essências do Stress também estão no Sono?",
        answer: "Só a Alba. O Stress leva também Régia, Zanqui e Lúmina. O Sono leva também Mimosa, Nivus e Cosmos. Esta comparação é só da composição, não de efeito."
      },
      {
        question: "O nome Stress indica uma doença?",
        answer: "Não. No produto, o nome se refere a momentos de tensão, não a uma doença. Se a tensão atrapalha o seu dia, procure um profissional de saúde."
      },
      {
        question: "Estou grávida, amamento ou uso remédio. O que faço?",
        answer: "Não use por conta própria. Mostre a composição completa ao seu médico antes de decidir e não interrompa nenhum tratamento."
      },
      {
        question: "Posso dar o Stress adulto ao meu pet?",
        answer: "Não. A linha Pet tem o seu próprio Floral Stress, com outro rótulo. Em caso de dúvida, fale com o médico-veterinário."
      }
    ],
    related: [
      {
        label: "Comprar o Floral Stress",
        path: "/produto/adulto-floral-em-gotas-stress",
        about: "preço e compra"
      },
      {
        label: "Flormed Stress",
        path: "/produto/adulto-flormed-stress",
        about: "bisnaga de 31 g, sem álcool"
      },
      {
        label: "Dose Única Stress",
        path: "/produto/dose-unica-floral-dose-unica-stress",
        about: "7 ml, conservada em brandy (contém álcool)"
      },
      {
        label: "Floral Stress Pet",
        path: "/produto/pet-floral-em-gotas-stress",
        about: "só para pets"
      },
      {
        label: "Guia do Floral Sono",
        path: "/guia/floral-sono",
        about: "a outra fórmula comparada aqui"
      }
    ],
    updatedAt: "2026-12-01"
  },
  {
    slug: "floral-medo",
    productSlug: "adulto-floral-em-gotas-medo",
    title: "Floral Medo: adulto, infantil ou pet?",
    description: "Veja qual Floral Medo é de uso adulto e quais produtos são para crianças e pets, com o modo de uso da versão adulta. Não é medicamento.",
    answer: "O Floral Medo Bio Florais da linha Adulto é um composto de essências florais em gotas, sem álcool, em frasco de 31 ml. Crianças e pets têm outros produtos, cada um com o seu rótulo. Não é medicamento nem substitui ajuda profissional.",
    image: {
      src: "/products/floral-adulto/medo/01-medo.png",
      alt: "Floral Medo Bio Florais, linha Adulto, sobre uma pedra clara",
      width: 1023,
      height: 1537
    },
    facts: [
      {
        label: "Produto",
        value: "Floral em gotas Medo, linha Adulto"
      },
      {
        label: "Apresentação",
        value: "Frasco de 31 ml com conta-gotas"
      },
      {
        label: "Álcool",
        value: "Sem álcool"
      },
      {
        label: "Uso",
        value: "Adulto"
      },
      {
        label: "Marca",
        value: "Bio Florais, desde 1997"
      }
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
    ingredients: null,
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      {
        question: "Qual é a versão para crianças?",
        answer: "Há duas opções: Medos Infantis, na linha Kids, e Medos Infantis e Pesadelos, na linha Infantil. Leia o rótulo e converse com o pediatra antes de escolher."
      },
      {
        question: "Quais são os produtos para pets?",
        answer: "Em gotas, há as versões Medo e Medo de Fogos. Há também o Snack Floral Medo, de 40 g. Não dê a versão adulta ao animal."
      },
      {
        question: "O floral faz o medo desaparecer?",
        answer: "Não há essa promessa. O nome ajuda a identificar a versão, mas não garante mudança no que você sente nem proteção em uma situação de risco."
      },
      {
        question: "Medo e Insegurança são o mesmo floral?",
        answer: "Não. Os dois são da linha Adulto, mas são produtos diferentes. Confira o nome no frasco e leia o rótulo antes de comprar."
      },
      {
        question: "Onde encontro a composição completa?",
        answer: "No rótulo do frasco. Leia a lista inteira antes de usar. Se você tem alergia a plantas, converse antes com o seu médico."
      },
      {
        question: "Quando devo procurar ajuda?",
        answer: "Quando o medo impede tarefas do dia a dia ou vem com mal-estar forte, procure um médico ou psicólogo. Se houver perigo imediato, busque um serviço de emergência."
      }
    ],
    related: [
      {
        label: "Comprar o Floral Medo",
        path: "/produto/adulto-floral-em-gotas-medo",
        about: "versão adulta"
      },
      {
        label: "Medos Infantis",
        path: "/produto/kids-floral-em-gotas-medos-infantis",
        about: "linha Kids"
      },
      {
        label: "Medos Infantis e Pesadelos",
        path: "/produto/infantil-floral-em-gotas-medos-infantis-e-pesadelos",
        about: "linha Infantil"
      },
      {
        label: "Floral Medo Pet",
        path: "/produto/pet-floral-em-gotas-medo",
        about: "gotas para pets"
      },
      {
        label: "Medo de Fogos Pet",
        path: "/produto/pet-floral-em-gotas-medo-de-fogos",
        about: "gotas para pets"
      },
      {
        label: "Snack Floral Medo",
        path: "/produto/pet-snack-floral-medo",
        about: "40 g, para pets"
      }
    ],
    updatedAt: "2026-12-01"
  },
  {
    slug: "floral-momento-do-estudante",
    productSlug: "adulto-floral-em-gotas-momento-do-estudante",
    title: "Momento do Estudante: para quem é este floral?",
    description: "Conheça o Floral Momento do Estudante: público, modo de uso e essências. Sem promessa de nota ou aprovação. Não é medicamento.",
    answer: "O Momento do Estudante é um floral em gotas da Bio Florais, sem álcool, de uso adulto e com 31 ml, para acompanhar a rotina de quem estuda. Ele não promete nota nem aprovação. Não é medicamento e não substitui aulas, descanso ou apoio profissional.",
    image: {
      src: "/products/floral-adulto/momento-do-estudante/momento do estudante.png",
      alt: "Floral Momento do Estudante Bio Florais, linha Adulto, entre livros e cadernos",
      width: 1023,
      height: 1537
    },
    facts: [
      {
        label: "Produto",
        value: "Floral em gotas Momento do Estudante, linha Adulto"
      },
      {
        label: "Apresentação",
        value: "Frasco de 31 ml com conta-gotas"
      },
      {
        label: "Álcool",
        value: "Sem álcool"
      },
      {
        label: "Uso",
        value: "Adulto"
      },
      {
        label: "Marca",
        value: "Bio Florais, desde 1997"
      }
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
    ingredients: "3 ppm de essências florais líquidas (Rosa Nina – Matricaria chamomilla, Solaris – Celosia spectabilis, Paltila – Tagetis pátula), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      {
        question: "Este floral garante resultado em prova ou concurso?",
        answer: "Não. Nenhuma nota ou aprovação é garantida. As palavras escritas nos livros e nos bilhetes da foto fazem parte da decoração e não descrevem efeitos do produto."
      },
      {
        question: "Um estudante adolescente pode usar?",
        answer: "O rótulo desta versão diz uso adulto. A linha Teen tem produtos próprios. Para menores de idade, o responsável deve ler o rótulo e conversar com o médico."
      },
      {
        question: "Devo tomar mais no dia da prova?",
        answer: "Não. O modo de uso não traz uma quantidade especial para esse dia. Siga o rótulo e não aumente o número de gotas."
      },
      {
        question: "Rosa Nina é camomila?",
        answer: "Na composição, a Rosa Nina aparece como Matricaria chamomilla, um nome botânico da camomila. Se você tem alergia a essa planta ou a outras da mesma família, fale com o seu médico antes de usar."
      },
      {
        question: "A lista de ingredientes inclui cafeína?",
        answer: "Não. A lista traz três essências florais, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água. O produto não é vendido como estimulante nem suplemento."
      },
      {
        question: "O que fazer se a rotina de aulas estiver pesada demais?",
        answer: "Converse com a instituição de ensino e, se precisar, com um profissional de saúde. O floral não substitui esse apoio."
      }
    ],
    related: [
      {
        label: "Comprar o Momento do Estudante",
        path: "/produto/adulto-floral-em-gotas-momento-do-estudante",
        about: "versão adulta"
      },
      {
        label: "Linha Teen",
        path: "/linha/teen",
        about: "produtos para adolescentes"
      },
      {
        label: "Linha Adulto",
        path: "/linha/adulto",
        about: "outras versões de uso adulto"
      },
      {
        label: "O que é terapia floral",
        path: "/terapia-floral",
        about: "o que é e o que não é"
      }
    ],
    updatedAt: "2026-12-01"
  },
  {
    slug: "floral-reequilibrio-dos-chakras",
    productSlug: "adulto-floral-em-gotas-reequilibrio-dos-chakras",
    title: "Reequilíbrio dos Chakras: floral, creme ou sabonete?",
    description: "Entenda a diferença entre o floral em gotas, o creme e o sabonete Reequilíbrio dos Chakras e como usar o floral. Não é medicamento.",
    answer: "Reequilíbrio dos Chakras é o nome de um floral em gotas, sem álcool, de uso adulto e com 31 ml. O creme e o sabonete de mesmo nome são só para a pele. “Chakras” é uma referência simbólica, sem promessa de efeito no corpo. Não é medicamento.",
    image: {
      src: "/products/floral-adulto/reequilibrio-dos-chakras/01-reequilibrio-chackras.png",
      alt: "Floral Reequilíbrio dos Chakras Bio Florais, linha Adulto, com pedras e vela na decoração",
      width: 1023,
      height: 1537
    },
    facts: [
      {
        label: "Produto",
        value: "Floral em gotas Reequilíbrio dos Chakras, linha Adulto"
      },
      {
        label: "Apresentação",
        value: "Frasco de 31 ml com conta-gotas"
      },
      {
        label: "Álcool",
        value: "Sem álcool"
      },
      {
        label: "Uso",
        value: "Adulto"
      },
      {
        label: "Marca",
        value: "Bio Florais, desde 1997"
      }
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
    ingredients: "3 ppm de essências florais líquidas (Luz Lilás – Thunbergia grandiflora, Felicitas – Cestrum nocturnum, Zanqui – Ruta graveolens), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      {
        question: "Qual desses produtos é para tomar?",
        answer: "Só o floral em gotas. O creme corporal de 140 g e o sabonete líquido de 315 ml são de uso externo e nunca devem ser ingeridos."
      },
      {
        question: "O que a palavra chakras quer dizer aqui?",
        answer: "A descrição do floral chama os chakras de centros de energia. É uma ideia de tradições espirituais, não um termo médico nem um resultado que possa ser medido."
      },
      {
        question: "As pedras, a vela e a tigela vêm com o frasco?",
        answer: "Não. Elas só decoram a foto. O modo de uso não pede cristais, meditação nem ritual, e as frases da cena não são promessas do produto."
      },
      {
        question: "A Zanqui vem da arruda?",
        answer: "Na composição, a Zanqui aparece como Ruta graveolens, um nome botânico da arruda. Se você está grávida, amamenta, tem alergia ou usa remédio, só use depois de falar com o seu médico."
      },
      {
        question: "Quais são as outras duas essências?",
        answer: "Luz Lilás, que aparece como Thunbergia grandiflora, e Felicitas, que aparece como Cestrum nocturnum."
      },
      {
        question: "Existe um combo com o sabonete?",
        answer: "Sim. Na página de combos, o Combo Sabonete Líquido + Floral Adulto tem a versão Reequilíbrio dos Chakras. Veja nessa página o preço e os produtos incluídos."
      }
    ],
    related: [
      {
        label: "Comprar o floral em gotas",
        path: "/produto/adulto-floral-em-gotas-reequilibrio-dos-chakras",
        about: "31 ml, para tomar"
      },
      {
        label: "Creme corporal",
        path: "/produto/cosmeticos-creme-corpo-reequilibrio-dos-chakras",
        about: "140 g, uso externo"
      },
      {
        label: "Sabonete líquido",
        path: "/produto/cosmeticos-sabonete-liquido-reequilibrio-dos-chakras",
        about: "315 ml, uso externo"
      },
      {
        label: "Combo com o sabonete",
        path: "/combos#bio-combo-d",
        about: "escolha a versão Reequilíbrio dos Chakras"
      }
    ],
    updatedAt: "2026-12-01"
  },
  {
    slug: "floral-autoestima",
    productSlug: "adulto-floral-em-gotas-autoestima",
    title: "Floral Autoestima: o que o nome quer dizer?",
    description: "Saiba o que é o Floral Autoestima, como usar e como ele difere da Autoconfiança, da linha Virtudes Divinas. Não é medicamento.",
    answer: "Autoestima é uma versão dos florais Bio Florais para adultos: um composto em gotas, sem álcool, em frasco de 31 ml. O nome identifica o produto e não garante mudança na aparência nem no que você sente. Não é medicamento.",
    image: {
      src: "/products/floral-adulto/autoestima/01- autoestima.png",
      alt: "Floral Autoestima Bio Florais, linha Adulto, entre flores roxas",
      width: 1023,
      height: 1537
    },
    facts: [
      {
        label: "Produto",
        value: "Floral em gotas Autoestima, linha Adulto"
      },
      {
        label: "Apresentação",
        value: "Frasco de 31 ml com conta-gotas"
      },
      {
        label: "Álcool",
        value: "Sem álcool"
      },
      {
        label: "Uso",
        value: "Adulto"
      },
      {
        label: "Marca",
        value: "Bio Florais, desde 1997"
      }
    ],
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",
    ingredients: null,
    labelNotice: "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
    faq: [
      {
        question: "O Autoestima é um cosmético?",
        answer: "Não. É um floral em gotas para tomar, e não um produto para pele ou cabelo. Também não promete emagrecimento nem mudança na aparência."
      },
      {
        question: "Autoestima e Autoconfiança são iguais?",
        answer: "Não. O Autoestima é da linha Adulto e tem 31 ml. O Autoconfiança é da linha Virtudes Divinas e tem 15 ml. Cada produto tem o seu rótulo."
      },
      {
        question: "Posso dar este floral de presente?",
        answer: "Sim, mas não como resposta a um problema de saúde. A versão é de uso adulto, e quem recebe deve ler o rótulo antes de decidir se vai usar."
      },
      {
        question: "E se eu não gostar do sabor?",
        answer: "O modo de uso permite diluir as gotas em água para atenuar o gosto. A quantidade continua a mesma."
      },
      {
        question: "Tenho alergia. O que devo conferir?",
        answer: "Leia a composição completa no rótulo do frasco e mostre ao seu médico. Se não conseguir confirmar algum ingrediente, não use."
      },
      {
        question: "O floral substitui a conversa com um psicólogo?",
        answer: "Não. Se a forma como você se vê causa sofrimento ou atrapalha a sua vida, procure apoio profissional."
      }
    ],
    related: [
      {
        label: "Comprar o Floral Autoestima",
        path: "/produto/adulto-floral-em-gotas-autoestima",
        about: "31 ml, linha Adulto"
      },
      {
        label: "Virtudes Divinas Autoconfiança",
        path: "/produto/virtudes-divinas-virtudes-divinas-autoconfianca",
        about: "15 ml, outra linha"
      },
      {
        label: "Linha Virtudes Divinas",
        path: "/linha/virtudes-divinas",
        about: "todas as versões de 15 ml"
      },
      {
        label: "Quiz Descubra seu Bio",
        path: "/quiz",
        about: "conheça outras opções"
      }
    ],
    updatedAt: "2026-12-01"
  },
  {
    slug: "floral-carencia-pet",
    productSlug: "pet-floral-em-gotas-carencia-e-sindrome-do-abandono",
    title: "Carência e Abandono Pet: o pet que fica sozinho",
    description: "Floral Carência e Síndrome do Abandono para cães e gatos que ficam sós em casa: para que rotina é, gotas por porte e quando ir ao veterinário.",
    answer:
      "O Carência e Síndrome do Abandono é um floral em gotas da linha Pet da Bio Florais, sem álcool, em frasco de 31 ml, pensado para cães e gatos carentes, que sentem a falta do tutor quando ficam sós. Não é medicamento e não substitui o veterinário.",
    image: {
      src: "/products/floral-pet/carencia-e-sindrome-do-abandono/01-carencia-e-sindrome-do-abandono.jpg",
      alt: "Frasco do floral Carência e Síndrome do Abandono Bio Florais, linha Pet, 31 ml, com desenho de cachorro no rótulo",
      width: 900,
      height: 900,
    },
    facts: [
      { label: "Produto", value: "Floral em gotas Carência e Síndrome do Abandono, linha Pet" },
      { label: "Apresentação", value: "Frasco de 31 ml com conta-gotas" },
      { label: "Álcool", value: "Sem álcool" },
      { label: "Uso", value: "Veterinário: cães e gatos, com gotas conforme o porte" },
      { label: "Marca", value: "Bio Florais, desde 1997" },
    ],
    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte : 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",
    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Buquê : Acalento, Tilândia, Lítzia, Sunaia, Coração Róseo, Sutani, Amel.",
    labelNotice: "Uso veterinário.",
    faq: [
      {
        question: "O que quer dizer Síndrome do Abandono no nome?",
        answer: "É o nome dado à euforia de alguns animais quando o tutor chega em casa, depois de horas sozinhos. O floral foi pensado para esses pets que pedem atenção o tempo todo e sentem muito a falta da família.",
      },
      {
        question: "Em que situações do dia a dia ele é usado?",
        answer: "Pelo cadastro da Bio Florais, para o pet que fica só durante o trabalho do tutor, faz xixi fora do lugar ou estraga objetos do dono quando está sozinho. Escolha pela situação mais comum na sua casa.",
      },
      {
        question: "Como dar as gotas ao meu cão ou gato?",
        answer: "Siga o porte indicado no rótulo: 2, 4 ou 6 gotas, três vezes ao dia, direto na boca. Outra forma é pingar no bebedouro com 300 ml de água, que deve ser trocada duas vezes por dia, de manhã e à noite.",
      },
      {
        question: "O que ajuda na rotina de quem fica sozinho em casa?",
        answer: "Passeio ou brincadeira antes de sair, água fresca, um brinquedo seguro e saídas e chegadas sem festa exagerada. Aumentar o tempo longe aos poucos também costuma facilitar a adaptação do animal.",
      },
      {
        question: "Posso usar o floral adulto no meu pet?",
        answer: "Não. A linha Pet tem rótulo, uso e gotas próprios para cães e gatos. Use sempre o produto da linha Pet e guarde os frascos de casa longe do alcance dos animais.",
      },
      {
        question: "Quando é melhor procurar o veterinário?",
        answer: "Se o pet tremer, desmaiar, perder o controle, se machucar ou parar de comer quando fica sozinho, leve ao veterinário. Xixi fora do lugar também pode ter causa clínica, e o floral não substitui essa consulta.",
      },
    ],
    related: [
      { label: "Comprar o Carência e Síndrome do Abandono", path: "/produto/pet-floral-em-gotas-carencia-e-sindrome-do-abandono", about: "gotas para cães e gatos" },
      { label: "Adaptação a um Novo Lar", path: "/produto/pet-floral-em-gotas-adaptacao-a-um-novo-lar", about: "linha Pet, 31 ml" },
      { label: "Floral Stress Pet", path: "/produto/pet-floral-em-gotas-stress", about: "linha Pet, 31 ml" },
      { label: "Guia do Latido Excessivo", path: "/guia/floral-latido-excessivo-pet", about: "para o cão que late muito" },
      { label: "Linha Pet", path: "/linha/pet", about: "todos os florais para pets" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-12-24",
  },
  {
    slug: "floral-latido-excessivo-pet",
    productSlug: "pet-floral-em-gotas-latido-excessivo",
    title: "Latido Excessivo Pet: o que observar no seu cão",
    description: "Floral Latido Excessivo para cães que latem muito: para que é, como dar as gotas por porte, o que observar em casa e quando ir ao veterinário.",
    answer:
      "O Latido Excessivo é um floral em gotas da linha Pet da Bio Florais, sem álcool, em frasco de 31 ml, pensado para cães que latem muito para chamar atenção ou diante do que estranham. Não é medicamento e não substitui o veterinário nem o adestrador.",
    image: {
      src: "/products/floral-pet/latido-excessivo/01-latido-excessivo.jpg",
      alt: "Frasco do floral Latido Excessivo Bio Florais, linha Pet, 31 ml, com desenho de cachorro latindo no rótulo",
      width: 900,
      height: 900,
    },
    facts: [
      { label: "Produto", value: "Floral em gotas Latido Excessivo, linha Pet" },
      { label: "Apresentação", value: "Frasco de 31 ml com conta-gotas" },
      { label: "Álcool", value: "Sem álcool" },
      { label: "Uso", value: "Veterinário: gotas conforme o porte do animal" },
      { label: "Marca", value: "Bio Florais, desde 1997" },
    ],
    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",
    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Lenae, Granatta, Mabella, Pérola Azul,Pétala Igran, Giaguanto, Amel.",
    labelNotice: "Uso veterinário.",
    faq: [
      {
        question: "Para que tipo de latido o floral foi pensado?",
        answer: "Pelo cadastro da Bio Florais, para o cão que late para chamar a atenção da família ou por receio de coisas que não oferecem perigo, como barulhos comuns da rua ou visitas. Latir faz parte da comunicação do cão.",
      },
      {
        question: "O que vale observar antes de escolher?",
        answer: "Anote quando o latido acontece: sozinho em casa, na campainha, à noite ou para pedir comida. Se ele late mais quando fica só, veja também o guia de Carência e Abandono. Isso ajuda a escolher e a conversar com o veterinário.",
      },
      {
        question: "Quantas gotas para um cão pequeno, médio ou grande?",
        answer: "Pelo rótulo: pequeno porte, 2 gotas; médio, 4; grande, 6, três vezes ao dia, direto na boca. No bebedouro, são 10, 20 ou 30 gotas em 300 ml de água, trocada duas vezes por dia.",
      },
      {
        question: "O floral faz o cachorro parar de latir?",
        answer: "Não há essa promessa. O floral é um composto de essências em gotas para acompanhar a rotina. Passeios, brincadeiras e treino com reforço positivo, com um adestrador se preciso, continuam sendo parte do caminho.",
      },
      {
        question: "Serve também para gatos?",
        answer: "O rótulo traz a orientação por porte do animal, sem separar espécies, mas o nome fala do latido, que é do cão. Para o gato que mia muito ou pede atenção, veja os outros florais da linha Pet e leia cada rótulo.",
      },
      {
        question: "Quando o latido pede uma consulta?",
        answer: "Se o latido mudou de repente, vem com uivo de dor, falta de apetite, coceira ou desorientação, ou se o cão é idoso, procure o veterinário. Pode haver uma causa física por trás do comportamento.",
      },
    ],
    related: [
      { label: "Comprar o Latido Excessivo", path: "/produto/pet-floral-em-gotas-latido-excessivo", about: "gotas para cães" },
      { label: "Hiperatividade Pet", path: "/produto/pet-floral-em-gotas-hiperatividade", about: "linha Pet, 31 ml" },
      { label: "Indisciplina Pet", path: "/produto/pet-floral-em-gotas-indisciplina", about: "linha Pet, 31 ml" },
      { label: "Guia da Carência e Abandono", path: "/guia/floral-carencia-pet", about: "para o pet que fica sozinho" },
      { label: "Linha Pet", path: "/linha/pet", about: "todos os florais para pets" },
      { label: "O que é terapia floral", path: "/terapia-floral", about: "o que é e o que não é" },
    ],
    updatedAt: "2026-12-24",
  },
];

export const findGuide = (slug: string) => GUIDES.find((guide) => guide.slug === slug) ?? null;
export const guideForProduct = (productSlug: string) => GUIDES.find((guide) => guide.productSlug === productSlug) ?? null;
