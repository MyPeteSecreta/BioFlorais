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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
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
    howToUse: "Tomar 4 gotas três vezes ao dia. O uso pode ser sub-lingual ou pode ser diluído em água se desejar atenuar o gosto. Uso Adulto.",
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
];

export const findGuide = (slug: string) => GUIDES.find((guide) => guide.slug === slug) ?? null;
export const guideForProduct = (productSlug: string) => GUIDES.find((guide) => guide.productSlug === productSlug) ?? null;
