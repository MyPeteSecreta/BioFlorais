export interface ProductEditorialContent {
  about: string;
  indication?: string;
  howToUse?: string;
  ingredients?: string;
  importantNote?: string;
}

export const productEditorialContent:
  Record<
    string,
    ProductEditorialContent
  > = {

  /*
   * FLORMED Bio Florais (Luis, 15/11): textos das embalagens, sem promessa de saúde.
   */
  "adulto-flormed-ansiedade": {
    about:
      "Flormed Bio Florais Adulto Ansiedade: as essências florais Bio Florais Ansiedade em bisnaga de 31 g, com sabor suave de baunilha e sem álcool. Um cuidado floral para o dia a dia, suave e natural. São os seus florais de Bach em gotas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de baunilha e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Ansiedade). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },
  "adulto-flormed-sono": {
    about:
      "Flormed Bio Florais Adulto Sono: as essências florais Bio Florais Sono em bisnaga de 31 g, com sabor suave de baunilha e sem álcool. Um cuidado floral para a rotina da noite, suave e natural. São os seus florais de Bach em gotas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de baunilha e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Sono). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },
  "adulto-flormed-stress": {
    about:
      "Flormed Bio Florais Adulto Stress: as essências florais Bio Florais Stress em bisnaga de 31 g, com sabor suave de baunilha e sem álcool. Um cuidado floral para os dias corridos, suave e natural. São os seus florais de Bach em gotas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de baunilha e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Stress). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },
  "baby-flormed-ninar": {
    about:
      "Flormed Bio Florais Baby Ninar, da linha Primeiros Sentires: essência floral infantil desenvolvida para apoiar o relaxamento e a transição para o sono, com suavidade e acolhimento. Bisnaga de 31 g, sabor morango, sem álcool. São os seus florais de Bach em gotas.",

    indication:
      "Agitação antes de dormir, dificuldade de desacelerar e mudanças na rotina do sono.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de morango e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Ninar). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },
  "baby-flormed-ninni-chorim": {
    about:
      "Flormed Bio Florais Baby Ninnì Chorim, da linha Primeiros Sentires: essência floral infantil desenvolvida para acolher o choro e trazer a emoção de volta ao colo. Bisnaga de 31 g, sabor morango, sem álcool. São os seus florais de Bach em gotas.",

    indication:
      "Choros frequentes, irritabilidade e sensibilidade aumentada.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de morango e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Ninnì Chorim). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },
  /*
   * FLORMED PET (Luis, 24/12): situação do dia a dia, sem promessa de saúde.
   */
  "pet-flormed-agressividade": {
    about:
      "Flormed Pet Agressividade Bio Florais: as essências florais Bio Florais Agressividade em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets que rosnam, reagem com intensidade a pessoas, outros animais ou mudanças no ambiente, ou ficam impacientes e tensos.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Agressividade) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-ansiedade": {
    about:
      "Flormed Pet Ansiedade Bio Florais: as essências florais Bio Florais Ansiedade em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets inquietos, agitados, muito apegados ao tutor ou que estranham ficar sozinhos, barulhos, viagens e mudanças.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Ansiedade) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-carencia-e-sindrome-do-abandono": {
    about:
      "Flormed Pet Carência e Síndrome do Abandono Bio Florais: as essências florais Bio Florais Carência e Síndrome do Abandono em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets que choram ou chamam quando ficam sozinhos, seguem o tutor pela casa ou estranham a ausência dele.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Carência e Síndrome do Abandono) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-coprofagia": {
    about:
      "Flormed Pet Coprofagia Bio Florais: as essências florais Bio Florais Coprofagia em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para cães que têm o hábito da coprofagia, principalmente em fases de tédio, insegurança ou mudança na rotina.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Coprofagia) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-filhotes": {
    about:
      "Flormed Pet Filhotes Bio Florais: as essências florais Bio Florais Filhotes em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para filhotes na chegada ao novo lar, no desmame, na separação da mãe e dos irmãos, nos primeiros passeios e nas novidades da rotina.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Filhotes) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-hiperatividade": {
    about:
      "Flormed Pet Hiperatividade Bio Florais: as essências florais Bio Florais Hiperatividade em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets com energia que não acaba, que custam a se acalmar ou a manter a atenção nos treinos e comandos.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Hiperatividade) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-lambedura": {
    about:
      "Flormed Pet Lambedura Bio Florais: as essências florais Bio Florais Lambedura em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets que lambem as patas ou outras partes do corpo com frequência, em fases de tédio, insegurança ou mudança na rotina.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Lambedura) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-latido-excessivo": {
    about:
      "Flormed Pet Latido Excessivo Bio Florais: as essências florais Bio Florais Latido Excessivo em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para cães que latem sem parar para pessoas, outros animais, barulhos ou quando o tutor sai.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Latido Excessivo) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-medo": {
    about:
      "Flormed Pet Medo Bio Florais: as essências florais Bio Florais Medo em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets que se escondem ou tremem com fogos, trovões, visitas, outros animais, viagens ou idas ao veterinário.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Medo) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-rescue": {
    about:
      "Flormed Pet Rescue Bio Florais: as essências florais Bio Florais Rescue em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para momentos pontuais e inesperados: viagens, tempestades, fogos de artifício, visitas ao veterinário e mudanças repentinas.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Rescue) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "pet-flormed-stress": {
    about:
      "Flormed Pet Stress Bio Florais: as essências florais Bio Florais Stress em bisnaga de 31 g, sem álcool, feitas com flores frescas brasileiras. Uso veterinário, para cães, gatos e outros animais. Um cuidado floral suave e natural para a rotina do seu pet. São os seus florais de Bach em gotas.",

    indication:
      "Para pets que ficam tensos ou agitados com visitas, viagens, idas ao veterinário, casa nova ou a chegada de outro animal.",

    howToUse:
      "Pelo porte, 3 vezes ao dia: gatos e cães pequenos, 2 gotas; cães médios, 4 gotas; cães grandes, 6 gotas. Dar direto na boca ou pingar onde o pet possa lamber: na parte de cima da pata do gato ou nas costas da sua mão. Se preferir o pote de água limpa e fresca: 4 gotas para gatos e cães pequenos, 8 para médios e 12 para grandes, trocando a água 2 vezes ao dia.",

    ingredients:
      "Essências florais Bio Florais (nesta versão, Stress) em base sem álcool. Composição completa no rótulo da embalagem.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os medicamentos alopáticos nem o acompanhamento veterinário; consulte sempre seu médico veterinário.",
  },
  "baby-flormed-kolin-k": {
    about:
      "Flormed Bio Florais Baby Kolin K, da linha Primeiros Sentires: essência floral infantil desenvolvida para harmonizar a energia nos momentos de desconforto, quando o corpinho pede colo e acalento. Bisnaga de 31 g, sabor morango, sem álcool. São os seus florais de Bach em gotas.",

    indication:
      "Momentos de maior desconforto e necessidade extra de colo e acalento.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "Água purificada, vitamina C (ácido ascórbico), sorbitol (adoçante de baixa caloria), benzoato de sódio (antimicrobiano e antifúngico), flavorizante de morango e essências florais Bio Florais (nesta versão, Essência Floral Bio Florais Kolin K). Não contém álcool.",

    importantNote:
      "Florais são terapias integrativas e complementares. Este produto não é um medicamento e não substitui os cuidados médicos ou psicológicos; consulte sempre seu médico.",
  },

  /*
   * ========================================================
   * FLORAL ADULTO
   * ========================================================
   */

  "adulto-floral-em-gotas-sensacao-de-ansiedade": {
    about:
      "Descrição Composto Floral pensado para os momentos de sensação de ansiedade no dia a dia. Para aqueles que se sentem tensos, que não se permitem os prazeres da vida, que não conseguem se desvincular dos afazeres, que se sentem ansiosos, aflitos, temerosos sem saber o porquê. As flores deste buquê buscam fortalecer na alma as energias de tolerância, serenidade, paciência e tranquilidade, em busca do bem-estar. Quando falamos em “Sensação de Ansiedade”, estamos falando de um estado de espírito, de um sentimento e não da doença ansiedade; o buquê “Sensação de Ansiedade” não é um ansiolítico. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Genái – Ixora coccínea, Nivus – Rhododendron x simsii, Alba – Catharanthus roseus), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-rescue": {
    about:
      "Descrição Composto floral para ter por perto em momentos difíceis ou marcantes, quando se está diante de uma situação de forte impacto emocional. Também lembrado em situações do dia a dia, como uma ida ao dentista, antes de uma prova qualificatória ou de uma entrevista de emprego, e em fases como a perda de um ente querido, o fim de um relacionamento ou a perda do emprego. A proposta do composto é acompanhar esses momentos, buscando as energias de harmonia e tranquilidade interior. Floral não é medicamento, não é socorro de emergência e não substitui atendimento médico ou psicológico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas(Pérola Azul – Cinnamomun comphora, Luz Lilás -Thunbergia gradiflora, Zanqui – Ruta graveolens,Tilândia – Coreopsis lanceolata, Violeta Saintpauliaionantha, Coração Róseo – Lagestroemia, Helicônia -Pachystachys Lútea), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sórbito, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-tristeza-estado-depressivo": {
    about:
      "Descrição Este composto floral é pensado para aqueles que se sentem tristes ou melancólicos e que desejam cultivar a alegria interior. Convida a olhar para dentro em um momento delicado, buscando as energias de interesse pela vida, iniciativa, coragem, ânimo, motivação, fé e alegria. Quando falamos em momentos de “tristeza e sensação de depressão”, estamos falando de um estado de espírito, de um sentimento e não da doença depressão; o buquê “Momento de Tristeza e Estado Depressivo” não é um antidepressivo. Floral não é medicamento. Se a tristeza persistir, procure um médico ou psicólogo.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Violeta – Santpaulia ionantha, Gatheia – Antigonon leptopus, Tilândia – Coreopsis lanceolata, Luz Lilás – Thunbergia grandiflora), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-reducao-de-peso": {
    about:
      "Descrição Indicada para a fase em que buscamos o equilíbrio do descontrole alimentar. Este composto favorece o equilíbrio em seu nível mais profundo, catalisando as energias sutis da alma, conferindo autocontrole e autodeterminação em relação ao consumo de alimentos. Auxiliando o indivíduo a passar por esse momento por vezes tão difícil.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (BelladonaPlumbago capensis, AlbaCatharanthus roseus, AlegriaRusselia equisetiformis), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água,",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-stress": {
    about:
      "Descrição Este composto busca revitalizar as energias emocionais e espirituais, com a proposta de leveza e coragem, e a conexão com os sentimentos de segurança e proteção natural de cada ser. Quando falamos em momentos de “Tensão e Sensação de Stress”, estamos falando de um estado de espírito, de um sentimento e não da doença stress; o buquê “Momento de Tensão e Sensação de Stress” não é um ansiolítico. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Régia – Caesalpinia pulcherrima, Zanqui – Ruta graveolens, Lúmina – Nerium oleander, Alba – Catharanthus roseus), ÁcidoAscórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-sono": {
    about:
      "Descrição Este composto foi cuidadosamente elaborado pensando nas noites em que preocupação, medo e insegurança dificultam o descanso, buscando dinamizar no mais íntimo do ser as energias de paz e serenidade emocional. Este composto não é um calmante e nem possui composição que atue diretamente na bioquímica do usuário. Floral não é medicamento. Se o sono mudar de forma persistente, procure um médico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Mimosa – Fuchsia x hybida, Alba – Catharanthus roseus, Nivus – Rhododen dron x simsii, Cosmos – Bidens sulphurea), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-fase-da-menopausa": {
    about:
      "Descrição Visando o autoconhecimento para uma melhor postura perante uma fase especial da vida, a fase da Menopausa. Esta fórmula acompanha as fases de transições biológicas da mulher, buscando a integração e a aceitação dos aspectos femininos. O buquê “Fase da Menopausa” foi desenvolvido para que a mulher cultive o autoconhecimento e viva esta fase especial com mais consciência. O floral não tem o intuito de “curar a menopausa” e sim estimular a integração e a aceitação dos aspectos femininos na mulher. Floral não é medicamento e não substitui o acompanhamento do seu médico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Púrpura – Grevillea banksii , Acalento – Acalypha reptans, Alamanda – Allamanda catártica), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-vicios-e-dependencias": {
    about:
      "Descrição Pensado para quem está revendo atitudes de busca contínua por estímulos novos e por subterfúgios para obter bem-estar, ou formas de fuga da realidade. Busca as energias de autodomínio, tranquilidade e ponderação, o reequilíbrio das energias da verdadeira alegria e a coragem para viver. Floral não é medicamento e não interrompe o consumo de nenhuma substância. Se há uso de álcool ou outras drogas, procure ajuda profissional.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Pétala igran – Spathiphyllum wallisi, Sunaia – Pyracantha coccínea, Túnia – Salvia Leucantha, Mabela – Cassia Spectabilis), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-medo": {
    about:
      "Descrição Este composto floral é cuidadosamente desenvolvido para o autoconhecimento em seu nível mais profundo, buscando no EU interior as energias de confiança, de coragem, de fé e de equilíbrio. É pensado para os momentos em que o indivíduo se vê tomado por medo e insegurança. Essências: Amarila, Pérola Azul e Granatta. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Amarila – Lantana camara, Pérola Azul – Cinnamomun comphora, Grannata – Punica granatrun), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-momento-do-estudante": {
    about:
      "Descrição Todos sabemos que tudo que um estudante precisa para obter um bom desempenho é de clareza mental, concentração, facilidade de memorização e de assimilação de conceitos, que aliada a tranqüilidade e ao autocontrole levam ao sucesso. Este buquê foi cuidadosamente elaborado visando as energias de nutrição interna. Este buquê facilita a abertura mental, auxiliando o estudante na busca de seu equilíbrio interior.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Rosa Nina – Matricaria chamomilla, Solaris – Celosia spectabilis, Paltila – Tagetis pátula), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-parar-de-fumar": {
    about:
      "Descrição Este composto é elaborado com buquê floral cuidadosamente selecionado para auxílio da alma, e busca interior das energias relacionadas à autoconfiança e da determinação; energias estas, necessárias para obtenção do equilíbrio interno que visa facilitar a passagem por essa fase em que tentamos parar de fumar. Induz a aceitação de uma nova situação e favorece o abandono do velho hábito, fortalece o autodomínio e a sensação de capacidade.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Belladona – P lumbago capensis, Alamanda – Allamanda cathartica, Alba – Catharanthus roseus, Melmalva – Malvaviscus arboreus, Calindra – Callindra brevipes, Mabella – Cassia spectabilis), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água,",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-reequilibrio-dos-chakras": {
    about:
      "Descrição Essência composta por buquê floral cuidadosamente selecionado para acompanhar a alma na busca interior do equilíbrio dos centros de energia existentes em nosso corpo, “os chakras”. Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Luz Lilás – Thunbergia grandiflora, Felicitas – Cestrum nocturnum, Zanqui – Ruta graveolens), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-autoestima": {
    about:
      "Descrição Visando o estímulo ao desenvolvimento da Autoestima este composto floral auxilia na recuperação da autoconfiança, autoestima, amor próprio, e induz coragem e sensação de capacidade, trazendo leveza, e coragem. Dinamiza a conexão com os sentimentos de segurança e proteção natural de cada ser.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Púrpura – Grevillea banksii, Melmava – Malvaviscus arboreus, Gatheia – Antigonon leptopus, Calindra – Callindra brevipes), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água,",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-falta-de-memoria": {
    about:
      "Descrição Composto floral desenvolvida para dinamizar as energias sensoriais e intelectuais.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Felicitas-Cestrum nocturnum, Lúmina- Nerium oleander, Rosa Nina- Matricaria chamomilla, Solaris – Celosia spectabilis), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-inseguranca": {
    about:
      "Descrição Este composto floral atua fortalecendo e amadurecendo o emocional do indivíduo, atua nas sensações de insegurança. Utilizado por adultos. No mundo em que vivemos é muito difícil não ser abatido por uma grande sensação de insegurança, pesquisas mostram que 70% dos brasileiros sofrem deste mal.Este composto atua trazendo gradativamente uma sensação de segurança e bem estar, é muito útil para indivíduos extremamente ciumentos.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Gatheia – Antigonon leptopus, Virtus – Hydrangea macrophylla, Lítzia – Strelitzia reginae, Venus – Portulaca grandiflora, Tigrídia – Hemerocallis flava, Alemanha – Allamanda cathartica, Melmava – Malviscus arboreus), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-momento-tpm": {
    about:
      "Descrição Visando os mecanismos vibracionais, emocionais e energéticos tipicamente femininos, pensado para as necessidades das mulheres nessa fase, quando podem aparecer oscilação de humor, choro fácil, sensação de ser incompreendida, irritabilidade e impaciência. Este composto floral busca no mais íntimo do ser feminino as energias vibracionais de harmonização, para que a mulher viva com mais suavidade essa fase tão peculiar da alma feminina. Floral não é medicamento e não age sobre cólicas ou dores; em caso de desconforto, procure o seu médico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Acalento – Acalypha reptans, Alegria – Russelia equisetiformis, Cosmos – Bidens sulphurea, Poemi – Serissa foetida, Púrpura – Grevillea banksii), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-panico": {
    about:
      "Descrição Este composto floral busca fortalecer na alma as energias de fé e de esperança, estimulando a coragem, o ânimo e a motivação, em sintonia com vibrações de bem-estar, clareza, coragem e fé. Floral não é medicamento e não age sobre crises. Se as crises se repetirem, procure um médico ou psicólogo.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Tailândia – Coreopsis lanceolata, Pérola Azul – Cinnamomun comphora, Granatta -Punica granatrun), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-sucesso-financeiro": {
    about:
      "Descrição Todos sabem que para a obtenção de êxitos na vida; além da anuência de Deus, a pessoa precisa estar bem, não só consigo, mas com o mundo. Precisa estar disposta, precisa estar com o chamado “6° Sentido” apurado, para saber o que fazer, para onde ir e quando ir. O composto atua como catalisador da paz e da harmonia, afia a intuição, trás das profundezas do ser as energias de motivação interna, estimula a clareza interna, trás sabedoria aos momentos de decisão, induz coragem, autoconfiança e sensação de capacidade.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Pérola Azul – Cinnamomun comphora, Luz Lilás – Thunbergia grandiflora, Zanqui – Ruta graveolens, Tilândia – Coreopsis lanceolata, Violeta Saintpaulia ionantha, Coração Róseo – Lagestroemia, Helicônia – Pachystachys Lútea), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-desanimo": {
    about:
      "Descrição Este composto floral age como catalisador em seres que manifestam uma certa sonolência interna, tendendo a letargia e ao desânimo.A fórmula busca a sublimação das energias positivas, despertando no indivíduo a sensação de bem estar e dando novo estímulo para encarar as tarefas cotidianas e as desventuras da vida, traz vitalidade para que se possa cumprir a vontade mais profunda da alma.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Buganville – Bougoinvillea glabra, Calindra – Callindra brevipes, Gatheia – Antigonon leptopus, Lúmina – Nerium oleander, Poemi – Serissa foetida), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-magoa": {
    about:
      "Floral desenvolvido para acompanhar momentos em que mágoas, ressentimentos e experiências emocionais do passado permanecem difíceis de elaborar. Sua proposta busca favorecer compreensão, leveza, serenidade e uma relação emocional mais harmoniosa com acontecimentos e sentimentos vivenciados.",

    indication:
      "Indicado para adultos que percebem dificuldade em lidar com mágoas e ressentimentos e desejam trabalhar emocionalmente maior compreensão, serenidade e capacidade de seguir adiante.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas (Giaguanto – Turnera ulmifolia, Túnia – Salvia leucantha, Violeta – Saintpaulia ionantha, Vidiana – Gomphrena globosa), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água.",
importantNote:
      "Este produto não é medicamento e não substitui acompanhamento psicológico, médico ou outro cuidado profissional quando necessário.",
  },

  "adulto-floral-em-gotas-falta-de-tolerancia": {
    about:
      "Descrição Fórmula desenvolvida visando o estímulo da capacidade de integração e harmonização da pessoa nas relações sociais, visando autodomínio e a inteligência emocional. Para aqueles que manifestam reações explosivas, irritabilidade e preocupações excessivas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Nigrum – Gladiolus dalenii, Antária – Kalanchoe blossfeldiana, Tígridia – Hemerocallis flava, Giaguanto – Turnera ulmifiloia.), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-fase-da-adolescencia": {
    about:
      "Descrição Visando o autoconhecimento para uma melhor postura perante a vida na adolescência, com foco em autoestima, descobertas vividas de forma suave e harmonia na convivência em grupo. Composto floral que acompanha desafios dessa fase, como desobediência, falsa autoimagem, egocentrismo, desleixo e resistência às regras. Floral não é medicamento e não substitui acompanhamento profissional.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Pétala Igran – Spathiphyllum wallisii, Sunaia –Pyracantha coccínea, Tigrída – Hemerocallis flava, Sutani – Spathodea campanulata, Mabella – Cassia spectabilis), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-parceiro-sexual": {
    about:
      "Floral desenvolvido para trabalhar aspectos emocionais relacionados à intimidade, à confiança e à interação com o parceiro sexual. Sua proposta busca favorecer maior segurança, naturalidade, abertura emocional e harmonia na vivência da intimidade.",

    indication:
      "Indicado para adultos que desejam trabalhar emocionalmente questões de confiança, segurança e abertura relacionadas à intimidade e à convivência com o parceiro sexual.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento, afrodisíaco ou tratamento para disfunções sexuais e não substitui acompanhamento médico, psicológico ou terapêutico quando necessário.",
  },

  "adulto-floral-em-gotas-carencia-de-alegria": {
    about:
      "Descrição Considerado o mais sutil dos compostos florais, este composto visa à busca interior das mais puras manifestações de energia de motivação interna e propósito de vida. Este buquê facilita a abertura mental, auxiliando o indivíduo a enxergar a beleza de viver, a maravilha da criação divina, o prazer do relacionar-se com o semelhante, facilita a ver o lado bom da vida.Indicado para seres negativistas, pessimistas, tristes, apáticos, entediados, infelizes, que precisam despertar a alegria interior.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Áurio – Macfadyena unguis-cati, Acalento – Acalypha reptans, Genái – Ixora coccínea, Litzía – Strelitzia reginae, Pétala Igran – Spathiphyllum wollisii), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-pride": {
    about:
      "Floral desenvolvido para acompanhar o processo de reconhecimento, aceitação e expressão da própria identidade. Sua proposta busca favorecer autoestima, segurança interior, autenticidade e liberdade emocional para viver quem se é com maior confiança e equilíbrio.",

    indication:
      "Indicado para adultos que desejam trabalhar emocionalmente autoaceitação, autoestima, segurança e liberdade para reconhecer e expressar a própria identidade.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta é de apoio ao equilíbrio emocional e não pressupõe que identidade, orientação ou expressão pessoal constituam doença ou condição que necessite de tratamento.",
  },

  "adulto-floral-em-gotas-panico-social": {
    about:
      "Floral desenvolvido para acompanhar momentos em que o contato com outras pessoas, a exposição social ou determinadas situações de convivência despertam forte insegurança, medo ou desconforto emocional. Sua proposta busca favorecer coragem, confiança, serenidade e maior segurança interior nas relações sociais.",

    indication:
      "Indicado para adultos que percebem medo, insegurança ou desconforto intenso diante de situações sociais e desejam trabalhar emocionalmente maior confiança, coragem e tranquilidade no convívio com outras pessoas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "“Pânico Social” refere-se aqui a sensações e estados emocionais. Este produto não é medicamento e não se destina ao tratamento de transtorno de ansiedade social, síndrome do pânico ou outras condições clínicas. Não substitui acompanhamento médico ou psicológico.",
  },

  "adulto-floral-em-gotas-fase-da-infancia": {
    about:
      "Descrição Visando o autoconhecimento e harmonização da Infância, este delicado e sutil buquê é cuidadosamente elaborado visando a motivação interior e o aprimoramento vibracional de amor, coragem, alegria, e serenidade. É útil nas carências, que se refletem no apego exagerado (chupeta, paninho, etc.). Nos desequilíbrios emocionais que geram indisciplina, falta de limites, manipulações, e agressividades, também nos medos, tais como medo de escuro, medo de dormir sozinho, medo de se separar dos pais, entre outros.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Mimosa – Fuchsi x hybida, Sunaia – Pyracantha coccíne, Acalento – Acalphylla, Lítzia – Strelitzia reginae, Rosa Nina – Matricaria chamomilla), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água,",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-lideranca": {
    about:
      "Floral desenvolvido para trabalhar aspectos emocionais relacionados à liderança, iniciativa, autoconfiança e capacidade de conduzir situações e responsabilidades com equilíbrio. Sua proposta busca favorecer firmeza, segurança interior, clareza e uma postura mais harmoniosa diante dos desafios de liderar.",

    indication:
      "Indicado para adultos que desejam trabalhar emocionalmente características relacionadas à liderança, como confiança, iniciativa, firmeza, equilíbrio e capacidade de assumir responsabilidades.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao desenvolvimento pessoal, sem promessa de desempenho profissional ou resultado específico.",
  },

  "adulto-floral-em-gotas-fase-da-melhor-idade": {
    about:
      "Descrição O buquê do amor. Afinal ninguém na vida sabe mais de amor do que aqueles que estão na melhor idade. Amor a vida, amor ao próximo, amor incondicional. Esse composto resgata no mais intimo do individuo as sensações de bem estar, de serenidade, de paz e de alegria. Busca dinamizar as energias vibracionais de força e autoconfiança.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Gatheia- Antigonon leptopus, Túnia- Salvia eucantha, Cosmos- Bidens sulphurea, LítziaStrelitzia reginae), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água.",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-perfeccionismo": {
    about:
      "Floral desenvolvido para acompanhar momentos em que a busca excessiva pela perfeição, a autocobrança e a dificuldade de aceitar erros ou resultados diferentes do ideal provocam tensão e desgaste emocional. Sua proposta busca favorecer flexibilidade, leveza, tolerância consigo mesmo e maior equilíbrio diante das próprias expectativas.",

    indication:
      "Indicado para adultos que percebem excesso de perfeccionismo e autocobrança e desejam trabalhar emocionalmente maior flexibilidade, aceitação, tranquilidade e equilíbrio diante de suas próprias expectativas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas (Jolie – Clerodendrum thomsoniae, Régia – Caesalpinia pulcherrima, Lúmina – Nerium oleander, Envil – Pennisetum setaceum), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água.",
importantNote:
      "Este produto não é medicamento e não substitui acompanhamento médico ou psicológico quando a autocobrança, a ansiedade ou outros comportamentos provocarem sofrimento significativo.",
  },

  "adulto-floral-em-gotas-das-artes": {
    about:
      "Floral desenvolvido para acompanhar processos ligados à criatividade, expressão e realização artística. Sua proposta busca favorecer abertura emocional, inspiração, confiança na própria expressão e maior liberdade para transformar ideias, sentimentos e percepções em manifestações criativas.",

    indication:
      "Indicado para adultos envolvidos com atividades artísticas ou criativas que desejam trabalhar emocionalmente inspiração, expressão, confiança e maior liberdade durante seus processos de criação.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não promete aumento de talento, criatividade ou desempenho artístico. Sua proposta está relacionada exclusivamente ao equilíbrio emocional.",
  },

  "adulto-floral-em-gotas-gestacao": {
    about:
      "Descrição Este composto floral é especialmente desenvolvido para proporcionar um equilíbrio emocional adequado que auxiliará o desenvolvimento da gestação com harmonia e tranqüilidade.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Acalento – Acalypha reptans, Alamanda – Alamanda cathartica, Albacatharanthus roseus, Áurio – Macfadyena unguis-cati, Virtus – Hydrangea macrophylla), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "adulto-floral-em-gotas-mudancas-na-vida": {
    about:
      "Descrição Mudanças na Vida: esta fórmula é especial para situações na vida em que se busca dinamizar as forças espirituais, psíquicas ou físicas em momentos de transição ou de um novo recomeço. Pensada para a harmonia pessoal em rompimentos, perdas afetivas, mudanças sociais e mudanças na vida, como após o nascimento de um filho, após o casamento ou em mudanças no trabalho. Para quem passa por despedidas de alguns e chegadas de outros, e em fases de readaptação a novas situações. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas (Pérola Azul – Cinnamomun comphora, Luz Lilás – Thunbergia grandiflora, Zanqui – Ruta graveolens, Tilândia – Coreopsis lanceolata, Violeta Saintpaulia ionantha, Coração Róseo – Lagestroemia, Helicônia – Pachystachys Lútea), Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água,",

    importantNote:
      "“ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.”",
  },
  "pet-floral-em-gotas-ansiedade": {
    about:
      "Floral desenvolvido para pets que demonstram agitação, inquietação e comportamentos associados à dificuldade de relaxar. Sua proposta busca favorecer calma, segurança, tranquilidade e maior equilíbrio emocional diante da rotina e dos estímulos do ambiente.",

    indication:
      "Indicado para cães e gatos que apresentam comportamentos compatíveis com agitação e ansiedade, como dificuldade de relaxar, comportamentos repetitivos ou manifestações excessivas diante de situações do cotidiano.",

    howToUse:
      "Animais de pequeno porte: 2 gotas, 3 vezes ao dia diretamente na boca, ou 10 gotas em 300 ml de água no bebedouro, trocando a água 2 vezes ao dia. Médio porte: 4 gotas, 3 vezes ao dia, ou 20 gotas no bebedouro. Grande porte: 6 gotas, 3 vezes ao dia, ou 30 gotas no bebedouro.",

    ingredients:
      "3 ppm de essências florais líquidas, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água. Buquê floral: Genai, Nivus, Alba, Alegria, Jolie e Amel.",

    importantNote:
      "Este produto não é medicamento e não substitui avaliação veterinária ou acompanhamento de profissional qualificado quando houver alterações comportamentais persistentes ou sinais de sofrimento.",
  },

  "pet-floral-em-gotas-lambedura-e-automutilacao": {
    about:
      "Descrição A lambedura e a automutilação geralmente são decorrentes de um estado emocional alterado, que revela um sofrimento e um pedido de ajuda por parte do animalzinho. Para tal, formulamos cuidadosamente este buquê que visa a amenizar a sensação de solidão, desperta as energias positivas, reforça a sensação de bem-estar e aceitação e auxilia na redução da somatização.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Luz Lilás, Gathea, Granata, Alegria, Helicônia, Amel. FRETE GRÁTIS ACIMA DE R$50,00 EM COMPRAS",
  },
  "pet-floral-em-gotas-stress": {
    about:
      "Descrição Dificuldades de adaptação a situações novas podem mexer com o comportamento do animal, que pode ficar agressivo, apático ou triste. O composto busca as energias emocionais e espirituais de equilíbrio, disposição e bem-estar, e a conexão com os sentimentos de segurança e proteção. Floral não é medicamento. Mudanças de comportamento, apatia ou falta de apetite pedem avaliação do veterinário.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Rágia, Zanqui, Lúmina, Alba, Alamanda, Amel.",
  },
  "pet-floral-em-gotas-hiperatividade": {
    about:
      "Floral desenvolvido para pets que demonstram agitação intensa e dificuldade de permanecer em um estado de maior tranquilidade. Sua proposta busca favorecer equilíbrio, bem-estar e uma expressão comportamental mais serena.",

    indication:
      "Indicado para cães e gatos muito agitados ou que apresentam comportamentos compatíveis com excesso de atividade e dificuldade de relaxar.",

    howToUse:
      "Animais de pequeno porte: 2 gotas, 3 vezes ao dia diretamente na boca, ou 10 gotas em 300 ml de água no bebedouro, trocando a água 2 vezes ao dia. Médio porte: 4 gotas, 3 vezes ao dia, ou 20 gotas no bebedouro. Grande porte: 6 gotas, 3 vezes ao dia, ou 30 gotas no bebedouro.",

    ingredients:
      "3 ppm de essências florais líquidas, ácido ascórbico, benzoato de sódio, flavorizante de baunilha, sorbitol e água. Buquê floral: Calinda, Mabella, Nigrum, Lúmina, Nivus e Amel.",

    importantNote:
      "O termo hiperatividade descreve aqui um comportamento observado. Este produto não é medicamento e não substitui avaliação veterinária ou comportamental.",
  },

  "pet-floral-em-gotas-carencia-e-sindrome-do-abandono": {
    about:
      "Descrição “Síndrome do Abandono” é o nome dado à euforia em que alguns animais ficam quando o tutor chega em casa. Este composto é pensado para animais carentes, que necessitam de atenção; animais que parecem mostrar rancor, urinando em lugares impróprios ou destruindo coisas que pertencem ao dono por sentirem solidão. O composto busca energias de desapego, calma e equilíbrio no entusiasmo e na impulsividade. Floral não é medicamento; em casos de tremores, desmaio ou perda de controle, procure o veterinário.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte : 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Buquê : Acalento, Tilândia, Lítzia, Sunaia, Coração Róseo, Sutani, Amel.",
  },
  "pet-floral-em-gotas-coprofagia": {
    about:
      "Descrição Este composto floral foi elaborado para a atenuar a confusão emocional que faz com que o animal coma fezes, geralmente gerado por um período de stress causado por ficar muito tempo sozinho ou ter um pós-parto, reestabelecendo o equilíbrio e a contenção, para que as energias se harmonizem por meio de processos de ressonância vibracional na alma do animal e gerem as energias de tranquilidade, o bem-estar e a melhora dos sintomas.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte : 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Gatheia, Mimosa, Alba, Mabell, Alegria, Amel.",
  },
  "pet-floral-em-gotas-filhotes": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente os primeiros períodos de vida do pet, fase marcada por descobertas, aprendizado, adaptação à família e contato com novos ambientes, pessoas e situações.",

    indication:
      "Indicado para cães e gatos filhotes como apoio floral durante períodos de adaptação, socialização e mudanças próprias das primeiras fases da vida.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "Filhotes necessitam acompanhamento veterinário regular, vacinação, alimentação adequada e orientação sobre socialização. O floral é complementar e não substitui esses cuidados.",
  },

  "pet-floral-em-gotas-viagens": {
    about:
      "Floral desenvolvido para acompanhar pets durante deslocamentos e viagens, situações que podem envolver mudança de ambiente, rotina, sons, cheiros e estímulos diferentes dos habituais. Sua proposta busca favorecer maior tranquilidade e adaptação emocional.",

    indication:
      "Indicado para cães e gatos que demonstram desconforto, inquietação ou dificuldade de adaptação durante viagens e deslocamentos.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "O floral não substitui cuidados de segurança, caixa de transporte adequada, planejamento da viagem ou avaliação veterinária quando o pet apresenta enjoo, medo intenso ou outras alterações durante deslocamentos.",
  },

  "pet-floral-em-gotas-latido-excessivo": {
    about:
      "Descrição Este composto visa a acalmar e harmonizar as energias favorecedoras de tolerância, conforto e confiança, fazendo com que o animalzinho, ganhando calma e serenidade, possa reduzir as manifestações da necessidade de chamar a atenção e da sensação de medos infundados, externalizadas por meio dos latidos.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Lenae, Granatta, Mabella, Pérola Azul,Pétala Igran, Giaguanto, Amel.",
  },
  "pet-floral-em-gotas-agressividade": {
    about:
      "Floral desenvolvido para pets que demonstram comportamentos agressivos diante de pessoas, outros animais, disputa de território, alimento ou objetos. Sua proposta busca favorecer integração, autocontrole, tranquilidade e maior equilíbrio emocional.",

    indication:
      "Indicado para cães e gatos que demonstram comportamentos agressivos, dificuldade de aceitar limites ou forte defesa de território, alimento e objetos.",

    howToUse:
      "Animais de pequeno porte: 2 gotas, 3 vezes ao dia diretamente na boca, ou 10 gotas em 300 ml de água no bebedouro, trocando a água 2 vezes ao dia. Médio porte: 4 gotas, 3 vezes ao dia, ou 20 gotas no bebedouro. Grande porte: 6 gotas, 3 vezes ao dia, ou 30 gotas no bebedouro.",

    ingredients:
      "3 ppm de essências florais líquidas, ácido ascórbico, benzoato de sódio, flavorizante de baunilha e sorbitol. Buquê floral: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui e Amel.",

    importantNote:
      "Agressividade pode representar risco para pessoas e animais e pode possuir causas clínicas ou comportamentais. Este produto não substitui avaliação veterinária e orientação profissional.",
  },

  "pet-floral-em-gotas-s-o-s": {
    about:
      "Floral desenvolvido para acompanhar cães e gatos em momentos emocionalmente difíceis, situações inesperadas ou períodos de maior impacto e tensão. Sua proposta busca favorecer tranquilidade, segurança e recuperação do equilíbrio emocional diante de acontecimentos que alteram o bem-estar do animal.",

    indication:
      "Indicado para cães e gatos em momentos de maior tensão emocional, situações inesperadas, mudanças repentinas ou acontecimentos que possam provocar medo, insegurança ou forte agitação.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "Este produto não é medicamento e não substitui atendimento veterinário. Situações de emergência, acidentes, intoxicações, dificuldade respiratória, dor intensa ou alterações súbitas de comportamento exigem avaliação veterinária imediata.",
  },

  "pet-floral-em-gotas-medo-de-fogos": {
    about:
      "Descrição Floral Medo de Fogos de Artifícios: Um dos maiores medos de nossos pet são fogos. Em medo incontrolável, muitas vezes acompanhados de urina involuntária e o desespero buscar um abrigo. Este composto eleva o padrão vibratório, induzindo a coragem, autoconfiança, e sensação de capacidade. Para animais assustadiços, com medo de barulhos altos, tais como rojões e trovões. Recomendamos que o início de uso do floral seja alguns dias antes à momentos de grande incidência de fogos como festas de final de ano, finais de campeonatos, e outros eventos festivos.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Mimosa, Amel, Coração Róseo, Helicônia, Virtus.",
  },
  "pet-floral-em-gotas-aceitando-um-novo-animal": {
    about:
      "Descrição Muitos animais têm dificuldade de aceitar a presença de um novo animal no ambiente, gerando um desconforto emocional tanto para o novo quanto para o que já estava no local. Para isso, o floral “Aceitando um Novo Animal” busca regular as energias de insegurança, acalmando e tranquilizando a alma, tratando a agressividade da personalidade pela dissolução do sentimento de inferioridade e apego.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Genais, Giaguanto, Mabella, Amel, Zanzibar, Litzia.",
  },
  "pet-floral-em-gotas-medo": {
    about:
      "Descrição Este composto busca elevar o padrão vibratório, com as energias de coragem, autoconfiança e sensação de capacidade. Para animais assustadiços, com medo de barulhos altos, tais como rojões e trovões, ou receosos do convívio em grupo. Floral não é medicamento; em casos intensos, procure o veterinário.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Amarila, Pérola Azul, Granatta, Peregrina, Amel.",
  },
  "pet-floral-em-gotas-fase-do-cio": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente cães e gatos durante a fase do cio, período em que alterações comportamentais e maior inquietação podem fazer parte da rotina do animal. Sua proposta busca favorecer tranquilidade e maior equilíbrio emocional durante essa fase.",

    indication:
      "Indicado para cães e gatos durante a fase do cio quando o tutor deseja oferecer apoio floral aos aspectos emocionais e comportamentais associados a esse período.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "Este produto não interrompe o cio, não é contraceptivo e não altera a função reprodutiva do animal. Orientações sobre reprodução, castração e saúde reprodutiva devem ser obtidas com médico-veterinário.",
  },

  "pet-floral-em-gotas-tristeza-e-depressao": {
    about:
      "Descrição Indicado para aqueles animais que se encontram apáticos, desanimados, chegando inclusive a não se alimentar. Para animais que por tristeza preferem ficar parados a maior parte do dia, às vezes escondidos, que não se mostram receptivos, para animais que de repente mudaram de hábitos e passaram a ser mais reservado, mais distante. O composto dinamiza a conexão com os sentimentos de iniciativa, de alegria, de coragem, de ânimo e motivação.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Violeta, Lítzia, Rosa Nina, Sunaia, Pétala Igran, Solaris, Amel.",
  },
  "pet-floral-em-gotas-adaptacao-a-um-novo-lar": {
    about:
      "Descrição Muitas vezes, o pet tem dificuldades de adaptação a um novo lar, principalmente quando é doado para outra casa após ter vivido por um período em outro ambiente. A fim de amenizar o sofrimento emocional do animal, elaboramos cuidadosamente este composto, que promove o realinhamento energético e lhe traz calma, paz, conforto, abertura e flexibilidade, para ele se adaptar com interesse às novidades do novo lar.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Buquê: Nigrum, Coração Róseo, Acalento, Genai, Amel, Luz Lilás.",
  },
  "pet-floral-em-gotas-marcacao-de-territorio": {
    about:
      "Descrição É muito comum que os animais, principalmente os machos, adquiram o péssimo hábito de urinar em diversos lugares para marcar o território, contrariando as regras impostas pelos donos. Para isso, o floral “Marcação de Território”, com a utilização de essências-estoque que promovem o autodomínio, a aceitação e o bem-estar, proporciona uma contenção pela terapia vibracional, favorecendo o adestramento e a redução desses episódios.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte : 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Nigrum, Amel, Acalento, Giaguanto.",
  },
  "pet-floral-em-gotas-indisciplina": {
    about:
      "Descrição Na maioria dos casos, a indisciplina é uma atitude para chamar a atenção, muitas vezes por imaturidade. Indicado para animais com comportamento social inadequado, como fazer barulho em demasia, urinar ou defecar em locais inapropriados, destruir pertences de seu dono, derramar a comida ou água, se debater nos viveiros, etc.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê : Mabela, Lítzia, Rosa Nina, Sunaia, Pétala Igran, Solaris, Amel.",
  },
  "pet-floral-em-gotas-adestramento": {
    about:
      "Floral desenvolvido para acompanhar cães e gatos durante processos de aprendizado e educação. Sua proposta busca favorecer equilíbrio emocional, receptividade, tranquilidade e uma relação mais harmoniosa com novas experiências e rotinas de aprendizagem.",

    indication:
      "Indicado para cães e gatos que estejam passando por processos de educação, adaptação de comportamento ou aprendizado de novas rotinas.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "O floral não substitui treinamento adequado. Processos de educação devem utilizar métodos respeitosos e compatíveis com o bem-estar do animal, preferencialmente com reforço positivo e orientação profissional quando necessária.",
  },

  "pet-floral-em-gotas-aversao-a-banho": {
    about:
      "Floral desenvolvido para cães e gatos que demonstram medo, resistência, insegurança ou forte desconforto durante o banho. Sua proposta busca favorecer tranquilidade, confiança e uma relação emocional mais equilibrada com essa experiência de cuidado.",

    indication:
      "Indicado para cães e gatos que apresentam resistência, medo, agitação ou desconforto emocional diante do banho e de situações relacionadas à higiene.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    importantNote:
      "A resistência ao banho pode estar relacionada a experiências anteriores, manejo inadequado, sensibilidade, dor ou outras condições. O floral é complementar e não substitui manejo respeitoso ou avaliação veterinária quando necessária.",
  },

  "pet-floral-em-gotas-aversao-a-criancas": {
    about:
      "Descrição Muitas vezes, quando o animalzinho só convive com adultos, tende a rejeitar o convívio com crianças, por criar um padrão mental de só aceitar movimentos mais leves e conhecidos, tornando-se medroso, incomodado ou muitas vezes agressivo com crianças. Este composto foi criado para que se sublimem as sensações de insegurança, favorecendo o controle emocional, a obediência e a segurança, para que ele se sinta mais dócil e receptivo, por não se sentir ameaçado.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte : 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte : 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Buquê: Coração Róseo, Tilândia, Amel, Genai, Antária, Amarila.",
  },
  "pet-floral-em-gotas-gravidez-psicologica": {
    about:
      "Descrição O composto “Gravidez Psicológica” foi preparado para auxiliar o animalzinho a superar esse período, que pode ser muito difícil por ele não estar respondendo ao estímulo biológico natural da fase de maturidade, que seria a procriação. O buquê visa a alinhar e balancear as energias sutis, favorecendo o equilíbrio em seu nível mais profundo, e aumentando a sensação de bem-estar e tranquilidade para que ele supere o problema.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte : 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Zaqui, Mimosa, Alba, Amel, Beladona.",
  },
  "pet-floral-em-gotas-o-bebe-chegou": {
    about:
      "Descrição Os animaizinhos se sentem ameaçados pela chegada de um bebê, o que pode provocar danos emocionais e consequentes manifestações físicas. Para essa fase difícil, elaboramos cuidadosamente este composto, que visa a reforçar as energias de amor-próprio, induzindo ao sentimento de segurança e de proteção e estimulando a coragem para a mudança de rotina, pelo estímulo da flexibilidade interior.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte : 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê: Acalento, Alamanda, Amel, Amarila, Envil, Nigrum.",
  },
  "pet-floral-em-gotas-reequilibrio-alimentar": {
    about:
      "Descrição Muitas vezes por um desequilíbrio emocional, por se sentirem sozinhos ou angustiados, os animaizinhos começam a alterar a ingestão de alimentos, comendo a mais ou a menos, demonstrando um desequilíbrio emocional. Este buquê visa a reforçar as energias profundas e sutis, para lhes fornecer uma redução da ansiedade e o autocontrole. Aureo, Virtus, Alamanda, Amel, Lenae, Beladona.",

    howToUse:
      "Animais de pequeno porte: 2 gotas 3x ao dia diretamente na boca ou 10 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de médio porte: 4 gotas 3x ao dia diretamente na boca ou 20 gotas no bebedouro com 300 ml de água, trocar 2x/dia. Animais de grande porte: 6 gotas, 3x ao dia diretamente na boca ou 30 gotas no bebedouro com 300 ml de água, trocar 2x/dia.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Buquê : Acalento, Tilândia, Lítzia, Sunaia, Coração Róseo, Sutani, Amel.",
  },
  "infantil-floral-em-gotas-adaptacao-escolar": {
    about:
      "Descrição Este composto floral foi cuidadosamente elaborado para esta fase tão delicada da vida de nossos pequenos. Por razões diversas, como medo, timidez, apego exagerado a mãe, nossas crianças possam a ter dificuldades para frequentar pré-escolas e creches. O composto floral Adaptação Escolar irá estimular as energias de coragem, aceitação e segurança, facilitando a integração da criança. Floral Infantil Adaptação Escolar 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais liquidas (Giáguanto, Virtus, Luz Lilas, Acalento, Genái, Lítzia, Allamanda, Áurio), Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL.",
  },
  "infantil-floral-em-gotas-sono": {
    about:
      "Descrição Todos sabemos que, às vezes, as nossas crianças têm grande dificuldade em dormir ou manter o sono de forma a descansar adequadamente. O composto Sono busca sublimar as sensações de insegurança e medo que atrapalham a chegada do sono, resgatando estimulando as energias de paz e serenidade. Floral Infantil Sono 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais liquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Acalento, Virtus, Luz Lilas, Mimosa, Alba, Alamanda, Litzia",
  },
  "infantil-floral-em-gotas-hiperatividade": {
    about:
      "Descrição Este composto é indiciado para crianças que possuem excesso de energia, que são impacientes ou compulsivas. Ameniza a agitação, favorecendo o desbloqueio das energias de equilíbrio e bem-estar da criança. Floral Infantil Hiperatividade 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê : Envil, Genái, Nivus",
  },
  "infantil-floral-em-gotas-medos-infantis-e-pesadelos": {
    about:
      "Descrição Temos que trabalhar os exageros e aprender com os medos saudáveis. O composto Pesadelos e Medos Infantis visa a motivação interior, estimula os sentimentos de autoconfiança e de coragem e procura resgatar no mais íntimo do ser, as energias de paz, tranquilidade, força e serenidade. Floral Infantil Medos Infantis e Pesadelos 31ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Pérola Azul, Acalento, Zanqui, Lítzia, Mimosa, Granatta, Alba",
  },
  "infantil-floral-em-gotas-choro-excessivo": {
    about:
      "Descrição As essências florais deste composto buscam o equilíbrio em seu nível mais profundo, catalisando as energias sutis da alma e transformando-as em vibrações positivas de bem-estar, conforto e harmonia. Floral Infantil Choro Excessivo 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Acalento, Pérola Azul, Virtus, Tilândia, Sunaia, Giáguanto, Mimosa.",
  },
  "infantil-floral-em-gotas-tirando-a-fralda-e-a-chupeta": {
    about:
      "Descrição Esse floral é elaborado para reequilibrar as vibrações emocionais do bebê nesse momento tão difícil. Uma fase mudança, onde afloram as energias de rompimento, de carência, de medo, o buque Tirando a Fralda atua buscando sublimar essas energias de maneira suave e gradual. Floral Infantil Tirando a Fralda e a Chupeta 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Mabella, Acalento, Coração Róseo, Allamanda, Áurio",
  },
  "infantil-floral-em-gotas-desobediencia": {
    about:
      "Descrição Temos inúmeras causas que podem gerar uma atitude resistente, e o importante é amenizar gradativamente até a obtenção de nosso objetivo. As essências deste floral visam sublimar os sentimentos de resistência, de negativismo e de relutância e de obstinação às próprias idéias. Floral Infantil Desobediência 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê : Giaguanto, Genái, Mabella, Rosa Nina, Nigrum",
  },
  "infantil-floral-em-gotas-nao-fica-nervoso": {
    about:
      "Descrição Por que tanta braveza? A vida é linda e você está nela para ser feliz! O composto Não fica nervoso! foi carinhosamente elaborado para fazer despertar as energias positivas, induzindo ao relaxamento, à paz, a alegria. Temos que trabalhar os exageros e aprender com os medos saudáveis. O composto Pesadelos e Medos Infantis visa a motivação interior, estimula os sentimentos de autoconfiança e de coragem e procura resgatar no mais íntimo do ser, as energias de paz, tranquilidade, força e serenidade. Floral Infantil Não Fica Nervoso! 31ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Pétala Igran, Áurio, Alba, Sunaia, Lítzia, Acalento",
  },
  "infantil-floral-em-gotas-rescue-s-o-s": {
    about:
      "Descrição O composto floral de emergência S.O.S Rescue Infantil é um primeiro socorro dos florais para quando nossos pequenos estão passando ou na iminência de passar por situações de impacto físico, psíquico ou emocional, tais como o nascimento dos primeiros dentinhos, quedas bruscas, os primeiros dias de pré-escola, perda de um animal ou ente querido. Floral Infantil Rescue – S.O.S 31ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, flavorizante, sorbito e água. NÃO CONTÉM ÁLCOOL. Buquê: Vidiana, Buganvile, Helicônia",
  },
  "infantil-floral-em-gotas-ansiedade": {
    about:
      "Descrição Quando falamos de ansiedade estamos falando de um estado de espirito, de um sentimento e não da doença ansiedade, o Sensação de Ansiedade não é um ansiolítico. As flores deste buquê foram selecionadas para fortalecer na alma as energias de tolerância, serenidade, paciência, tranquilidade e bem-estar. Floral Infantil Ansiedade 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3ppm de essências florais líquidas, Ácido Ascórbico, Benzoato Sódio, flavorizante, sorbitol e água. NÃO CONTÉM ÁLCOOL. Buquê: Pérola Azul, Lúmina, Calindra, Zanzibar, Tigrí- da, Pétala Igran, Solaris.",
  },
  "baby-floral-em-gotas-bebe-nervoso": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente bebês que demonstram maior inquietação, irritabilidade ou dificuldade de permanecer tranquilos em determinados momentos da rotina. Sua proposta busca favorecer serenidade, acolhimento e maior equilíbrio emocional.",

    indication:
      "Indicado para bebês que apresentam períodos de maior inquietação ou irritabilidade e para os quais se deseja oferecer apoio floral ao equilíbrio emocional.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Pérola Azul, Áurio, Alba, Violeta, Sunaia, Lítzia e Acalento. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Irritabilidade ou inquietação persistentes podem estar relacionadas a fome, sono, dor, desconforto ou outras condições. Este produto não é medicamento e não substitui avaliação pediátrica.",
  },

  "baby-floral-em-gotas-choro-excessivo": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente bebês que apresentam períodos de choro frequente ou intenso. Sua proposta busca favorecer acolhimento, serenidade e maior equilíbrio durante momentos de sensibilidade e desconforto emocional.",

    indication:
      "Indicado para bebês que apresentam choro frequente e para os quais se deseja oferecer apoio floral aos aspectos emocionais relacionados a esses momentos.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Pérola Azul, Virtus, Tilândia, Sunaia, Giáguanto e Mimosa. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "O choro é uma importante forma de comunicação do bebê e pode indicar fome, dor, desconforto, febre ou outras necessidades. Choro intenso ou persistente deve ser avaliado pelo pediatra. Este produto não é medicamento.",
  },

  "baby-floral-em-gotas-fala-nene": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente a fase em que o bebê começa a ampliar suas formas de comunicação e expressão. Sua proposta busca favorecer confiança, segurança e uma vivência mais harmoniosa das descobertas relacionadas à comunicação.",

    indication:
      "Indicado como apoio floral durante a fase de desenvolvimento da comunicação e da expressão do bebê.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Virtus, Pérola Azul, Alamanda, Lítzia, Guiáguanto e Sutani. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este floral não estimula nem acelera biologicamente o desenvolvimento da fala. Cada criança possui seu próprio ritmo. Dúvidas ou atrasos no desenvolvimento da linguagem devem ser avaliados pelo pediatra e, quando indicado, por profissional especializado.",
  },

  "baby-floral-em-gotas-gravidez-conturbada": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente períodos de gestação vivenciados com maior tensão, insegurança ou dificuldade de adaptação às transformações dessa fase. Sua proposta busca favorecer serenidade, acolhimento e maior equilíbrio emocional.",

    indication:
      "Indicado para oferecer apoio floral aos aspectos emocionais relacionados a períodos de maior tensão e insegurança durante a gestação.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Virtus, Pérola Azul, Alamanda, Lítzia, Guiáguanto e Sutani. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este produto não é medicamento e não se destina ao tratamento de complicações gestacionais. Qualquer alteração física, dor, sangramento ou sinal de risco exige avaliação obstétrica. O acompanhamento pré-natal deve ser mantido regularmente.",
  },

  "baby-floral-em-gotas-mamae-volta-ao-trabalho": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente o período de mudança de rotina associado ao retorno da mãe ao trabalho. Essa transição pode envolver novos cuidadores, horários e períodos de separação. Sua proposta busca favorecer segurança, tranquilidade e adaptação emocional.",

    indication:
      "Indicado como apoio floral durante a adaptação do bebê às mudanças de rotina e aos períodos de separação relacionados ao retorno da mãe ao trabalho.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Alamanda, Alba, Áurio, Acalento, Virtus e Poema. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "O floral é complementar. A adaptação deve ocorrer de maneira acolhedora e respeitar as necessidades do bebê e da família. Dificuldades persistentes devem ser discutidas com o pediatra ou profissional qualificado.",
  },

  "baby-floral-em-gotas-pos-vacina": {
    about:
      "Floral desenvolvido para oferecer apoio emocional ao bebê no período posterior à vacinação, momento que pode envolver maior sensibilidade, inquietação e necessidade de acolhimento. Sua proposta busca favorecer tranquilidade e equilíbrio emocional.",

    indication:
      "Indicado como apoio floral aos aspectos emocionais do bebê após a vacinação, respeitando sempre os cuidados e orientações fornecidos pelo profissional de saúde.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Virtus, Luz Lilás, Mimosa, Alba, Alamanda e Lítzia. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este produto não previne nem trata reações adversas às vacinas. Febre elevada, dificuldade respiratória, reação intensa, alteração importante do estado geral ou qualquer sinal preocupante exige orientação médica. Não substitui os cuidados pós-vacinação recomendados pelo pediatra.",
  },

  "baby-floral-em-gotas-rescue-s-o-s": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente bebês em momentos inesperados ou situações de maior tensão e impacto emocional. Sua proposta busca favorecer acolhimento, tranquilidade, sensação de segurança e recuperação do equilíbrio.",

    indication:
      "Indicado como apoio floral em momentos emocionalmente difíceis ou mudanças inesperadas que possam provocar maior inquietação ou insegurança no bebê.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Lúmina, Virtus e Tilândia. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este produto não é medicamento e não substitui atendimento médico. Qualquer emergência, acidente, intoxicação, trauma, dificuldade respiratória ou alteração súbita do estado do bebê exige atendimento profissional imediato.",
  },

  "baby-floral-em-gotas-sociabilidade": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente o bebê durante a ampliação do contato com outras pessoas, ambientes e experiências sociais. Sua proposta busca favorecer segurança, confiança e uma adaptação mais tranquila às novas interações.",

    indication:
      "Indicado como apoio floral para bebês durante fases de maior contato com familiares, cuidadores e novos ambientes, especialmente quando demonstram insegurança diante dessas interações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Mabella, Alamanda, Coração Róseo, Acalento e Lúmina. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Cada bebê apresenta seu próprio ritmo de adaptação social. O floral não tem a finalidade de modificar características individuais de personalidade ou temperamento e não substitui acompanhamento pediátrico.",
  },

  "baby-floral-em-gotas-sono": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente bebês que apresentam dificuldade de relaxar durante a preparação para o sono. Sua proposta busca favorecer serenidade, tranquilidade e uma transição mais harmoniosa para os períodos de descanso.",

    indication:
      "Indicado como apoio floral para bebês que demonstram inquietação ou dificuldade emocional para desacelerar durante a rotina de sono.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Virtus, Luz Lilás, Mimosa, Alba, Alamanda e Lítzia. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este produto não é medicamento, sedativo ou indutor do sono. Alterações persistentes no sono do bebê devem ser discutidas com o pediatra.",
  },

  "baby-floral-em-gotas-tirando-a-chupeta": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente o processo de retirada da chupeta. Essa transição pode envolver resistência, insegurança e necessidade de adaptação. Sua proposta busca favorecer tranquilidade, segurança e uma passagem mais harmoniosa por essa mudança.",

    indication:
      "Indicado como apoio floral durante o processo de retirada da chupeta, respeitando o momento e o desenvolvimento individual da criança.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Mabella, Acalento, Alamanda e Coração Róseo. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "A retirada da chupeta deve ser realizada de forma gradual e respeitosa, evitando punições ou pressão excessiva. Orientações específicas podem ser obtidas com pediatra ou odontopediatra.",
  },

  "baby-floral-em-gotas-tirando-a-fralda": {
    about:
      "Floral desenvolvido para acompanhar emocionalmente o processo de retirada da fralda. Essa etapa representa uma importante transição no desenvolvimento e pode envolver insegurança, resistência e novas descobertas. Sua proposta busca favorecer confiança, tranquilidade e adaptação.",

    indication:
      "Indicado como apoio floral durante o processo de desfralde, respeitando a maturidade, o desenvolvimento e o ritmo individual da criança.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Acalento, Alamanda, Buganvile, Coração Róseo, Paltila e Rosa Nina. Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "O desfralde deve respeitar os sinais de prontidão e o ritmo de cada criança. Pressão, punição ou comparação com outras crianças devem ser evitadas. Dificuldades persistentes podem ser discutidas com o pediatra.",
  },

  /*
   * ========================================================
   * FLORAL KIDS
   * ========================================================
   */

  "kids-floral-em-gotas-concentracao": {
    about:
      "Descrição Por vezes a criança desenvolve dificuldades de se centrar para realizar as tarefas corriqueiras ou mesmo na escola, fala diversos assuntos ao mesmo tempo ou não consegue terminar algo, o que faz com que ela não consiga terminar as obrigaçãoes, gerando insegurança, pessimismo e falta de vontade. O buquê foi formulado para facilitar a abertura mental e o foco, trazendo leveza à alma estimulando a paz interior para que o processo de concentração se torne possível. NÃO CONTEM ÁLCOOL. FK Concentração 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Paltila – Felicitas – Belladona – Celosia spectabilis, Nivus – Rosa Nina – Envil",
  },
  "kids-floral-em-gotas-sociabilidade": {
    about:
      "Descrição A criança, nesta fase da vida muitas vezes pode passar por dificuldades para se sociabilizar, já que sabidamente é uma fase extrema- mente egocêntrica e ela tende a se tornar egoísta e controladora. Além disso, a timidez pode também estar presente reforçando a dificuldade de se relacionarem com colegas, familiares e cuidadores. Dessa forma, o floral sociabilidade vem para amenizar as sensações perniciosas, estimulando as energias de aceitação e timidez e sublimando as energias de inferioridade e insegurança. NÃO CONTEM ÁLCOOL. FK Sociabilidade 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Giáguanto – Virtus – Acalento – Génai – Calindra – Lítzia – Mabella",
  },
  "kids-floral-em-gotas-ansiedade": {
    about:
      "Descrição Este composto acompanha as sensações e reflexos emocionais ligados à ansiedade. Quando falamos de sensação de ansiedade, estamos falando de um estado de espírito, de um sentimento e não da doença ansiedade; o buquê Sensação de Ansiedade Kids não é um ansiolítico. As flores destes buquês foram selecionadas para fortalecer na alma as energias de tolerância, serenidade, paciência, tranquilidade e bem-estar. NÃO CONTÉM ÁLCOOL. FK Sensação de Ansiedade 31 ml. Floral não é medicamento; fale com o pediatra sempre que algo preocupar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Pérola Azul – Lúmina – Calindra – Zanzibar – Tigrídia – Pétala Igran – Solaris",
  },
  "kids-floral-em-gotas-separacao": {
    about:
      "Descrição A separação dos pais é uma situação extremamente traumática para as crianças e deve ser vista e tratada com muito carinho e cuidado, para que haja o mínimo de dano possível à personalidade e ao controle emocional da criança. Para tal o buquê Separação vem para harmonizar as energias confusas que este momento gera, alinhando e balanceando as energias sutis, promovendo a calma e compreensão além da sensação de paz para que a criança supere e conviva com a nova informação do melhor modo possível. NÃO CONTEM ÁLCOOL. FK Separação 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Não Contém álcool. NÃO CONTÉM ALCOOL. Buquê: Cosmos – Coração Róseo – Pétala Igran – Poemi – Almanda – Sutani",
  },
  "kids-floral-em-gotas-momento-reequilibrio-alimentar": {
    about:
      "Descrição Este composto foi cuidadosamente selecionado para a fase em que precisamos que nossos pequenos consigam encontrar um equilíbrio no descontrole alimentar. As essências florais buscam no âmago do ser catalisar as energias sutis da alma, confer- indo autocontrole e determinação para a melhor escolha dos alimentos. (Buque: Rosa Nina – Matricaria chamomilla, sunaia – Pyracantha coccínea, Tigríla – Hemerocallis flava, , Régia – Caesalpinia pulcherrima, Coração Róseo – Lagestroemiaindica, Régia – Caesalpiniapulcherrima) NÃO CONTEM ÁLCOOL. FK Momento Reequilíbrio Alimentar 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. Não Contém álcool. NÃO CONTÉM ALCOOL Buquê: Rosa Nina – Matricaria chamomilia, sunaia – Pyracantha coccínea, Tigrília – Hemerocailis flava, Régia Caesalpinia pulcherrima, Coração Róseo Lagestroemia indica, Régia – Caesalpinia Pulcherrima.",
  },
  "kids-floral-em-gotas-medos-infantis": {
    about:
      "Descrição Medos infantis, amigos imaginários, são muito comuns até o 7 anos. Os medos são importantes no desenvolvimento para evitar o perigo. Entretanto, podemos ter medo de ser mordido por um cachorro, mas não precisamos ficar apavorados ao ver um. Temos que trabalhar os exageros e aprender com os medos saudáveis. O composto Medos Infantis visa a motivação interior, estimula os sentimentos de autoconfiança e de coragem e procura resgatar no mais íntimo do ser, as energias de paz, tranquilidade, força e serenidade. (Pérola Azul – Acalento – Zanqui – Tilândia – Lítzia – Mimosa – Granatta) ]NÃO CONTEM ÁLCOOL. FK Medos Infantis 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Pérola Azul – Acalento – Zanqui – Tilândia – Lítzia – Mimosa – Granatta",
  },
  "kids-floral-em-gotas-carencia": {
    about:
      "Descrição As essências florais deste composto servem para harmonizar a sensação de desconforto quando longe dos pais ou cuidadores, reduzindo as atitudes de dependência, favorecendo o equilíbrio em seu nível mais profundo catalisando as energias sutis da alma que geram a sensação de conforto e bem estar. NÃO CONTEM ÁLCOOL. FK Carência 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Luz Lilás – Acalento – Virtus – Tilândia – Calindra",
  },
  "kids-floral-em-gotas-pesadelos": {
    about:
      "Descrição Pesadelos e Terror Noturno são fatores que podem gerar ansiedade na criança. Normalmente a criança que passa por este problemas noturnos tem um sono de baixa qualidade, se mexe muito, geme e chora durante o sono e acaba por acordar. O composto floral Pesadelos favorece. (Granatta – Gatheia – Zanqui – Tilândia – Mimosa – Alba) NÃO CONTEM ÁLCOOL. FK Pesadelos 31 ml",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Granatta – Gatheia – Zanqui – Tilândia – Mimosa – Alba.",
  },
  "kids-floral-em-gotas-teimosia": {
    about:
      "Descrição Às vezes parece impossível reverter um padrão de teimosia e indisciplina de nossos pequenos, e de fato é nem sempre é fácil. Temos inúmeras causas que podem gerar uma atitude resistente, e o importante é amenizar gradativamente até a obtenção de nosso objetivo. As essências deste floral visam sublimar os sentimentos de resistência, de negativismo e de relutância e de obstinação às próprias idéias. NÃO CONTEM ÁLCOOL",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Giáguanto – Genái – Mabel-la – Rosa Nina – Nigrum",
  },
  "kids-floral-em-gotas-rescue-s-o-s": {
    about:
      "Descrição Composto floral de emergência Resgate Rescue Kids é um primeiro socorro dos florais elaborado especialmente para faixa etária dos 3 aos 9 anos. Para quando nossos filhos estão passando ou estão na iminência de passar por situações de impacto físico, psíquico, ou emocional, tais como o nascimento do irmãozinho, reinício das aulas escolares, queda dos dentes de leite, em momentos que há a necessidade de enfrentar uma cirurgia, nos casos da perda de um animal de estimação ou de um ente querido entre outros. Atua trazendo harmonia e tranquili- dade interior, ajudando a harmonizar as energias e facilitando a passagem por estas fases tão complexas. NÃO CONTEM ÁLCOOL.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante de Baunilha, Sorbitol, Água. NÃO CONTÉM ALCOOL. Buquê: Vidiana – Gomphrena globosa, Buganvile – Helicônia",
  },
  "teen-floral-em-gotas-rescue-s-o-s": {
    about:
      "Descrição Esse resgate é para o momento que o adolescente está para passar ou está passando por uma fase extrema, como traumas, antes de provas complicadas ou algo que mexeu com grande peso em seu psicológico ou em seu físico, como cirurgias ou tombos. O composto reequilibra as energias de perturbação provocadas por situações extremamente descon- fortáveis, trazendo à tona os sentimentos de calma, paz e conforto, estimu- lando a melhora e o bem estar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol, Água. Buquê:Acalento, Acalypha reptans, gatheia – Anti gonon leptopus, Genái – Ixora Coccinea, Lúmina – Nerium oleander, Zanqui – Ruta graveolens, Tilândia, Coreopsis lanceolata, Violeta – Saintpaulia ionantha. NÃO CONTÉM ÁLCOOL.",
  },
  "teen-floral-em-gotas-controle-emocional": {
    about:
      "Descrição Controle Emocional: A adolescência é uma extraordinária etapa na vida de todas as pessoas. É nela que a pessoa descobre a sua identidade e define a sua personali- dade. Nesse processo, manifesta-se uma crise, na qual se reformulam os valores adquiridos na infância e se assimila numa nova estrutura mais madura. Muitas vezes em meio desse processo surgem descontroles emocionais como raivas inesperadas e sem motivos, tristezas e alegrias repentinas. Para tal, este buquê visa dinamizar as energias vibracionais facilitando a aceitação, o bem estar, induzindo ao relaxamento emocional.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol e Água. Buquê: Mimosa – Fuchsia x hybida, Alba – Catha rantus roseus, Alamanda – Cathartica, Litzia – Strelitzia e reginae. NÃO CONTÉM ÁLCOOL",
  },
  "teen-floral-em-gotas-meu-lugar-no-mundo": {
    about:
      "Descrição A adolescência é uma fase marcada por muitas dúvidas e medos, já que ela marca a transição da vida infantil para a vida adulta. Nesse momento, os adolescentes necessitam encontrar seu lugar no mundo, se acharem em meio a tantos questionamentos e indecisões. O floral Meu Lugar no Mundo foi cuidadosamente elaborado ajudar o adolescente a sublimar as energias de negativismo, mal estar e medo trazendo à tona o bem estar do estímulo vibracional de paz, conforto e compreensão, induzindo ao relaxamento emocional, promovendo o encontro consigo mesmo.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de sódio, flavorizante, sorbitol e água. Buquê: Nivus – Rhododedron x Simsii, Rosa Nina, Matriacaria Chamomila, Envil – Pennisetum Setaceum. NÃO CONTÉM ÁLCOOL.",
  },
  "teen-floral-em-gotas-relacionamentos": {
    about:
      "Descrição A adolescência é uma época de imaturidade em busca de maturidade, caracterizada por alterações físicas, psíquicas e sociais, o que muitas vezes faz com que os relacionamentos com os pais, colegas ou família fiquem abalados por essa instabilidade. Esse composto floral foi criado para amenizar a aflição, fortalecer as energias de tolerância e compreensão para que os relacionamentos se fortifiquem, trazendo calma, paciência e tranquilidade, reequilibrando o bem estar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas, Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol, Água. Buquê: Sutani – Spathodea campanulata, Púrpu ra – Grevilla banksii, Calindra – brevipes, Mabella – Cassia spectabillis. NÃO CONTEM ÁLCOOL.",
  },
  "teen-floral-em-gotas-agressividade": {
    about:
      "Descrição Na adolescencia, a sensação de ser incompreendido muitas vezes faz com que o adolescente se torne triste, fechado e agressivo. Esse composto foi formulado para dinamizar a conexão com as sensações de segurança e tranquilidade, sublimando as energias negativas e favorecendo a cordialidade e a compreensão do outro.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de Sódio Flavorizante, Sorbitol, Água. Buquê:Áurio – Macfadyena unguis-cati, Nigrum – Gladiolus dalenii, Alba – Catharantus roseus, Pétala igran – Spathiphyllum waliisi Vidiana – Gomphrena globosa. NÃO CONTÉM ÁLCOOL.",
  },
  "teen-floral-em-gotas-concentracao": {
    about:
      "Floral desenvolvido para acompanhar adolescentes em períodos que exigem atenção, organização mental e dedicação aos estudos. Sua proposta busca favorecer equilíbrio emocional, tranquilidade e uma relação mais organizada com atividades de aprendizado.",

    indication:
      "Indicado para adolescentes que apresentam dificuldade emocional de manter atenção em estudos ou tarefas e para os quais se deseja oferecer apoio floral à concentração e à organização.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

        ingredients:
      "3 ppm de essências florais líquidas. Buquê: Nivus – Rhododendron x simsii, Paltila – Tagetes patula, Felicitas – Cestrum nocturnum, Belladona – Plumbago capensis, Solaris – Celosia spectabilis, Rosa Nina – Matricaria chamomilla e Envil – Pennisetum setaceum. Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol e Água. NÃO CONTÉM ÁLCOOL.",
importantNote:
      "Este produto não é medicamento ou estimulante e não se destina ao tratamento de transtornos de atenção ou aprendizagem. Dificuldades persistentes devem ser avaliadas por profissionais qualificados.",
  },

  "teen-floral-em-gotas-teimosia": {
    about:
      "Descrição Teimosia: No momento que a criança decide se distanciar dos padrões infantis para se tornar um adolescente ela se depara com uma série de dúvidas e medos, já que a adolescência está intimamente ligada à transfor- mação da compreensão do desenvolvimento humano e também à transfor- mação da forma como ela enxerga o mundo, gerando a teimosia em ver as coisas ao seu modo. Assim, o buquê floral Teimosia visa motivação interior e o aprimoramento vibracional de amor para que a resistência à ideias e a padrões colocados diminua.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de sódio, Flavorizante, Sorbitol, Água. Buquê: Belladona – Plumbago apensis, Acalento – Acalypha reptens, Jolie – Cleorodendron thomsonae, Zanzibar – Dichorisandra thysiflora, Lítzia – Strelitzia reginae. NÃO CONTÉM ÁLCOOL.",
  },
  "teen-floral-em-gotas-organizacao": {
    about:
      "Floral desenvolvido para acompanhar adolescentes que apresentam dificuldade de organizar rotina, estudos, responsabilidades e prioridades. Sua proposta busca favorecer clareza, equilíbrio emocional, disciplina e maior capacidade de estruturar atividades do cotidiano.",

    indication:
      "Indicado para adolescentes que desejam trabalhar emocionalmente maior organização, disciplina e equilíbrio diante da rotina de estudos e outras responsabilidades.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não substitui estratégias práticas de organização, apoio familiar ou acompanhamento profissional quando necessário.",
  },

  "teen-floral-em-gotas-controle-alimentar": {
    about:
      "Descrição Na adolescência, é muito comum o jovem descontar a ansiedade na alimentação, provocando descontroles indesejáveis, tanto para o ganho quanto para a perda de peso. Dessa forma, esse buquê vem para harmonizar as energias, favorecendo o equilíbrio em seu nível mais profundo, favorecendo o auto controle e determinação em relação à escolha dos alimentos e a conduta alimentar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol, Água. Buquê:Pérola Azul – Cinnamomun comphora, Giaguanto – Flor do Guarujá – Turnera Ulmi Folia, Alamanda, Cathartica, Belladona – Plumbago capensis, Acalento – Acalypha reptans. NÃO CONTÉM ÁLCOOL.",
  },
  "teen-floral-em-gotas-mudancas": {
    about:
      "Descrição A fase adolescente é a típica fase de mudanças onde o adolescente se depara com o fato de não ser mais criança mas também não se sente preparado em todos os sentidos para o mundo adulto. As mudanças na adolescência tem que serem vista de forma cuidadosa e delicada para que haja a aceitação da fase que muitas vezes se torna traumática.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    ingredients:
      "3 ppm de essências florais líquidas Ácido Ascórbico, Benzoato de Sódio, Flavorizante, Sorbitol, Água. Buquê: Alamanda – cathartica, Vidiana – Gomphre na globosa, Régia – Caesalpinia pulcherrima, Sunaia – Pyracantha coccínea, lítzia – Strelit zia reginae, Coração Róseo – Lagestroemia indica. NÃO CONTÉM ÁLCOOL.",
  },
  "dose-unica-floral-dose-unica-ansiedade": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única ANSIEDADE é pensado para as sensações e reflexos emocionais ligados à ansiedade, para aqueles que se sentem tensos, que não se permitem os prazeres da vida, que não conseguem se desvincular dos afazeres, que se sentem ansiosos, aflitos, temerosos sem saber o porquê. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.” Dose única – ANSIEDADE – 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Genái – Ixora coccínea, Nivus – Rhododendron x simsii, Alba – Catharanthus roseus.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "dose-unica-floral-dose-unica-stress": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única STRESS busca revitalizar as energias emocionais e espirituais, com a proposta de leveza e coragem, e a conexão com os sentimentos de segurança e proteção natural de cada ser. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO. Dose única – STRESS- 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Régia – Caesalpinia pulcherrima, Zanqui – Ruta graveolens, Lúmina – Nerium oleander, Alba – Catharanthus roseus.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "dose-unica-floral-dose-unica-sono": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única SONO é pensado para as noites em que preocupação, medo e insegurança dificultam o descanso, buscando dinamizar no mais íntimo do ser as energias de paz e serenidade emocional. Este composto não é um calmante. Floral não é medicamento. Se o sono mudar de forma persistente, procure um médico.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.” Dose única – SONO- 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Mimosa – Fuchsia x hybida, Alba – Catharanthus roseus, Nivus – Rhododendron x simsii, Cosmos – Bidens sulphurea.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "dose-unica-floral-dose-unica-rescue-s-o-s": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única SOS RESCUE é pensado para os momentos difíceis do dia a dia, de forte impacto emocional. Floral não é medicamento e não substitui acompanhamento médico ou psicológico.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.” Dose única -SOS Resgate Rescue Retten Sauvatage Salvataggio- 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Pérola Azul – Cinnamomun comphora, Luz Lilás – Thunbergia grandiflora, Zanqui – Ruta graveolens, Tilândia – Coreopsis lanceolata, Violeta – Saintpaulia ionantha, Coração Róseo – Lagestroemia, Helicônia – Pachystachys lútea.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "dose-unica-floral-dose-unica-depressao": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única DEPRESSÃO é pensado para aqueles que se sentem tristes ou melancólicos e que desejam cultivar a alegria interior, buscando as energias de interesse pela vida, iniciativa, coragem, ânimo, motivação, fé e alegria. O Dose Única DEPRESSÃO não é um antidepressivo. Floral não é medicamento. Se a tristeza persistir, procure um médico ou psicólogo.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.” Dose Única – DEPRESSÃO- 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Violeta – Santpaulia ionantha, Gatheia – Antigonon leptopus, Tilândia – Coreopsis lanceolata, Luz-Lilás – Thunbergia grandiflora.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "dose-unica-floral-dose-unica-perda-de-peso": {
    about:
      "Descrição O DOSE ÚNICA foi criado para acompanhar sua terapia floral em momentos em que passamos por situações intensas. Em 7 ml, é um floral prático para levar na bolsa. O Dose Única REDUÇÃO DE PESO é pensado para a fase em que a pessoa busca equilíbrio na relação com a alimentação, buscando as energias sutis da alma ligadas a autocontrole e autodeterminação. Floral não é medicamento, não emagrece e não controla o apetite; para o peso e a alimentação, procure um médico ou nutricionista.",

    howToUse:
      "Contém álcool: o floral DOSE ÚNICA é conservado em brandy (bebida alcoólica). A indicação recomendada é de um frasco ao dia, de um a sete dias. Pode ser usado ao começar o uso contínuo dos florais ou em dias mais intensos da rotina. Caso queira repetir o uso deve-se observar um intervalo de sete dias para se iniciar nova série. “ESTE PRODUTO NÃO É UM MEDICAMENTO E NÃO SUBSTITUI OS MEDICAMENTOS ALOPÁTICOS. CONSULTE SEMPRE SEU MÉDICO.” Dose Única – REDUÇÃO DE PESO- 7 ml",

    ingredients:
      "3 ppm de essências florais líquidas. Conservado em Solução hidro alcóolica a 20 % de Brandy (Destilado Alcóolico de vinho, sacarose, caramelo natural). Contém Álcool. Buquê: Belladona- Plumbago capensis, Alba- Catharanthus roseus, Alegria- Russelia equisetiformis.",

    importantNote:
      "Este produto não é um medicamento e não substitui os medicamentos alopáticos. Consulte sempre seu médico.",
  },
  "virtudes-divinas-virtudes-divinas-compreensao": {
    about:
      "Descrição Compreender significa prender, agarrar, apoderar-se de algo, num todo, de maneira abrangente, pegar algo de algum lugar e prende-lo em si, apanhar para si um significado.A compreensão é a percepção do que se apresenta, virtude esta memorável nos dias de hoje, quando os seres humanos não se dão ao trabalho de parar um instante se quer para perceber as razões do outro.Compreensão é a chave para o sucesso do relacionamento humano.A humanidade está sedenta por compreensão, quem não quer ser compreendido?Para ser compreendido é preciso manifestar a compreensão!Esta essência estimula o poder da percepção e da compreensão, fazendo com o ser tome atitudes coerentes e baseadas no amor.",

    indication:
      "Indicada para adultos que desejam cultivar maior compreensão, abertura emocional e capacidade de considerar perspectivas diferentes das suas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Compreensão.",
  },

  "virtudes-divinas-virtudes-divinas-generosidade": {
    about:
      "Descrição Generosidade significa desprendimento, é a capacidade de proporcionar o bem ao próximo sem esperar nada em troca.Esta virtude é preciosa para a harmonia dos relacionamentos, pois aquele que a manifesta cultiva somente pensamentos puros e bondosos em relação ao outro, apenas deseja perceber o que o outro traz de bom em si, ou seja, suas qualidades.Esta essência atua no mais intimo do ser, sublimando a capacidade de percepção espiritual, fazendo com que apenas sentimentos de amor, respeito e generosidade aflore no coração do ser.",

    indication:
      "Indicada para adultos que desejam cultivar maior generosidade, disponibilidade emocional e abertura para compartilhar atenção, tempo e cuidado.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Generosidade.",
  },

  "virtudes-divinas-virtudes-divinas-pureza": {
    about:
      "Descrição Pureza é uma das qualidades originais do “EU”interior, sendo um poder que ilumina e protege. A ideia primordial desta virtude, é a pureza do coração, das intenções, dos pensamentos e da vida em sociedade.Pureza significa também a ausência de conflitos internos.O ser que manifesta esta virtude é naturalmente benevolente, traz consigo a capacidade de percepção correta, desapego e esbanja naturalidade no modo de ser, agir e pensar. Esta essência desperta nos ser a capacidade de se purificar nos micro corpos sultis e consequentemente trazer para o corpo físico e mental a plenitude desta virtude.",

    indication:
      "Indicada para adultos que desejam cultivar maior clareza, sinceridade interior e simplicidade na forma de perceber e conduzir suas escolhas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "A referência à Pureza é simbólica e emocional. Este produto não é medicamento e não possui finalidade de purificação física.",
  },

  "virtudes-divinas-virtudes-divinas-contentamento": {
    about:
      "Descrição Quem tem contentamento tem tudo!Nem tudo pode ser mudado em nossas vidas, mas o contentamento faz com que o ser aceite o imutável e fornece poder para enfrentar as adversidades, transformando o que parece ser um grande problema em apenas um pequeno obstáculo. O contentamento manifestado é pura alegria, fonte abundante de felicidade.Esta essência induz ao movimento contínuo do contentamento, este processo começa aos poucos, mas com um poder muito grande.Esta virtude inunda o ser da sensação de satisfação completa, como se nada fizesse falta, totalmente livre de desejos.",

    indication:
      "Indicada para adultos que desejam cultivar maior contentamento, satisfação interior e valorização das experiências e conquistas já presentes em sua vida.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico do Contentamento.",
  },

  "virtudes-divinas-virtudes-divinas-gentileza": {
    about:
      "Descrição Gentileza é a virtude que expressa amabilidade, delicadeza, suavidade, elegância e cortesia.Esta virtude é muito poderosa, pois ela pode derreter o mais gelado dos corações, pode desarmar o exército da inflexibilidade, curvar a barreira mais dura e violenta, tudo isso utilizando da suavidade no agir, pensar e falar.Quando agimos com gentileza estamos dando o real valor às pessoas que nos rodeiam, tendo consideração e respeitando a tudo que elas nos representam.Esta essência atua estimulando a capacidade de agir amorosamente, estimula o bom convívio e a integração, deixando com que o Universo o trate com o mesmo respeito e gentileza.",

    indication:
      "Indicada para adultos que desejam cultivar maior gentileza, delicadeza e cuidado na forma de agir e se relacionar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Gentileza.",
  },

  "virtudes-divinas-virtudes-divinas-coragem": {
    about:
      "Descrição Coragem é a habilidade de dominar e vencer o medo, é a confiança que temos nos momento de temor ou em situações difíceis.É com a razão que acessamos esta virtude, pois o oposto dela é o medo, esse é puramente emocional, então quando usamos a coerência manifestamos a coragem. A coragem nos permite acabar com as amarras que retardam a nossa jornada evolutiva, ela é a força positiva que nos impulsiona para frente.Esta energia estimula a habilidade de enfrentar o que nos impede de ir adiante, trás a sensação de autoconfiança e o relâmpago de agir racionalmente, deixando para traz os medos inconscientes e conscientes.",

    indication:
      "Indicada para adultos que desejam cultivar maior coragem, confiança e disposição emocional diante de desafios e decisões importantes.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não substitui acompanhamento profissional quando medo ou insegurança provocarem sofrimento significativo.",
  },

  "virtudes-divinas-virtudes-divinas-gratidao": {
    about:
      "Descrição Gratidão é o reconhecimento amoroso de algo que nos foi feito com amor, é a emoção que envolve um sentimento de puro agradecimento.Gratidão não é um “obrigado” de mentira, dito somente para se obter mais, isso não é virtude é vício.Essa virtude é mais facilmente manifestada quando o ato benefício for prestado de maneira benevolente e generosa, ou seja, quando a pessoa que prestou o auxílio o fez de coração, com amor, sem esperar nada em troca.A gratidão nada tem a dar, a não ser a alegria e o prazer de ter recebido o benefício, é o amor que nos foi doado incondicionalmente, retribuído com o mesmo amor.Essa essência estimula o amor incondicional, a humildade gerando alegria e vontade de compartilhar amor e felicidade.",

    indication:
      "Indicada para adultos que desejam cultivar maior gratidão, reconhecimento e valorização pelas experiências, relações e oportunidades presentes em sua trajetória.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Gratidão.",
  },

  "virtudes-divinas-virtudes-divinas-dedicacao": {
    about:
      "Descrição Dedicação é a devoção para com alguém ou alguma coisa, é a vontade extrema de desenvolver algo.Dedicação é a total doação do melhor de si, é um esforço construtivo em prol de algo que realmente importa, é dispor da atenção total.A força de vontade é a força motora da dedicação.Sem dedicação pouco se constrói e nada de mantém, seja, físico, ou mental, material ou sentimental.A virtude da dedicação é o caminho para o sucesso da vocação.Esta essência atua despertando o melhor do ser, aguça a vontade de desenvolver doando-se por inteiro, estimula a percepção do serviço em prol á vocação.",

    indication:
      "Indicada para adultos que desejam cultivar maior dedicação, constância e comprometimento com projetos, responsabilidades e objetivos pessoais.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não promete aumento de produtividade ou desempenho. Sua proposta está relacionada ao equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-honestidade": {
    about:
      "Descrição Honestidade significa atuar na verdade, sem a pretensão ou o habito de mentir, enganar, levar vantagem, fraudar.A honestidade trás a paz, o conforto, contentamento e a sensação de tranqüilidade, tanto para o honesto quanto para os que o cercam.O indivíduo que manifesta a honestidade não sofre de conflitos mentais, culpa, remorso ou outros sentimentos negativos relacionados às suas ações.Essa é uma virtude recompensadora por si só, pois tudo que é adquirido na base da mentira dura pouco e não proporciona frutos, o contrário é verdadeiro, não só por proporcionar abundancia e sucesso mais também pela total paz de espírito.Essa essência traz ao ser uma percepção maior da verdadeira missão, atua proporcionando uma abertura espiritual que desenvolve a aptidão para a verdade em sua mais profunda forma, transformando todo e qualquer ato em manifestação de honestidade.",

    indication:
      "Indicada para adultos que desejam cultivar maior honestidade, autenticidade e coerência em suas escolhas e relações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Honestidade.",
  },

  "virtudes-divinas-virtudes-divinas-desapego": {
    about:
      "Descrição Quando falamos em desapego, não estamos falando em desamor, desinteresse e indiferença, mas sim em saber dividir e compartilhar.O desapego anda de mãos dadas com o amor incondicional, pois quem ama deixa livre.Aqui falamos em desprendimento, em não deixar o ego ditar as regras, mais sim o amor.O desapego quando manifestado permite a total visão de todos os ângulos de um acontecimento.Esta essência permite a manifestação da virtude do desapego em sua totalidade, inclusive o desapego do corpo físico, tomando assim a consciência da alma, a nossa verdadeira morada.Induz a sensação de paz e plenitude inabalável, capacidade de amar de forma plena.",

    indication:
      "Indicada para adultos que desejam trabalhar emocionalmente maior desapego de situações, objetos, expectativas ou relações que já não contribuem para seu momento atual.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Desapego não significa indiferença ou abandono de responsabilidades. Este produto não é medicamento e sua proposta é de equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-humildade": {
    about:
      "Descrição Humildade é a virtude daqueles que não tem a necessidade de serem superiores ás outras pessoas, significa modéstia, simplicidade e ausência de vaidades.Através desta virtude podemos ser transparentes no que diz respeito a nossa verdadeira essências, podemos deixar a vista nossas fraquezas e bloqueios, sem sinal de subserviência, mais sim, utilizando apenas da verdade.È fazer o bem sem ter a necessidade de dizer a própria autoria.A necessidade de auto-afirmação torna o ser arrogante e infeliz.Essa virtude é muito mais percebida na vida prática, nas ações do que na teoria, nos livros e nas palavras.Essa essência desperta no ser a auto-suficiência, a auto-estima, fortalecendo assim a personalidade do indivíduo que manifestará a verdadeira virtude da humildade.",

    indication:
      "Indicada para adultos que desejam cultivar maior humildade, abertura ao aprendizado e capacidade de reconhecer diferentes perspectivas e contribuições.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Humildade não significa submissão ou diminuição do próprio valor. Este produto não é medicamento e sua proposta está ligada ao equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-respeito": {
    about:
      "Descrição Respeito denota um sentimento de estima e consideraÃ§Ã£o em relaÃ§Ã£o Ã¡ uma pessoa ou circunstÃ¢ncia.Auto respeito significa permanecer instÃ¡vel num estÃ¡gio elevado, quando o ser manifesta respeito, torna-se naturalmente respeitÃ¡vel.Para o desenvolvimento dessa virtude Ã© necessÃ¡rio a prÃ¡tica da humildade, para ser completamente humilde Ã© preciso o exercÃ­cio do auto respeito.Uma virtude depende fundamentalmente da outra.Essa essÃªncia facilita a capacidade de aceitar correÃ§Ã£o e aprender rapidamente, removendo a necessidade de provar alguma coisa.",

    indication:
      "Indicada para adultos que desejam cultivar maior respeito, consideração e equilíbrio nas relações e na convivência com diferenças.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico do Respeito.",
  },

  /*
   * ========================================================
   * VIRTUDES DIVINAS
   * LOTE 1
   * ========================================================
   */

  "virtudes-divinas-virtudes-divinas-amor": {
    about:
      "Descrição Amor incondicional significa amor absoluto, integral, irrestrito, total, sem condições para existir.O amor incondicional está livre do apego e da chantagem emocional, ele simplesmente existe e se faz sentir independentemente das circunstâncias.Esta essência desperta no mais íntimo e profundo do ser, na alma, a virtude divina de Amar, que é inerente ao ser, mas que nem sempre é manifestado.Ame e seja amado a cada segundo de sua existência, pois é o amor que eleva o caráter humano.Manifeste o amor que está dentro de você, é simples, apenas Ame!",

    indication:
      "Indicada para adultos que desejam cultivar emocionalmente maior abertura para o amor, o afeto, o acolhimento e vínculos mais harmoniosos.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da virtude do Amor.",
  },

  "virtudes-divinas-virtudes-divinas-docura": {
    about:
      "Descrição Ser doce significa ser suave, calmo, se comunicar de maneira magnética demonstrando respeito pela paz interior alheia.As pessoas naturalmente doces são ouvidas com prazer, elas tem o poder de aproximar as pessoas, uma força que atrai.Uma personalidade que manifesta naturalmente a virtude da doçura, por si só neutraliza qualquer energia de baixa freqüência, como raiva, ódio e inveja.Esta essência estimula o bom humor, a suavidade, a leveza e a gentileza, fazendo com que o ser desperte a doçura natural da alma.",

    indication:
      "Indicada para adultos que desejam cultivar maior suavidade, delicadeza e acolhimento em suas atitudes e relações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da virtude da Doçura.",
  },

  "virtudes-divinas-virtudes-divinas-limpeza": {
    about:
      "Descrição Quando falamos na virtude da limpeza, nos referimos, além do ato de retirar impurezas de nosso corpo, como também á prática de limpeza espiritual e mental.Limpeza significa auto respeito, tanto físico quanto mental e espiritual. Quando cultivamos uma mente limpa, deixamos livre o canal de comunicação com o Universo e com nosso Eu interior.Esta virtude estimula o sentido da audição interna, que resulta em auto conhecimento, felicidade e paz profunda.A limpeza é necessária a vida, pois protege de contaminações e infecções em todos os níveis.Essa essência induz a limpeza em todos os aspectos, inclusive emocional.",

    indication:
      "Indicada para adultos que desejam trabalhar emocionalmente uma sensação de renovação, leveza e maior clareza interior.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "A referência à limpeza é simbólica e emocional. Este produto não possui ação de desintoxicação física e não é medicamento.",
  },

  "virtudes-divinas-virtudes-divinas-autoconfianca": {
    about:
      "Descrição Confiar em si próprio induz ao outro a confiar em você.Aquele que confia em si inspira confiança, que evidentemente resulta em relacionamentos duradouros de bases sólidas. A autoconfiança se manifesta quando aceitamos o que somos, sem resenhas, aceitando nossas limitações, mas compreendendo todo nosso potencial, livre de arrogância.Essência floral que desperta no ser a virtude da Autoconfiança, virtude esta muito importante na vida do ser humano, pois a manifestação da mesma promove o sucesso e a realização pessoal.É importante lembrar que autoconfiança não significa imprudência, mas sim, segurança na forma de pensar e agir.",

    indication:
      "Indicada para adultos que desejam cultivar maior confiança em si mesmos e em sua capacidade de agir, decidir e enfrentar desafios.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não substitui acompanhamento psicológico quando insegurança ou baixa autoestima provocarem sofrimento significativo.",
  },

  "virtudes-divinas-virtudes-divinas-espontaneidade": {
    about:
      "Essência floral da linha Virtudes Divinas desenvolvida para trabalhar simbolicamente a virtude da Espontaneidade. Sua proposta busca favorecer naturalidade, autenticidade e maior liberdade emocional para expressar ideias, sentimentos e características pessoais.",

    indication:
      "Indicada para adultos que desejam cultivar maior naturalidade, autenticidade e liberdade em sua forma de se expressar.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Espontaneidade.",
  },

  "virtudes-divinas-virtudes-divinas-benevolencia": {
    about:
      "Descrição É a virtude de fazer o bem!Ser Benevolente é permitir-se pensar, falar, agir unicamente motivado pelo Bem, sendo assim, sentimentos destrutivos como inveja, ódio, raiva, não fazem parte do campo emocional deste ser.Quando despertada é extremamente gratificante, visto que quando doamos benevolência a recebemos em troca.Para manifestá-la é necessário um certo desprendimento recompensador, é indispensável abdicar de sentimentos como inimizades, invejas, etc.Esta essência floral desperta no ser a natureza adormecida da alma a “pureza” e o desejo de praticar o bem em toda plenitude.Induz ao contentamento interno que contribui para manifestação desta virtude.",

    indication:
      "Indicada para adultos que desejam cultivar maior boa vontade, compreensão e disposição benevolente diante de outras pessoas e situações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Benevolência.",
  },

  "virtudes-divinas-virtudes-divinas-estabilidade": {
    about:
      "Descrição Ser estável é ser constante e imutável naquilo que obtemos sucesso, evitando qualquer tipo de flutuação.Para acessar esta virtude devemos primeiramente construir o momento atual em alicerces sólidos, pois tudo que tem base sólida perdura.Tendo a base firme, baseada na verdade e na integridade, temos a autoconfiança que por conseqüência inspira confiança.Mas o segredo da estabilidade é o “manter”, é ser flexível a ponto de resistir a fortes influências e permanecer firme.Esta essência induz o ser á adaptabilidade que é imprescindível para quem almeja alcançar a estabilidade, induz ao equilíbrio e a segurança emocional.",

    indication:
      "Indicada para adultos que desejam cultivar maior estabilidade emocional, constância e sensação de firmeza interior.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não substitui acompanhamento profissional diante de alterações emocionais intensas ou persistentes.",
  },

  "virtudes-divinas-virtudes-divinas-perdao": {
    about:
      "Descrição Perdão é a virtude de sublimar mental ou espiritualmente os sentimentos de mágoa, ressentimento ou raiva contra alguém.Perdão é concedido sem expectativa de compensação. É o total esquecimento dos sentimentos negativos em relação à pessoa perdoada, vem do fundo do coração com muita sinceridade e nada de orgulho.Esta essência atua nos níveis sultis do campo emocional trazendo a tona sentimentos de amor e compaixão, disponibilizando de nobres sentimentos para com o próximo, resgatando o que há de belo no ser humano e perdoando os desvios e limitações, com amor e compreensão.",

    indication:
      "Indicada para adultos que desejam trabalhar emocionalmente maior capacidade de perdoar, compreender e seguir adiante diante de mágoas ou ressentimentos.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "O cultivo do perdão não significa aceitar abusos, violência ou desrespeito. Este produto não é medicamento e não substitui acompanhamento psicológico quando necessário.",
  },

  "virtudes-divinas-virtudes-divinas-compaixao": {
    about:
      "Descrição Compaixão do latim compassione, palavra que indica a percepção e a compreensão do estado emocional de outra pessoa, com o intuito de amenizar o sofrimento alheio, bem como manifestar o desejo de ajudar.Ter compaixão representa não ter nenhum tipo de julgamento quanto à situação, é estar ao lado da pessoa com um único intuito, o de ajudar, ou seja, proporcionar alívio ao sofrimento, incondicionalmente de coração aberto.A compaixão difere-se da piedade, por estar relacionada ao amor, enquanto que a piedade sugestiona o sofrimento.Para manifestar a compaixão é necessário sair do comodismo, deixar de ser indiferente diante das situações do mundo.Esta essência desperta no ser o sentimento de condolência, induz a uma visão mais ampla do verdadeiro sentido da vida e ao desejo incondicional de aliviar o sofrimento alheio, gerando a ação, que pode ser até mesmo um simples sorriso.",

    indication:
      "Indicada para adultos que desejam cultivar maior empatia, sensibilidade e compreensão diante das próprias dificuldades e das experiências de outras pessoas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Compaixão.",
  },

  "virtudes-divinas-virtudes-divinas-flexibilidade": {
    about:
      "Descrição Flexibilidade é capacidade de mover-se estando solidamente ancorado ao chão, quando não há flexibilidade, existe então o risco de rompimento brusco.Ser flexível é adaptar-se as circunstancias, desempenhar várias modalidades no decorrer da vida progredindo harmoniosamente.O ser que manifesta esta virtude tem o poder de utilizar todo o seu potencial de maneira sabia para a conquista de seus objetivos.Esta essência estimula a capacidade de mudar, permitindo ao ser desempenhar o papel que o momento exigir, traz agilidade e pensamento rápido.",

    indication:
      "Indicada para adultos que desejam cultivar maior flexibilidade emocional, abertura e capacidade de adaptação diante de situações, opiniões e mudanças.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Flexibilidade.",
  },

  "virtudes-divinas-virtudes-divinas-paciencia": {
    about:
      "Descrição Paciência significa manter o equilíbrio emocional, sem perder a calma.Ser paciente é ter polidez, é ser educado e respeitoso.A paciência anda de mãos dadas com a tolerância, pois ambas sugerem a capacidade de suportar incômodos e dificuldades de qualquer natureza, de modo que, quem manifesta esta virtude é naturalmente tolerante.Esta essência estimula a capacidade de ouvir com calma, com atenção, sem pressa, impulsiona a capacidade de se libertar da ansiedade.Esta virtude é naturalmente recompensadora, pois tudo vem àquele que cultiva e manifesta a paciência.",

    indication:
      "Indicada para adultos que desejam cultivar maior paciência, serenidade e capacidade de respeitar o tempo das situações e das pessoas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Paciência.",
  },

  "virtudes-divinas-virtudes-divinas-prudencia": {
    about:
      "Descrição Prudência significa sabedoria, conhecimento e sagacidade.O ser que manifesta a virtude da prudência é naturalmente cauteloso, não corre riscos desnecessários, no entanto a cautela demasiada pode denotar covardia, fica evidente que existe uma linha tênue que separa a prudência da covardia.Esta essência floral estimula o equilíbrio, disponibilizando assim a exata proporção para que o ser manifeste a virtude da prudência, tendo cautela na medida certa, sem deixar de agir com espontaneidade e leveza.",

    indication:
      "Indicada para adultos que desejam cultivar maior ponderação, reflexão e prudência diante de escolhas, decisões e situações do cotidiano.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Prudência.",
  },

  "virtudes-divinas-virtudes-divinas-responsabilidade": {
    about:
      "Descrição Responsabilidade é a obrigação de responder pelas próprias ações.Os motivos das ações de um ser responsável faz sentido, sobre tudo porque a razão se dá por sentimentos e intenções de coerência e bem maior.Ser responsável significa ter a autonomia de agir livremente e mesmo assim fazer o que é certo, digno e honesto.Essa essência ativa a vontade de ser responsável, trazendo do mais profundo do ser atributos para a manifestação da virtude, inibe a descaço, o egoísmo e demais pensamentos e vícios da personalidade irresponsável.",

    indication:
      "Indicada para adultos que desejam cultivar maior responsabilidade, comprometimento e consciência diante de suas escolhas, tarefas e relações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Responsabilidade.",
  },

  "virtudes-divinas-virtudes-divinas-sabedoria": {
    about:
      "Descrição Sabedoria é a virtude de agir de maneira acertada, ser sábio é utilizar o conhecimento em prol à felicidade, controlar os impulsos e reações, diminuindo a margem de erro.Para manifestar esta virtude é necessário cultivar a atitude de observador do mundo, deter todo conhecimento possível como se a vida fosse uma sala de aula.Esta essência atua no ser disponibilizando, facilitando a absorção das informações relevantes para tornar-se maduro, preciso e sábio.",

    indication:
      "Indicada para adultos que desejam cultivar maior reflexão, maturidade e capacidade de aprender com as experiências vividas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Sabedoria.",
  },

  "virtudes-divinas-virtudes-divinas-serenidade": {
    about:
      "Descrição Serenidade significa tranqüilidade, suavidade e calma.Quando o ser manifesta esta virtude, ele manifesta paz interior, serenidade do espírito, tesouro inestimável, cobiçado por toda a humanidade em toda a existência.Esta essência atua trazendo ao ser a sensação de tranqüilidade e paz, facilita a eliminação de coisas que podem perturbar a paz interior, sob a forma de pensamentos ou emoções negativas.",

    indication:
      "Indicada para adultos que desejam cultivar maior serenidade, tranquilidade e equilíbrio emocional.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não substitui acompanhamento médico ou psicológico quando houver sofrimento emocional intenso ou persistente.",
  },

  "virtudes-divinas-virtudes-divinas-determinacao": {
    about:
      "Descrição Determinação é o ato de permanecer firme diante de um objetivo, é não se deixar abater pela frustração e a desistência.É a ação contínua atrás do que se propôs inicialmente, capacitando o indivíduo a progredir.Haja o que houver, aconteça o que acontecer se houver determinação, de certo haverá vitória.Esta virtude transmuta a inércia, transforma e recria o futuro.Esta essência floral dá força á alma, trás autoconfiança, perseverança e firmeza.Aquele que manifesta forte determinação fará a diferença na história de sua existência.",

    indication:
      "Indicada para adultos que desejam cultivar maior determinação, constância e firmeza diante de metas, decisões e desafios.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não promete aumento de desempenho ou produtividade. Sua proposta está ligada ao equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-justica": {
    about:
      "Descrição Justiça significa o respeito ao que é de direto do outro. É a predisposição de em dar aos outros, o que lhes é devido, tendo sempre a firme vontade de ser justo.Quando esta virtude não é manifestada em determinada situação, o indivíduo por conseqüência tira do outro algo que não é seu, lesa o direito do outro, prejudica a pessoa injustiçada.Percebe-se então, que a manifestação da justiça é muito importante, pois ultrapassa o limite alheio. Tanto, que a sociedade é organizada dentro dessa virtude em busca da legalidade e igualdade, que infelizmente encontra-se bastante corrompida! Essa essência trás a tona no ser humano o verdadeiro sentido da virtude em questão, fazendo com que seja despertado o dom divino de ser justo naturalmente, por instinto.",

    indication:
      "Indicada para adultos que desejam cultivar maior senso de justiça, equilíbrio e clareza na avaliação de situações e relações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Justiça.",
  },

  "virtudes-divinas-virtudes-divinas-simplicidade": {
    about:
      "Descrição Simplicidade significa a ausência de artifícios, extravagâncias ou excessos, sejam de ordem social, material ou psicológica.Simplicidade é sinônimo de naturalidade, o ser que manifesta esta virtude tem a qualidade de pensar, falar e agir igual, harmonicamente.Simplicidade transmite energias vibracionais de pureza, ser simples é ser livre de pretensões e malícias.Esta essência atua despertando o estado da alma naturalmente simples inibe as complicações do corpo e da mente, proporcionando a economia de palavras e ações desnecessárias.",

    indication:
      "Indicada para adultos que desejam cultivar maior simplicidade, leveza e clareza na forma de viver e tomar decisões.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Simplicidade.",
  },

  "virtudes-divinas-virtudes-divinas-discernimento": {
    about:
      "Descrição Discernimento é a capacidade de distinguir, escolher, tomar decisões sábias.É manifestar o bom senso, é não ter pressa de pensar, saber avaliar as coisas baseando-se no conhecimento e no entendimento, sem se deixar levar apenas pela própria ótica. O discernimento depende fundamentalmente da observação, do examinar minucioso e profundo de todos os ângulos e perspectivas, para então chegar a uma conclusão, sem pressa, sem ansiedade, com calma e sabedoria.Esta essência induz o ser à percepção espiritual, a luz e clareza de pensamento, proporcionando o acesso à sabedoria interna que norteia a direção da existência.",

    indication:
      "Indicada para adultos que desejam cultivar maior discernimento, clareza e capacidade de avaliar situações com equilíbrio.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico do Discernimento.",
  },

  "virtudes-divinas-virtudes-divinas-lealdade": {
    about:
      "Descrição É a virtude de ser leal, fiel, honesto e franco com o outro.O ser que manifesta a lealdade cultiva muitos amigos, pois manifesta afeição, respeito e integridade aos sentimentos e emoções daquele a quem inspirou confiança.Essa essência atua no mais profundo do ser estimulando o amor e o respeito para com os seres que o cercam, disponibiliza de recursos para manifestar e inspirar a confiança que é demonstrada na lealdade, integridade e fidelidade.",

    indication:
      "Indicada para adultos que desejam cultivar maior lealdade, coerência e compromisso em suas relações e escolhas.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Lealdade.",
  },

  "virtudes-divinas-virtudes-divinas-tolerancia": {
    about:
      "Descrição Tolerância é a aceitação diante de um elemento contrário.Ser tolerante significar ter auto controle e auto domínio para permanecer em harmonia diante de situações tensas e relações sociais.O desenvolvimento desta virtudes depende fundamentalmente do convívio social, pois não há ser que possa desenvolver esta virtude sem ter que vivenciar relações humanas contrárias as suas vontades.Esta é a virtude das relações sociais, emocionais, familiares, amorosas, etc.Esta essência atua estimulando a capacidade de integração e harmonização das relações sociais em todos os contextos.",

    indication:
      "Indicada para adultos que desejam cultivar maior tolerância, paciência e compreensão diante de pessoas e situações diferentes.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Tolerância não significa aceitar abusos ou desrespeito. Este produto não é medicamento e sua proposta está ligada ao equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-disciplina": {
    about:
      "Descrição Disciplina significa instruir, educar, treinar, é uma idéia de conduta ordenada.Sem esta virtude muito se começa, mas pouco se termina. A disciplina traz resultados futuros é o plantar para ter boa colheita.É a partir desta virtude que conseguimos transmutar velhos hábitos, condutas e tendências, fazendo com que muitos aspectos de nossas vidas mudem para melhor.A disciplina anda de mãos dadas com a força de vontade e determinação.Esta essência induz o auto treinamento que corrige o caráter moral, estimula o entusiasmo por realizar metas realistas e progressivas que resultam em realizações, felicidade e sucesso.",

    indication:
      "Indicada para adultos que desejam cultivar maior disciplina, organização e constância em suas atividades e compromissos.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento e não promete aumento de desempenho. Sua proposta está relacionada ao equilíbrio emocional.",
  },

  "virtudes-divinas-virtudes-divinas-leveza": {
    about:
      "Descrição Manifestar a virtude da leveza significa ser livre do peso da opressão. È estar leve a ponto de poder experimentar a consciência elevada.Esta virtude proporciona ao ser uma maior facilidade em transmutar o peso das obrigações maçantes, dos obstáculos e dos problemas, permanecendo tranqüilo, livre e leve.Esta energia floral atua dinamizando as qualidades elevadas da alma, trazendo a tona uma maior percepção e a sensação de leveza do ser, traz flexibilidade, agilidade, liberdade, perspicácia, e clareza.",

    indication:
      "Indicada para adultos que desejam cultivar maior leveza, flexibilidade e uma forma mais tranquila de lidar com as experiências do cotidiano.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Leveza.",
  },

  "virtudes-divinas-virtudes-divinas-verdade": {
    about:
      "Descrição Verdade significa exatidão, realidade, aquilo que não se pode contestar.Esta virtude exprime por si só, sinceridade e caráter na palavras e ações, ser verdadeiro é ser fiel com o outro e principalmente consigo mesmo, falado e agindo em plena harmonia.Esta essência atua disponibilizando de recursos internos para a obtenção da mais profunda reflexão, buscando o conhecimento preciso do intelecto para que os pensamentos e emoções se baseiem apenas na verdade.",

    indication:
      "Indicada para adultos que desejam cultivar maior autenticidade, clareza e coerência consigo mesmos e em suas relações.",

    howToUse:
      "Tomar 4 gotas três vezes ao dia. O uso pode ser sublingual ou diluído em água, se desejar atenuar o gosto.",

    importantNote:
      "Este produto não é medicamento. Sua proposta está relacionada ao equilíbrio emocional e ao cultivo simbólico da Verdade.",
  },

  /*
   * ========================================================
   * COSMETICOS HUMANOS
   * LOTE 1
   * ========================================================
   */

  "cosmeticos-shampoo-uso-diario": {
    about:
      "Descrição O Shampoo Uso Diário contém Bioex Capilar que é um complexo vegetal para auxiliar no tratamento cosmético capilar. Possui silicone que age na parte externa do fio protegendo os cabelos e intensificando o seu brilho e ativos para fortificar os cabelos, deixando os fios com aparência saudável. Formulado com Bioex Capilar que é um complexo vegetal obtido dos seguintes extratos, Gema de Ovo, Germe de Trigo, Pfaa, Urtiga, Arnica, Polen, Capsicum e Quina. Sua composição reúne substâncias que ajudam na sintese da queratina e suavizantes, que melhoram a textura e brilho dos cabelos. Tudo isso aliado às essências florais Bio Florais Granata e Virtus, fazem do Shampoo Cabelos Uso Diário Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Aplique o Shampoo Cabelos Uso Diário Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Uso Díarios Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3,Cinchona Calisaya Extract, Capsicum Annuum Fruit Montana Flower Extract, Urtica Dioica Extract, Pfaa Paniculata Root Extract, Luteum Ovi Powder, Triticum Vulgare Germ Extract Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-uso-diario": {
    about:
      "Condicionador desenvolvido para complementar a rotina diária de cuidados capilares, ajudando a desembaraçar, amaciar e melhorar a aparência dos fios após a lavagem.",

    indication:
      "Indicado para uso frequente após o Shampoo Uso Diário Bio Florais, favorecendo maciez, condicionamento e facilidade ao pentear.",

    howToUse:
      "Após lavar os cabelos, aplicar o condicionador por toda a extensão dos fios, massageando suavemente. Deixar agir conforme a orientação da embalagem e enxaguar bem.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. A composição técnica completa deve seguir a rotulagem oficial do produto.",
  },

  "cosmeticos-shampoo-cabelos-claros": {
    about:
      "Descrição : O Shampoo Cabelos Claros contém Bioex Cor Camomila que é um complexo vegetal derivado da extração aquosa da Flor da Camomila que possui fitopigmentos que ajudam realçar o brilho dos cabelos claros. Formulado com Camomila que possui propriedades suavizantes e auxilia na manutenção do tom claro dos fios. O principal responsável por esta ação é a apigenina, flavonóide que complexa-se com metabólicos naturais. Tudo isso aliado às essências florais Bio Florais Solaris e Virtus, fazem do Shampoo Cabelos Claros Bio Florais a melhor opção para os cabelos claros.",

    howToUse:
      "Aplique o Shampoo Cabelos Claros Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Claros Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3,Chamomilla Recutita Flower Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-claros": {
    about:
      "Descrição O Condicionador Cabelos Claros contém Bioex Cor Camomila que é um complexo vegetal derivado da extração aquosa da Flor da Camomila que possui fitopigmentos que ajudam realçar o brilho dos cabelos claros. Formulado com Camomila que possui propriedades suavizantes e auxilia na manutenção do tom claro dos fios. O principal responsável por esta ação é a apigenina, flavonóide que complexa-se com metabólicos naturais. Tudo isso aliado às essências florais Bio Florais Solaris e Virtus, fazem do Condicionador Cabelos Claros Bio Florais a melhor opção para os cabelos claros.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Claros, aplique o Condicionador Cabelos Claros Bio Florais por toda a extens]ao dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin, Chamomilla Recutita Flower Extract, Parfum (Fragrance), Citric Acid.",
  },
  "cosmeticos-shampoo-cabelos-cacheados": {
    about:
      "Descrição O Shampoo Cabelos Cacheados contém Bioex Citrus Complex que é um complexo formulado a partir do Kiwi e do Limão cujos ativos principais foram especialmente veiculados para se obter um efeito sinérgico na limpeza e condicionamento dos cabelos cacheados. Possui silicone que age na parte externa do fio protegendo os cabelos e intensificando o seu brilho. Confere ação hidratante, amaciante e modela os fios. Formulado com Kiwi que contém sais minerais, vitaminas, mucilagem, ácidos orgânicos, carboidratos e proteínas. Limão, que contém ácidos graxos, citratos de potássio e cálcio, sacarose, pectina. Esta associação que possui citroflavonoides e óleo essencial com propriedades antioxidantes, proporciona ação, hidratante, e amaciante. Tudo isso aliado às essências florais Bio Florais Virtus e Alamanda, fazem do Shampoo Cabelos Cacheados Bio Florais a melhor opção para cabelos cacheados.",

    howToUse:
      "Aplique o Shampoo Cabelos Cacheados Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Cacheados Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3, Actinidia Chinensis Fruit Extract, Citrus Medica Limonum Fruit Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-cacheados": {
    about:
      "Descrição O Condicionador Cabelos Cacheados contém Bioex Citrus Complex que é um complexo formulado a partir do Kiwi e do Limão cujos ativos principais foram especialmente veiculados para se obter um efeito sinérgico no condicionamento dos cabelos cacheados. Possui silicone que age na parte externa do fio protegendo os cabelos e intensificando o seu brilho. Confere ação hidratante, amaciante e modela os fios. Formulado com Kiwi que contém sais minerais, vitaminas, mucilagem, ácidos orgânicos, carboidratos e proteínas. Limão, que contém ácidos graxos, citratos de potássio e cálcio, sacarose, pectina. Esta associação que possui citroflavonoides e óleo essencial com propriedades antioxidantes, proporciona ação, hidratante, condicionadora e amaciante. Tudo isso aliado às essências florais Bio Florais Virtus e Alamanda, fazem do Condicionador Cabelos Cacheados Bio Florais a melhor opção para cabelos cacheados.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Cacheados, aplique o Condicionador Cabelos Cacheados Bio Florais por toda a extensão dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin, Actinidia Chinensis Fruit Extract, Citrus Medica Limonum Fruit Extract, Parfum (Fragance), Clitric Acid.",
  },
  "cosmeticos-shampoo-cabelos-danificados": {
    about:
      "Descrição O Shampoo Cabelos Danificados contém Bioex Cerais que é uma associação de proteínas hidrolisadas de cereais com Extrato de Aveia. Proporciona maciez, brilho e textura agradável aos cabelos. Possui silicone que reveste a parte externa do fio protegendo e intensificando o brilho do cabelo. Formulado com Proteína de Trigo Hidrolisada, Proteína de Soja Hidrolisada e Extrato de Aveia. Os cabelos são formados a partir de aminoácidos, que formam os peptídeos e por fim a queratina, constituinte principal dos cabelos. A associação das proteínas hidrolizadas do Trigo e Soja e Extrato de Aveia contribui para a redução dos efeitos de ressecamento provocados por agentes de limpeza, coloração, descoloração e alisamento dos fios do cabelo. O uso do Shampoo Cabelos Danificados Bio Florais proporciona maciez, brilho e textura agradável aos cabelos. Tudo isso aliado às essências florais Bio Florais Bella e Sunaia, fazem do Shampoo Cabelos Danificados Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Aplique o Shampoo Cabelos Danificados Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Danificados Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3,Hydrolyzed Soy Protein, Avena Sativa Meal Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-danificados": {
    about:
      "Descrição O Condicionador Cabelos Danificados contém Bioex Cerais que é uma associação de proteínas hidrolisadas de cereais com Extrato de Aveia. Proporciona maciez, brilho e textura agradável aos cabelos. Possui silicone que reveste a parte externa do fio protegendo e intensificando o brilho do cabelo. Formulado com Proteína de Trigo Hidrolisada, Proteína de Soja Hidrolisada e Extrato de Aveia. Os cabelos são formados a partir de aminoácidos, que formam os peptídeos e por fim a queratina, constituinte principal dos cabelos. A associação das proteínas hidrolizadas do Trigo e Soja e Extrato de Aveia contribui para a redução dos efeitos de ressecamento provocados por agentes de limpeza, coloração, descoloração e alisamento dos fios do cabelo. O uso do Condicionador Cabelos Danificados Bio Florais proporciona maciez, brilho e textura agradável aos cabelos. Tudo isso aliado às essências florais Bio Florais Bella e Sunaia, fazem do Condicionador Cabelos Danificados Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Danificados, aplique o Condicionador Cabelos Danificados Bio Florais por toda a extensão dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin, Hydrolzed Wheat Protein, Hydrolyzed Soy Protein, Avena Sativa Meal Extract, Parfum (Fragrance), Citric Acid.",
  },
  "cosmeticos-shampoo-cabelos-normais": {
    about:
      "Descrição O Shampoo Cabelos Normais contém Bioex Cabelos Normais que é um complexo que reúne os princípios ativos de 7 plantas, cuidadosamente selecionadas para auxiliar a manutenção de maleabilidade, brilho e volume dos cabelos normais. Formulado com Aloe Vera, que é um hidratante natural, reveste os fios do cabelo. A combinação de Acerola e Pfaffa auxilia na nutrição da matriz capilar, favorece a hidratação e aumenta a maciez dos cabelos. A Aveia que apresenta propriedade nutritiva e hidratante, suaviza e amacia os cabelos. Macela e Germe de Trigo, suavizam, hidratam e auxiliam na restauração dos cabelos. Ginkgo Biloba ajuda a fortalecer os fios na fase de crescimento. Tudo isso aliado às essências florais Bio Florais Púrpura, Amarilla e Lenae, fazem do Shampoo Cabelos Normais Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Aplique o Shampoo Cabelos Normais Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Normais Bio Florais.",

    ingredients:
      "Aqua(Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragance) Divinylimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3, Hydroxyethyl Urea, Bambusa Vulgaris Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-normais": {
    about:
      "Condicionador desenvolvido para manter cabelos normais macios, condicionados e fáceis de pentear, complementando a rotina de limpeza e cuidado dos fios.",

    indication:
      "Indicado para cabelos normais, especialmente após o uso do Shampoo Cabelos Normais Bio Florais.",

    howToUse:
      "Após lavar os cabelos, aplicar por toda a extensão dos fios, massagear suavemente, deixar agir conforme a orientação da embalagem e enxaguar bem.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. A composição técnica completa deve seguir a rotulagem oficial do produto.",
  },

  "cosmeticos-shampoo-cabelos-oleosos": {
    about:
      "Descrição O Shampoo Cabelos Oleosos contém Bioex Cabelos Oleosos que é um complexo obtido de plantas. Seus ativos principais foram especialmente veiculados para obter-se um efeito sinérgico na limpeza no condicionamento de cabelos oleosos. Possui silicone que age na parte externa do fio protegendo os cabelos e conferindo um brilho saudável. A Associação de ativos de origem vegetal ajuda previnir e reduzir a oleosidade excessiva do couro cabeludo. Formulado com Aquilea que possui propriedade adstringente. Casca do Juá que tem propriedade tensoativa. Sálvia conhecida por suas propriedades antioxidante e adstringente. Menta com a propriedade refrescante. Alecrim e Quilaia. Tudo isso aliado às essências florais Bio Florais Mabella, Amarila e Lenae, fazem do Shampoo Cabelos Oleosos Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Aplique o Shampoo Cabelos Oleosos Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Oleosos Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3, Achillea Millefolium Extract, Zizyphus Joazeiro Bark Extract, Citrus Medica Limonum Fruit Extract, Mentha Arvensis Leaf Extract, Rosmarinus Offcinalis Leaf Extract, Quillaja Saponaria Bark Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-oleosos": {
    about:
      "Descrição O Condicionador Cabelos Oleosos contém Bioex Cabelos Oleosos que é um complexo obtido de plantas. Seus ativos principais foram especialmente veiculados para obter-se um efeito sinérgico no condicionamento de cabelos oleosos. Possui silicone que age na parte externa do fio protegendo os cabelos e conferindo um brilho saudável. A Associação de ativos de origem vegetal ajuda prevenir e reduzir a oleosidade excessiva do couro cabeludo. Formulado com Aquilea que possui propriedade adstringente. Casca do Juá que tem propriedade tensoativa. Sálvia conhecida por suas propriedades antioxidante e adstringente. Menta com propriedades refrescantes. Alecrim e Quilaia. Tudo isso aliado às essências florais Bio Florais Mabella, Amarila e Lenae, fazem do Condicionador Cabelos Oleosos Bio Florais a melhor opção para os cabelos.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Oleosos, aplique o Condicionador Cabelos Oleosos Bio Florais por toda a extensão dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin, Achillea Millefolium Extract, Zizyphus Joazeiro Bark Extract, Citrus Medica Limonum Fruit Extract, Salvia Ocinalis Leaf Extract, Mentha Arvensis Leaf Extract, Rosmarinus Ocinalis Leaf Extract, Quillaja Saponaria Bark Extract, Parfuim (Fragrance), Citric Acid.",
  },
  "cosmeticos-shampoo-cabelos-tingidos": {
    about:
      "Descrição O Shampoo Cabelos Tingidos contém Bioex Frutas Vermelhas que é um complexo de extratos vegetais obtido da Cereja, Framboesa e Amora. Possui silicone que age na parte externa do fio protegendo os cabelos e intensificando o seu brilho. Realça a cor e auxilia na proteção dos cabelos. Formulado com Extrato de Cereja que contém frutose, sacarose, pectina, taninos, pigmento antociânico, ceracianina, além de presença vitaminas. Possui sais minerais como potássio, fósforo, sódio, cálcio, magnésio e ferro. A Framboesa contém principalmente ácido cítrico, cafeico, málico, ferúlico, açucares, pectina, taninos e vitaminas. A Amora contém ácidos oxálico, cítrico, tanino e glúcidos. A união destes três extratos proporciona um ação hidratante, suavizante e amaciante aos cabelos. Tudo isso aliado às essências florais Bio Florais Lumina, Régia e Púrpura, fazem do Shampoo Cabelos Tingidos Bio Florais a melhor opção para seu cabelo.",

    howToUse:
      "Aplique o Shampoo Cabelos Tingidos Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Tingidos Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3,Prunus Cerasus Extract, Rubus Idaeus Fruit Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-tingidos": {
    about:
      "Descrição O Condicionador Cabelos Tingidos contém Bioex Frutas Vermelhas que é um complexo de extratos vegetais obtido da Cereja, Framboesa e Amora. Possui silicone que age na parte externa do fio protegendo os cabelos e intensificando o seu brilho. Realça a cor e auxilia na proteção dos cabelos. Formulado com Extrato de Cereja que contém frutose, sacarose, pectina, taninos, pigmento antociânico, ceracianina, além de presença vitaminas. Possui sais minerais como potássio, fósforo, sódio, cálcio, magnésio e ferro. A Framboesa contém principalmente ácido cítrico, cafeico, málico, ferúlico, açucares, pectina, taninos e vitaminas. A Amora contém ácidos oxálico, cítrico, tanino e glúcidos. A união destes três extratos proporciona um ação hidratante, suavizante, amaciante e condicionante aos cabelos. Tudo isso aliado às essências florais Bio Florais Lumina, Régia e Púrpura, fazem do Condicionador Cabelos Tingidos Bio Florais a melhor opção para seu cabelo.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Tingidos, aplique o Condicionador Cabelos Tingidos Bio Florais por toda a extens]ao dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin,Prunus Cerasus Extract, Morus Nigra Fruit Extract, Parfum (Fragrance), Citric Acid.",
  },
  "cosmeticos-shampoo-cabelos-secos": {
    about:
      "Descrição O Shampoo Cabelos Secos contém o complexo Bioex Cabelos Secos cujos princípios ativos foram extraídos de plantas cuidadosamente selecionadas. Possui silicone que amacia e intensifica o brilho dos fios do cabelo. A associação de princípios ativos de origem vegetal com propriedades hidratante, condicionante e emoliente é ideal para cabelos secos e ressecados. Formulado com Aloe Vera que é um hidratante natural, condiciona e forma um filme que reveste os fios dos cabelos. A Calêndula tem propriedade hidratante. A Papaia tem propriedades hidratante, amaciante e renovadora de estruturas proteicas. A Alga Gracilária tem propriedades emoliente, hidratante, suavizante, nutritiva, doadora de volume e maciez. O Mel é hidratante, emoliente, e possui ação nutritiva. O Kiwi tem ação protetora, hidratante, e amaciante. A Amêndoa Doce tem ação hidratante, emoliente, suavizant e, amaciante. Tudo isso aliado às essências florais Bio Florais Bella e Púrpura, fazem do Shampoo Cabelos Secos Bio Florais a melhor opção para os fios do cabelo. Enriquecido com Essências Florais Bella – Púrpura / Elaborado com Calêndula – Papaia – Mel – Aloe Vera – Alga Gracilária – Kiwi – Amêndoa Doce. Shampoo Bio Florais – Cabelos Secos – 300ml",

    howToUse:
      "Aplique o Shampoo Cabelos Secos Bio Florais nos cabelos molhados e massageie com movimentos circulares até formar uma espuma cremosa. Enxague bem e repita a operação se necessário. Para melhores resultados. utilize em seguida o Condicionador Cabelos Secos Bio Florais.",

    ingredients:
      "Aqua (Water), Disodium Edta, Hydroxyethylcellulose, Triethanolamine, Acrylates Copolymer, Sodium Laureth Sulfate, Cocamide Dea, Parfum (Fragrance), Divinyldimethicone/Dimethicone Copolymer, C12-13 Pareth-23, C12-13 Pareth-3, Aloe Barbadensis Leaf Extract, Algae Extract, Mel Extract, Calendula Offcinalis Flower Extract, Carica Papaya Fruit Extract, Actinidia Chinensis Fruit Extract, Prunus Amygdalus Dulcis Seed Extract, Methylchloroisothiazolinone, Methylisothiazolinone, Citric Acid.",
  },
  "cosmeticos-condicionador-cabelos-secos": {
    about:
      "Descrição O Condicionador Cabelos Secos contém o complexo Bioex Cabelos Secos cujos princípios ativos foram extraídos de plantas cuidadosamente selecionadas. Possui silicone que amacia e intensifica o brilho dos fios do cabelo. A associação de princípios ativos de origem vegetal com propriedades hidratante, condicionante e emoliente é ideal para cabelos secos e ressecados. Formulado com Aloe Vera que é um hidratante natural, condiciona e forma um filme que reveste os fios dos cabelos. A Calêndula tem propriedade hidratante. A Papaia tem propriedades hidratante, amaciante, condicionadora e renovadora de estruturas proteicas. A Alga Gracilária tem propriedades emoliente, hidratante, suavizante, nutritiva, doadora de volume e maciez. O Mel é hidratante, emoliente, condicionador, e possui ação nutritiva. O Kiwi tem ação protetora, hidratante, condicionadora e amaciante. A Amêndoa Doce tem ação hidratante, emoliente, suavizante, amaciante, e condicionadora. Tudo isso aliado às essências florais Bio Florais Bella e Púrpura, fazem do Condicionador Cabelos Secos Bio Florais a melhor opção para os fios do cabelo.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Cabelos Secos, aplique o Condicionador Cabelos Secos Bio Florais por toda a extensão dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxágüe bem e repita a operação se necessário.",

    ingredients:
      "Aqua(Water), Disodium Edta, Methylchloroisothiazolinone, Hydroxyethylcellulose, Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimeyhicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin,Aloe Barbadensis Leaf Extract, Algae Extract, Mel Extract, Calendula Offcinalis.",
  },
  "cosmeticos-shampoo-masculino-cabelos-secos": {
    about:
      "Shampoo masculino desenvolvido para a limpeza e o cuidado de cabelos secos. Sua proposta combina higiene capilar com uma rotina cosmética direcionada à maciez, ao conforto e à melhora da aparência dos fios com tendência ao ressecamento.",

    indication:
      "Indicado para homens com cabelos secos ou com tendência ao ressecamento que buscam uma rotina específica de limpeza e cuidado capilar.",

    howToUse:
      "Aplicar nos cabelos molhados, massagear suavemente o couro cabeludo e os fios até formar espuma e enxaguar bem. Repetir se necessário.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. A composição técnica completa deve seguir a rotulagem oficial do produto.",
  },

  "cosmeticos-shampoo-masculino-cabelos-grisalhos-premium": {
    about:
      "Shampoo masculino da linha Premium desenvolvido especialmente para os cuidados de cabelos grisalhos. Sua proposta é oferecer limpeza associada a uma rotina cosmética específica para preservar uma aparência elegante, bem cuidada e saudável dos fios.",

    indication:
      "Indicado para homens com cabelos grisalhos que buscam cuidados específicos de limpeza e manutenção da aparência dos fios.",

    howToUse:
      "Aplicar nos cabelos molhados, massagear suavemente até formar espuma e enxaguar bem. Repetir se necessário e seguir as orientações específicas presentes na embalagem.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. A composição e os ativos específicos da versão Premium devem seguir a rotulagem oficial do produto.",
  },

  "cosmeticos-shampoo-masculino-cabelos-normais": {
    about:
      "Shampoo masculino desenvolvido para a limpeza e manutenção de cabelos normais. Sua proposta é oferecer uma rotina equilibrada de higiene e cuidado, contribuindo para maciez, leveza e boa aparência dos fios.",

    indication:
      "Indicado para homens com cabelos normais que buscam uma rotina prática e equilibrada de limpeza e cuidado capilar.",

    howToUse:
      "Aplicar nos cabelos molhados, massagear suavemente o couro cabeludo e os fios até formar espuma e enxaguar bem. Repetir se necessário.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. A composição técnica completa deve seguir a rotulagem oficial do produto.",
  },

  "cosmeticos-shampoo-masculino-cabelos-oleosos": {
    about:
      "Shampoo masculino desenvolvido para cabelos com tendência à oleosidade. Sua proposta é promover limpeza dentro de uma rotina cosmética direcionada a esse tipo de cabelo, contribuindo para sensação de leveza e aparência bem cuidada.",

    indication:
      "Indicado para homens com cabelos e couro cabeludo com tendência à oleosidade que buscam uma rotina específica de limpeza capilar.",

    howToUse:
      "Aplicar nos cabelos molhados, massageando suavemente o couro cabeludo e os fios até formar espuma. Enxaguar bem e repetir se necessário.",

    importantNote:
      "Uso externo. Oleosidade intensa, descamação, coceira ou outras alterações persistentes do couro cabeludo devem ser avaliadas por dermatologista.",
  },

  "cosmeticos-condicionador-condicionador-premium": {
    about:
      "Descrição Com o cuidado do MURUMURU ajuda os cabelos a recuperar a elasticidade, hidratando-os profundamente. Ele melhora a flexibilidade e a força do cabelo, junto com a proteção contra danos ambientais. Além disso, suas propriedades antioxidantes, antibacterianas, anti-inflamatórias e antialérgicas funcionam de forma eficaz para evitar que o os fios se quebrem.",

    howToUse:
      "Após lavar os cabelos com o Shampoo Bio Florais, aplique o condicionador Bio Florais Premium por toda a extensão dos fios massageando suavemente com movimentos circulares até formar uma espuma cremosa. Deixe agir por 2 minutos e enxague bem e repita a operação se necessário.",

    ingredients:
      "Aqua (Water), Propylene Glycol, Cetrimonium Chloride, Cetyl Alcohol, Stearyl Alcohol, Behentrimonium Methosulfate, Cetearyl Alcohol, Dimethicone, Cocos Nucifera Oil, Cyclopentasiloxane, Dimethiconol, Hydrolyzed Keratin, Bambusa Vulgaris Extract, Aloe Barbadensis Leaf Extract, Malpighia Punicifolia Fruit Extract, Pfaa Paniculata Root Extract, Avena Sativa Meal Extract, Achyrocline Satureiodes Flower Extract, Triticum Vulgare Germ Extract, Ginkgo Biloba Leaf Extract, Hydroxyethyl Urea, Parfum (Fragrance), Citric Acid.",
  },
  "cosmeticos-creme-corpo-ansiedade": {
    about:
      "Creme corporal Bio Florais desenvolvido para unir hidratação e cuidado cosmético a uma experiência sensorial inspirada no equilíbrio emocional. A versão Ansiedade integra a proposta floral da marca a um momento de autocuidado corporal.",

    indication:
      "Indicado para hidratação da pele e para transformar a aplicação do creme corporal em um momento de pausa, cuidado e bem-estar na rotina.",

    howToUse:
      "Aplicar sobre a pele limpa e seca, espalhando com movimentos suaves até completa absorção. Utilizar sempre que desejar hidratação e cuidado corporal.",

    importantNote:
      "Uso externo. O nome Ansiedade refere-se ao conceito da versão floral e não representa indicação para tratamento de transtorno de ansiedade. O produto não é medicamento.",
  },

  "cosmeticos-creme-corpo-harmonia-interior": {
    about:
      "Creme corporal Bio Florais desenvolvido para proporcionar hidratação e cuidado da pele associados a uma experiência sensorial inspirada no conceito de Harmonia Interior. Sua aplicação transforma a rotina corporal em um momento de cuidado e conexão consigo mesmo.",

    indication:
      "Indicado para hidratação corporal e para quem deseja incorporar à rotina um momento sensorial de cuidado, conforto e bem-estar.",

    howToUse:
      "Aplicar sobre a pele limpa e seca, massageando suavemente até completa absorção. Reaplicar sempre que desejar.",

    importantNote:
      "Uso externo. A referência à Harmonia Interior representa o conceito sensorial e emocional da versão. O produto possui finalidade cosmética.",
  },

  "cosmeticos-creme-corpo-hidratante": {
    about:
      "Creme corporal desenvolvido para a hidratação e o cuidado diário da pele. Sua proposta é contribuir para maciez, conforto e manutenção de uma aparência saudável, tornando o cuidado corporal parte da rotina de bem-estar.",

    indication:
      "Indicado para hidratação corporal diária e para peles que necessitam de cuidado cosmético voltado à maciez e ao conforto.",

    howToUse:
      "Aplicar sobre a pele limpa e seca e massagear suavemente até completa absorção. Utilizar diariamente ou sempre que sentir necessidade de hidratação.",

    importantNote:
      "Uso externo. Evitar aplicação sobre pele irritada ou lesionada. Em caso de irritação, suspender o uso.",
  },

  "cosmeticos-creme-corpo-reequilibrio-dos-chakras": {
    about:
      "Creme corporal Bio Florais desenvolvido para unir hidratação e cuidado cosmético a uma experiência sensorial inspirada no conceito de Reequilíbrio dos Chakras. A proposta transforma a aplicação do produto em um ritual pessoal de autocuidado e bem-estar.",

    indication:
      "Indicado para hidratação corporal e para pessoas que apreciam incorporar conceitos de equilíbrio e autocuidado à sua rotina sensorial.",

    howToUse:
      "Aplicar sobre a pele limpa e seca, massageando suavemente até completa absorção. Pode ser utilizado diariamente como parte do ritual de cuidado corporal.",

    importantNote:
      "Uso externo. A referência aos chakras pertence ao conceito sensorial e simbólico da versão e não representa alegação de efeito médico ou fisiológico.",
  },

  "cosmeticos-creme-corpo-rescue-sos": {
    about:
      "Creme corporal Bio Florais desenvolvido para proporcionar hidratação e cuidado da pele associados à experiência sensorial da versão S.O.S.. Sua proposta é transformar a aplicação em um momento de pausa, conforto e autocuidado.",

    indication:
      "Indicado para hidratação corporal e para momentos em que se deseja incorporar à rotina uma experiência sensorial de cuidado e conforto.",

    howToUse:
      "Aplicar sobre a pele limpa e seca, espalhando com movimentos suaves até completa absorção. Reaplicar sempre que desejar hidratação e cuidado corporal.",

    importantNote:
      "Uso externo. O termo S.O.S. faz parte do conceito da versão e não significa atendimento ou tratamento de emergência. O produto possui finalidade cosmética.",
  },

  /*
   * ========================================================
   * COSMETICOS HUMANOS
   * LOTE FINAL — PRODUTOS 27 A 38
   * ========================================================
   */

  "cosmeticos-creme-maos-cha-verde-e-gengibre": {
    about:
      "Creme para as mãos desenvolvido para hidratar e cuidar da pele, associado a uma experiência sensorial inspirada em Chá Verde e Gengibre. Sua proposta é contribuir para maciez, conforto e uma aparência bem cuidada ao longo do dia.",

    indication:
      "Indicado para hidratação das mãos, especialmente para peles que necessitam de cuidado frequente contra sensação de ressecamento.",

    howToUse:
      "Aplicar uma pequena quantidade sobre as mãos limpas e massagear até completa absorção. Reaplicar sempre que sentir necessidade de hidratação.",

    importantNote:
      "Uso externo. Evitar contato com os olhos e não aplicar sobre pele irritada ou lesionada. Em caso de irritação, suspender o uso.",
  },

  "cosmeticos-creme-maos-calendula-e-camomila": {
    about:
      "Creme para as mãos desenvolvido para hidratar e proporcionar conforto à pele, associado à experiência sensorial de Calêndula e Camomila. Sua proposta é favorecer maciez e cuidado diário das mãos.",

    indication:
      "Indicado para hidratação cotidiana das mãos, contribuindo para uma sensação de conforto, suavidade e pele bem cuidada.",

    howToUse:
      "Aplicar uma pequena quantidade sobre as mãos limpas e massagear suavemente até completa absorção. Reaplicar ao longo do dia sempre que necessário.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. Em caso de sensibilidade ou irritação, suspender o uso.",
  },

  "cosmeticos-creme-maos-flores-do-campo": {
    about:
      "Creme para as mãos desenvolvido para hidratar e cuidar da pele, com experiência sensorial inspirada em Flores do Campo. Sua proposta combina cuidado diário, maciez e uma sensação agradável durante a aplicação.",

    indication:
      "Indicado para hidratação das mãos e manutenção da maciez e do conforto da pele ao longo do dia.",

    howToUse:
      "Aplicar sobre as mãos limpas e massagear até completa absorção. Pode ser reaplicado sempre que desejar hidratação e cuidado.",

    importantNote:
      "Uso externo. Evitar contato com os olhos e suspender o uso em caso de irritação.",
  },

  "cosmeticos-sabonete-liquido-alegria": {
    about:
      "Sabonete líquido desenvolvido para a higiene cotidiana da pele, associado à experiência sensorial da versão Alegria. Sua proposta transforma a limpeza das mãos e do corpo em um momento agradável de cuidado e bem-estar.",

    indication:
      "Indicado para higiene diária das mãos e da pele, conforme as orientações de uso da embalagem.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente com água.",

    importantNote:
      "Uso externo. O nome Alegria representa o conceito sensorial da versão. Evitar contato com os olhos e suspender o uso em caso de irritação.",
  },

  "cosmeticos-sabonete-liquido-ansiedade": {
    about:
      "Sabonete líquido desenvolvido para a higiene cotidiana da pele, associado à experiência sensorial da versão Ansiedade. Sua proposta une limpeza e autocuidado em um momento de pausa dentro da rotina.",

    indication:
      "Indicado para higiene diária das mãos e da pele, proporcionando uma experiência sensorial de cuidado durante o uso.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. O nome Ansiedade refere-se ao conceito da versão e não representa tratamento de transtorno de ansiedade. Este produto é cosmético e não é medicamento.",
  },

  "cosmeticos-sabonete-liquido-energizante": {
    about:
      "Sabonete líquido desenvolvido para a higiene diária da pele, com experiência sensorial inspirada em uma sensação de energia e renovação. Sua proposta é tornar o momento de limpeza mais agradável e estimulante.",

    indication:
      "Indicado para higiene diária das mãos e da pele, especialmente para quem aprecia uma experiência sensorial de frescor e vitalidade durante o cuidado pessoal.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. O termo Energizante descreve a proposta sensorial da versão e não representa efeito estimulante fisiológico.",
  },

  "cosmeticos-sabonete-liquido-hidratante": {
    about:
      "Sabonete líquido desenvolvido para promover limpeza associada a uma experiência de cuidado e conforto da pele. Sua proposta é integrar a higiene diária a uma rotina cosmética voltada à sensação de maciez e bem-estar.",

    indication:
      "Indicado para higiene cotidiana das mãos e da pele, especialmente para quem busca uma limpeza associada a uma sensação confortável após o uso.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente com água.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. Em caso de irritação ou sensibilidade, suspender o uso.",
  },

  "cosmeticos-sabonete-liquido-harmonia-interior": {
    about:
      "Sabonete líquido desenvolvido para a higiene diária da pele, associado à experiência sensorial da versão Harmonia Interior. Sua proposta é transformar um cuidado cotidiano em um pequeno ritual de pausa e bem-estar.",

    indication:
      "Indicado para higiene diária das mãos e da pele, especialmente para quem aprecia incorporar experiências sensoriais à rotina de autocuidado.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. Harmonia Interior representa o conceito sensorial da versão e não constitui alegação terapêutica ou médica.",
  },

  "cosmeticos-sabonete-liquido-reequilibrio-dos-chakras": {
    about:
      "Sabonete líquido desenvolvido para a higiene cotidiana da pele e associado ao conceito sensorial de Reequilíbrio dos Chakras. Sua proposta transforma a rotina de limpeza em um momento pessoal de cuidado e conexão.",

    indication:
      "Indicado para higiene diária das mãos e da pele e para pessoas que apreciam incorporar conceitos de equilíbrio e bem-estar à rotina de autocuidado.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. A referência aos chakras possui caráter simbólico e sensorial e não representa efeito médico ou fisiológico.",
  },

  "cosmeticos-sabonete-liquido-refrescante": {
    about:
      "Sabonete líquido desenvolvido para a higiene diária da pele, associado a uma experiência sensorial de frescor. Sua proposta é proporcionar limpeza e uma sensação agradável de renovação durante o cuidado pessoal.",

    indication:
      "Indicado para higiene diária das mãos e da pele, especialmente para quem busca uma experiência sensorial refrescante durante o uso.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar completamente com água.",

    importantNote:
      "Uso externo. Evitar contato com os olhos. O termo Refrescante descreve a experiência sensorial da versão.",
  },

  "cosmeticos-sabonete-liquido-relaxante": {
    about:
      "Sabonete líquido desenvolvido para a higiene diária da pele, associado a uma experiência sensorial inspirada em tranquilidade e relaxamento. Sua proposta é tornar o momento de limpeza uma pausa agradável dentro da rotina.",

    indication:
      "Indicado para higiene diária das mãos e da pele, especialmente em momentos em que se deseja uma experiência sensorial mais tranquila e acolhedora.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. O termo Relaxante representa a proposta sensorial da versão; o produto não é sedativo nem medicamento.",
  },

  "cosmeticos-sabonete-liquido-rescue-sos": {
    about:
      "Sabonete líquido desenvolvido para a higiene diária da pele e associado à experiência sensorial da versão S.O.S.. Sua proposta é integrar limpeza e autocuidado em momentos de pausa e conforto.",

    indication:
      "Indicado para higiene cotidiana das mãos e da pele, proporcionando uma experiência sensorial de cuidado durante a rotina.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente com água.",

    importantNote:
      "Uso externo. S.O.S. é o nome conceitual da versão e não significa produto de emergência, medicamento ou tratamento.",
  },

  /*
   * ========================================================
   * SNACK FLORAL PET
   * ========================================================
   */

  "pet-snack-floral-filhotes": {
    about:
      "O Snack Flower Bio Florais Filhotes possui essências voltadas à contenção e ao relaxamento emocional, elaborado especialmente para filhotes agitados e travessos. Em formato de snack, oferece uma forma de interação e harmonização do filhote.",

    howToUse:
      "Animais de pequeno porte: 1 a 2 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de médio porte: 2 a 3 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de grande porte: 3 a 4 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro.",

    ingredients:
      "Essência Bio Florais Filhotes (Amel, Jolie, Litzia, Suruni Virtus), gelatina, glicerina, celulose, extrato de yucca, sorbato de potássio, palatabilizante de frango.",
  },
  "pet-snack-floral-ansiedade": {
    about:
      "Indicado para situações relacionadas à ansiedade do pet, inclusive diante de situações inesperadas, estressantes ou quando permanece sozinho. O composto busca favorecer relaxamento, tranquilidade e equilíbrio emocional. Em formato de snack, oferece uma forma de interação e harmonização do pet.",

    howToUse:
      "Animais de pequeno porte: 1 a 2 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de médio porte: 2 a 3 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de grande porte: 3 a 4 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro.",

    ingredients:
      "Essência Bio Florais Ansiedade (Genai, Nivus, Alba, Alegria, Jolie, Amel), gelatina, glicerina, celulose, extrato de yucca, sorbato de potássio, palatabilizante de frango.",
  },
  "pet-snack-floral-medo": {
    about:
      "Desenvolvido para pets que apresentam medo diante de situações como fogos, trovões, solidão ou contato social. O composto busca favorecer coragem, autoconfiança e sensação de capacidade. Em formato de snack, oferece uma forma de interação e harmonização do pet.",

    howToUse:
      "Animais de pequeno porte: 1 a 2 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de médio porte: 2 a 3 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de grande porte: 3 a 4 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro.",

    ingredients:
      "Essência Bio Florais Medo (Amarila, Pérola Azul, Granatta, Peregrina, Amel), gelatina, glicerina, celulose, extrato de yucca, sorbato de potássio, palatabilizante de frango.",
  },
  "pet-snack-floral-agressividade": {
    about:
      "Snack Floral desenvolvido para integrar recompensa e cuidado à proposta emocional Bio Florais Pet. A versão Agressividade acompanha animais que demonstram irritabilidade, territorialidade ou dificuldade de manter uma resposta comportamental equilibrada em determinadas situações.",

    indication:
      "Indicado para cães e gatos como snack complementar quando se deseja trabalhar também aspectos emocionais relacionados à irritabilidade e à agressividade.",

    howToUse:
      "Oferecer conforme as orientações de quantidade, frequência e porte indicadas na embalagem do produto.",

    importantNote:
      "Comportamentos agressivos podem representar risco e possuir causas clínicas ou comportamentais. Este produto não substitui avaliação veterinária ou orientação profissional.",
  },

  "pet-snack-floral-hiperatividade": {
    about:
      "Desenvolvido para pets com comportamento hiperativo ou excesso de agitação, buscando favorecer o desbloqueio de energias e o bem-estar do animal. Em formato de snack, oferece uma forma de interação e harmonização do pet.",

    howToUse:
      "Animais de pequeno porte: 1 a 2 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de médio porte: 2 a 3 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de grande porte: 3 a 4 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro.",

    ingredients:
      "Essência Bio Florais Hiperatividade (Calindra, Mabella, Norum, Lúmina, Nivus, Amel), gelatina, glicerina, celulose, extrato de yucca, sorbato de potássio, palatabilizante de frango.",
  },
  "pet-snack-floral-lambedura": {
    about:
      "Desenvolvido para situações de lambedura e automutilação associadas a alterações emocionais. O composto busca favorecer calma, energias positivas, sensação de bem-estar e aceitação, auxiliando na redução da somatização.",

    howToUse:
      "Animais de pequeno porte: 1 a 2 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de médio porte: 2 a 3 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro. Animais de grande porte: 3 a 4 snacks, 2 a 3 vezes ao dia, com intervalo mínimo de 30 minutos entre um snack e outro.",

    ingredients:
      "Essência Bio Florais Lambedura e Automutilação (Luz Lilás, Gathéia, Granata, Alegria, Helicônia, Genai, Amel), gelatina, glicerina, celulose, extrato de yucca, sorbato de potássio, palatabilizante de frango.",
  },
  "cosmeticos-pet-shampoo-adestramento": {
    about:
      "Para que haja um adestramento satisfatório, a energia do dono deve estar em sintonia com a do animalzinho. Para tal, o Floral Adestramento contido no Shampoo foi feito para dar segurança de expressão ao pet, aguçando o senso de respeito e também o autorrespeito, e auxiliando no controle da ansiedade, da rebeldia e da desobediência. Maravilhosa e sofisticada fragrância de melancia, moranguinho silvestre e uva verde, com óleos essenciais de anis, toranja e limão.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Poemi, Aurio, Acalento, Virtus, Zanqui, Amel, Mabella.",
  },
  "cosmeticos-pet-condicionador-adestramento": {
    about:
      "Para que haja um adestramento satisfatório, a energia do dono deve estar em sintonia com a do animalzinho. Para tal, o Floral Adestramento, contido no Condicionador Adestramento Bio Florais, foi feito para dar segurança de expressão ao pet, aguçando o senso de respeito e também o autorrespeito, e auxiliando no controle da ansiedade, da rebeldia e da desobediência. Maravilhosa fragrância de melancia, moranguinho silvestre e uva verde, com óleos essenciais de anis, toranja e limão.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Poemi, Aurio, Acalento, Virtus, Zanqui, Amel, Mabella.",
  },
  "cosmeticos-pet-shampoo-agressividade": {
    about:
      "O composto floral Agressividade, contido no Shampoo Bio Florais Agressividade, é indicado para animais que costumam atacar pessoas e outros animais. Para aquele que não aceita ser contrariado, que defende em demasia o seu território, não permitindo que se chegue perto de sua comida, brinquedos, etc. Composto especialmente desenvolvido para estimular a capacidade de integração e autocontrole, catalisando as energias sutis da alma e conferindo sensações de paz e leveza interior. Com o sensacional e sofisticado aroma de melão e notas de jasmim branco.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui, Amel.",
  },
  "cosmeticos-pet-condicionador-agressividade": {
    about:
      "O Composto Floral Agressividade, contido no Condicionador Bio Florais Agressividade, é indicado para animais que costumam atacar pessoas e outros animais. Para aquele que não aceita ser contrariado, que defende em demasia o seu território, não permitindo que se chegue perto de sua comida, brinquedos, etc. Composto especialmente desenvolvido para estimular a capacidade de integração e autocontrole, catalisando as energias sutis da alma e conferindo sensações de paz e leveza interior. Com o sensacional aroma de melão e notas de jasmim branco.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui, Amel.",
  },
  "cosmeticos-pet-shampoo-ansiedade-pelos-claros": {
    about:
      "O Composto Floral Bio Florais, contido neste Shampoo, busca o relaxamento emocional, induzindo à calma e fazendo o animal sentir-se seguro.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui, Amel.",
  },
  "cosmeticos-pet-condicionador-ansiedade-pelos-claros": {
    about:
      "O composto Floral Bio Florais contido neste condicionador busca o relaxamento emocional, induzindo à calma e fazendo o animal sentir-se seguro. Favorece o autodomínio, a tranquilidade e faz com que o animal restaure o equilíbrio e encontre a sua verdadeira natureza, agindo de forma equilibrada perante a vida. Incorpora as fantásticas notas de figo doce e bergamota. Especialmente desenvolvido para cães e gatos de pelagem clara; contém em sua fórmula agentes branqueadores naturais.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui, Amel.",
  },
  "cosmeticos-pet-shampoo-ansiedade-pelos-escuros": {
    about:
      "O Composto Floral Bio Florais, contido neste Shampoo, busca o relaxamento emocional, induzindo à calma e fazendo o animal sentir-se seguro. Favorece o autodomínio, a tranquilidade e faz com que o animal restaure o equilíbrio e encontre a sua verdadeira natureza, agindo de forma equilibrada perante a vida. Incorpora as fantásticas e sofisticadas notas de vanilla, coco batido e alcaçuz. Não tinge os pelos.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Genái, Nivus, Alba, Alegria, Jolie, Amel.",
  },
  "cosmeticos-pet-condicionador-ansiedade-pelos-escuros": {
    about:
      "O composto Floral Bio Florais contido neste condicionador busca o relaxamento emocional, induzindo à calma e fazendo o animal sentir-se seguro. Favorece o autodomínio, a tranquilidade e faz com que o animal restaure o equilíbrio e encontre a sua verdadeira natureza, agindo de forma equilibrada perante a vida. Incorpora as fantásticas notas de vanilla, coco batido e alcaçuz. Não tinge os pelos.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Genái, Nivus, Alba, Alegria, Jolie, Amel.",
  },
  "cosmeticos-pet-shampoo-filhotes": {
    about:
      "O Shampoo de Filhotes da Linha Pet Bio Florais é suave e contém essências florais que induzem à contenção e ao relaxamento emocional. Desenvolvido especificamente para os filhotes que tendem a ser travessos e agitados. Com a sensacional e sofisticada fragrância de jabuticaba, grapefruit e vanilla absoluta.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Genái, Nivus, Rosa Nina, Sunaia.",
  },
  "cosmeticos-pet-condicionador-filhotes": {
    about:
      "O condicionador de Filhotes da Linha Pet Bio Florais é suave e conta com essências florais que induzem à contenção e ao relaxamento emocional. Desenvolvido especificamente para os filhotes que tendem a ser travessos e agitados. Com a sensacional e sofisticada fragrância de jabuticaba, grapefruit e vanilla absoluta.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Genái, Nivus, Rosa Nina, Sunaia.",
  },
  "cosmeticos-pet-shampoo-lambedura": {
    about:
      "O Composto Floral Lambedura e Automutilação, contido neste Shampoo, auxilia no processo emocional alterado que geralmente revela um sofrimento e um pedido de ajuda por parte do animalzinho. Para tal, formulamos cuidadosamente este buquê que visa a amenizar a sensação de solidão, desperta as energias positivas, reforça a sensação de bem-estar e aceitação e auxilia na redução da somatização. Com o sofisticado e incrível aroma de melão japonês, maçã vermelha, flor de peônia e vanilla absoluta.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Luz Lilás, Gathea, Granata, Alegria, Helicônia, Genái, Amel.",
  },
  "cosmeticos-pet-condicionador-lambedura": {
    about:
      "O Composto Floral Lambedura e Automutilação, contido neste condicionador, auxilia no processo emocional alterado que geralmente revela um sofrimento e um pedido de ajuda por parte do animalzinho. Para tal, formulamos cuidadosamente este buquê que visa a amenizar a sensação de solidão, desperta as energias positivas, reforça a sensação de bem-estar e aceitação e auxilia na redução da somatização. Com aroma de melão japonês, maçã vermelha, flor de peônia e vanilla absoluta.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Luz Lilás, Gathea, Granata, Alegria, Helicônia, Genái, Amel.",
  },
  "cosmeticos-pet-shampoo-rescue-sos": {
    about:
      "Shampoo Bio Florais Pet desenvolvido para higiene da pelagem associado à experiência da versão S.O.S.. Sua proposta é transformar o momento do banho em uma rotina de cuidado, atenção e bem-estar.",

    indication:
      "Indicado para higiene de cães e gatos e para tutores que desejam incorporar a versão S.O.S. à rotina cosmética do pet.",

    howToUse:
      "Molhar a pelagem, aplicar o shampoo, massagear suavemente até formar espuma e enxaguar completamente. Repetir se necessário.",

    importantNote:
      "Uso externo. S.O.S. é o nome da versão e não significa produto de emergência ou tratamento veterinário.",
  },

  "cosmeticos-pet-condicionador-rescue-sos": {
    about:
      "O Composto Floral Bio Florais Resgate S.O.S, contido no Condicionador Resgate S.O.S, é um buquê pensado para quando o animal está ou passará por situações novas, tais como: viagens, mudanças de ambiente, de rotina, banho, introdução de um novo animal ou criança na casa, viagem do dono, mudança de tratadores, obras ou reformas, e despedidas em casa. O composto propõe as energias de segurança, paz e bem-estar, acompanhando o animal nesses momentos. Notas de kiwi e lichia trazem uma explosão de aromas ao condicionador. Floral não é medicamento.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Pérola Azul, Luz Lilás, Zanqui, Tilândia, Violeta, Coração Róseo, Helicônia, Buganvile, Amel.",
  },
  "cosmeticos-pet-shampoo-tristeza-e-depressao": {
    about:
      "O Composto Floral Bio Florais Tristeza e Depressão, contido neste Shampoo, é pensado para animais mais quietos e desanimados, que preferem ficar parados a maior parte do dia, às vezes escondidos, que não se mostram receptivos, ou que de repente mudaram de hábitos e passaram a ser mais reservados e distantes. O composto propõe a conexão com os sentimentos de iniciativa, de alegria, de coragem, de ânimo e motivação, em vibrações de bem-estar. Acrescido das sofisticadas notas de Verbenna officinalis, capim-limão e tangerina do mato e de óleos essenciais de capim-limão, erva-cidreira e petit grain. Floral não é medicamento. Se o pet estiver apático ou sem comer, procure o veterinário.",

    howToUse:
      "Aplique o Shampoo da Linha Pet Bio Florais no sentido da cabeça ao rabo, evitando os olhos, e massageie com movimentos circulares até formar uma espuma cremosa. Enxágue e repita o procedimento se necessário. Aplique em seguida o Condicionador para Pelos da Linha Pet Bio Florais.",

    ingredients:
      "lauril, betaína, propilenoglicol, fragrância, corante, conservante, veículo, Composto Floral Bio Florais, água termal. Buquê: Violeta, Lítzia, Rosa Nina, Sunaia, Pétala Igran, Solaris, Amel.",
  },
  "cosmeticos-pet-condicionador-tristeza-e-depressao": {
    about:
      "O Composto Floral Bio Florais Tristeza e Depressão, contido neste condicionador, é pensado para animais mais quietos e desanimados, que preferem ficar parados a maior parte do dia, às vezes escondidos, que não se mostram receptivos, ou que de repente mudaram de hábitos e passaram a ser mais reservados e distantes. O composto propõe a conexão com os sentimentos de iniciativa, de alegria, de coragem, de ânimo e motivação, em vibrações de bem-estar. Acrescido das notas de Verbenna officinalis, capim-limão e tangerina do mato e dos óleos essenciais de capim-limão, erva-cidreira e petit grain. Floral não é medicamento. Se o pet estiver apático ou sem comer, procure o veterinário.",

    howToUse:
      "Após usar o Shampoo da Linha Pet Bio Florais, ainda com o pelo molhado, aplicar o Condicionador da Linha Pet Bio Florais em toda a extensão do corpo do animal, deixar agir por 1 minuto e enxaguar abundantemente.",

    ingredients:
      "óleo mineral, álcool cetoestearílico, corante, Composto Floral Bio Florais, fragrância, conservante, água termal, veículo Q.S.P. Buquê: Violeta, Lítzia, Rosa Nina, Sunaia, Pétala Igran, Solaris, Amel.",
  },
  "cosmeticos-pet-perfume-spray-agressividade": {
    about:
      "Perfume Bio Florais Pet Agressividade desenvolvido para integrar o composto floral da versão à perfumação da pelagem. Indicado para animais com comportamentos de agressividade, territorialidade e dificuldade de autocontrole. Possui aroma de melão com notas de jasmim branco.",

    howToUse:
      "Borrifar diretamente sobre o pelo do pet, evitando os olhos, após o banho e/ou quando desejar, sem excessos.",

    ingredients:
      "Álcool de cereais, fragrância, propilenoglicol, Composto Floral Bio Florais, corante, conservante, água termal e veículo Q.S.P. Buquê: Zanzibar, Nivus, Antária, Nigrum, Giaguanto, Zanqui e Amel.",
  },
  "cosmeticos-pet-perfume-spray-ansiedade": {
    about:
      "Perfume Spray Bio Florais Pet da versão Ansiedade, desenvolvido para perfumar a pelagem e incorporar à rotina o composto floral específico da versão, com notas de figo doce e bergamota.",

    indication:
      "Indicado para cães e gatos, para perfumação e cuidado cosmético da pelagem dentro da proposta da versão Ansiedade.",

    howToUse:
      "Borrifar diretamente sobre a pelagem do pet, evitando os olhos, após o banho ou quando desejar, sem excessos.",

    ingredients:
      "Álcool de cereais, fragrância, propilenoglicol, Composto Floral Bio Florais, corante, conservante, água termal e veículo Q.S.P. Buquê floral: Genái, Nivus, Alba, Alegria, Jolie e Amel.",

    importantNote:
      "Uso externo. O nome Ansiedade refere-se à versão floral e não representa diagnóstico ou tratamento veterinário.",
  },

  "cosmeticos-pet-perfume-spray-filhotes": {
    about:
      "Perfume Filhotes da Linha Pet Bio Florais, de formulação suave, associado a essências florais voltadas à contenção e ao relaxamento emocional de filhotes agitados e travessos. Possui fragrância de jabuticaba, grapefruit e vanilla absoluta.",

    howToUse:
      "Borrifar diretamente sobre o pelo do pet, evitando os olhos, após o banho e/ou quando desejar, sem excessos.",

    ingredients:
      "Álcool de cereais, fragrância, propilenoglicol, Composto Floral Bio Florais, corante, conservante, água termal e veículo Q.S.P. Buquê: Genái, Nivus, Rosa Nina e Sunaia.",
  },
  "cosmeticos-pet-perfume-spray-rescue-sos": {
    about:
      "Perfume Bio Florais Pet Rescue S.O.S., associado ao composto floral da versão para momentos de mudanças e situações de conflito, como viagens, alterações de ambiente ou rotina, banho, chegada de novo animal ou criança e mudanças de tratadores. Possui notas de kiwi e lichia.",

    howToUse:
      "Borrifar diretamente sobre o pelo do pet, evitando os olhos, após o banho e/ou quando desejar, sem excessos.",

    ingredients:
      "Álcool de cereais, fragrância, propilenoglicol, Composto Floral Bio Florais, corante, conservante, água termal e veículo Q.S.P. Buquê: Pérola Azul, Luz Lilás, Zanqui, Tilândia, Violeta, Coração Róseo, Helicônia, Bungavile e Amel.",
  },
  "cosmeticos-pet-perfume-spray-tristeza-e-depressao": {
    about:
      "Perfume Bio Florais Pet Tristeza e Depressão, associado ao composto floral desenvolvido para animais apáticos, desanimados, mais reservados ou com mudanças de hábitos. Possui notas de Verbenna officinalis, capim-limão e tangerina do mato, além de óleos essenciais de capim-limão, erva-cidreira e petit grain.",

    howToUse:
      "Borrifar diretamente sobre o pelo do pet, evitando os olhos, após o banho e/ou quando desejar, sem excessos.",

    ingredients:
      "Álcool de cereais, fragrância, propilenoglicol, Composto Floral Bio Florais, corante, conservante, água termal e veículo Q.S.P. Buquê: Violeta, Lítzia, Rosa Nina, Sunaia, Pétala Igran, Solaris e Amel.",
  },
  "cosmeticos-pet-floral-de-ambiente-adestramento": {
    about:
      "Floral de Ambiente Bio Florais Pet da versão Adestramento, desenvolvido para aplicação no ambiente frequentado pelo animal, com fragrância de melancia, moranguinho silvestre e uva verde e óleos essenciais de anis, toranja e limão.",

    indication:
      "Indicado para aplicação no ambiente, caminha e locais onde o pet costuma permanecer.",

    howToUse:
      "Borrifar no ambiente do pet, em sua caminha e nos locais onde costuma permanecer, duas vezes ao dia.",

    ingredients:
      "Álcool, BHT, água termal, perfume e Composto BioFlorais.",

    importantNote:
      "Uso ambiental. Não utilizar como substituto de técnicas adequadas de adestramento ou orientação comportamental.",
  },

  "cosmeticos-pet-floral-de-ambiente-agressividade": {
    about:
      "Floral de Ambiente Bio Florais Pet Agressividade, desenvolvido para integrar ao ambiente o composto floral da versão, associado a animais com comportamentos agressivos, territorialidade e dificuldade de autocontrole. Possui aroma de melão e notas de jasmim branco.",

    howToUse:
      "Borrifar no ambiente do pet, assim como em sua caminha e nos locais onde costuma permanecer, duas vezes ao dia.",

    ingredients:
      "Álcool, BHT, água termal, perfume e Composto Bio Florais.",
  },
  "cosmeticos-pet-floral-de-ambiente-ansiedade": {
    about:
      "Floral de Ambiente Bio Florais Pet Ansiedade, associado ao composto floral da versão, buscando favorecer relaxamento emocional, calma, segurança, autodomínio e tranquilidade. Possui notas de vanilla, coco batido e alcaçuz.",

    howToUse:
      "Borrifar no ambiente do pet, assim como em sua caminha e nos locais onde costuma permanecer, duas vezes ao dia.",

    ingredients:
      "Álcool, BHT, água termal, perfume e Composto Bio Florais.",
  },
  "cosmeticos-pet-floral-de-ambiente-filhotes": {
    about:
      "Floral de Ambiente Filhotes da Linha Pet Bio Florais, de proposta suave e associado a essências florais voltadas à contenção e ao relaxamento emocional de filhotes agitados e travessos. Possui fragrância de jabuticaba, grapefruit e vanilla absoluta.",

    howToUse:
      "Borrifar no ambiente do pet, assim como em sua caminha e nos locais onde costuma permanecer, duas vezes ao dia.",

    ingredients:
      "Essências florais, álcool, BHT, água termal e perfume.",
  },
  "cosmeticos-pet-floral-de-ambiente-rescue-sos": {
    about:
      "Floral de Ambiente Bio Florais Pet da versão S.O.S., desenvolvido para integrar a proposta da versão aos ambientes frequentados pelo animal.",

    indication:
      "Indicado para aplicação no ambiente, caminha e locais onde o pet costuma permanecer.",

    howToUse:
      "Borrifar no ambiente do pet, na caminha e nos locais onde permanece, duas vezes ao dia.",

    ingredients:
      "Álcool, BHT, água termal, perfume e Composto BioFlorais.",

    importantNote:
      "Uso ambiental. S.O.S. é o nome da versão e não substitui atendimento veterinário em situações de emergência.",
  },

  "cosmeticos-pet-floral-de-ambiente-tristeza-e-depressao": {
    about:
      "Floral de Ambiente Bio Florais Pet Tristeza e Depressão, associado ao composto floral desenvolvido para animais apáticos, desanimados, mais reservados ou com alterações de hábitos. Possui notas de Verbenna officinalis, capim-limão e tangerina do mato e óleos essenciais de capim-limão, erva-cidreira e petit grain.",

    howToUse:
      "Borrifar no ambiente do pet, assim como em sua caminha e nos locais onde costuma permanecer, duas vezes ao dia.",

    ingredients:
      "Álcool, BHT, água termal, perfume e Composto Bio Florais.",
  },
  "cosmeticos-pet-spray-spray-desembaracante": {
    about:
      "O Spray Desembaraçante da Linha Pet Bio Florais foi desenvolvido para desembaraçar, perfumar e promover maciez e brilho aos pelos do animal. Contém o Composto Floral Rescue S.O.S. e fragrância com notas de kiwi e lichia.",

    howToUse:
      "Borrifar sobre os pelos, evitando os olhos, e escovar em seguida.",

    ingredients:
      "Propilenoglicol, emulsão de silicone, fragrância, conservante, água termal e veículo Q.S.P.",
  },
  "cosmeticos-pet-finalizador-silicone-finalizador": {
    about:
      "Indicado para todas as espécies. Desenvolvido para pelagens ressecadas, auxiliando na eliminação do aspecto arrepiado dos pelos. Seu silicone especial proporciona aparência saudável e luminosa sem engordurar a pelagem e auxilia na remoção de nós e no pentear. Contém o Composto Floral Rescue S.O.S., associado a situações de conflito e mudanças, e fragrância com notas de kiwi e lichia.",

    howToUse:
      "Após a lavagem do pet com o shampoo e o condicionador Bio Florais, faça a secagem e coloque algumas gotas do Silicone Finalizador Bio Florais na palma das mãos. Espalhe pelo corpo do animal.",

    ingredients:
      "Óleo de silicone, dimethicone, conservante e Composto Bio Florais.",
  },
  "cosmeticos-pet-higiene-oral-spray-para-halito-menta": {
    about:
      "Spray para Hálito Bio Florais Pet com sabor de menta, desenvolvido para auxiliar na manutenção de uma sensação de hálito fresco e integrar o cuidado bucal à rotina do pet.",

    indication:
      "Indicado para cães e gatos como produto complementar de higiene oral e cuidado do hálito.",

    howToUse:
      "Borrifar diretamente na boca do pet até quatro vezes ao dia, conforme orientação do fabricante.",

    ingredients:
      "Composto floral Bio Florais e componentes da formulação de higiene oral sabor menta, conforme rotulagem oficial do produto.",

    importantNote:
      "O produto não substitui higiene dental e avaliação veterinária.",
  },

  /*
   * ========================================================
   * HOME CARE
   * ========================================================
   */

  "home-care-aromatizador-spray-bem-estar": {
    about:
      "A linha de odorizadores Bio Florais alia a energia das essências florais ao delicado perfume das flores. O odorizador Bem Estar conduz à sensação de satisfação, bem-estar e leveza, favorecendo sensação de conforto e uma atmosfera de maior equilíbrio no ambiente.",

    howToUse:
      "Pulverizar a quantidade suficiente em materiais inertes, como sachês, ou nas roupas de banho e cama.",

    ingredients:
      "Alcohol, BHT, Parfurm (Fragrance), Aqua (Water), Butylphenyl, Methylpropional e Linalool. Buquê: Alegria, Envil, Lumina, Olga, Pérola Azul, Tilândia e Violeta.",
  },
  "home-care-aromatizador-spray-harmonia": {
    about:
      "A linha de odorizadores Bio Florais alia a energia das essências florais ao delicado perfume das flores. O Aromatizador de Ambiente Harmonia conduz à sensação de harmonia, organização e beleza, favorecendo união familiar, amizade e harmonia nos relacionamentos, além de auxiliar a comunicação, a expressão e a troca.",

    howToUse:
      "Pulverizar a quantidade suficiente em materiais inertes, como sachês, ou nas roupas de banho e cama.",

    ingredients:
      "Alcohol, BHT, Parfurm (Fragrance), Aqua (Water), Coumarin, Geraniol e Linalool. Buquê: Alamanda, Coração Róseo, Mabella, Cosmos e Envil.",
  },
  "home-care-aromatizador-spray-limpeza-e-protecao": {
    about:
      "A linha de odorizadores Bio Florais alia a energia das essências florais ao delicado perfume das flores. O odorizador Limpeza e Proteção conduz à sensação de limpeza e proteção, auxiliando na harmonização e reestruturação do ambiente.",

    howToUse:
      "Pulverizar a quantidade suficiente em materiais inertes, como sachês, ou nas roupas de banho e cama.",

    ingredients:
      "Alcohol, BHT, Parfurm (Fragrance), Aqua (Water), Alpha-Isomethyl, Butylphenyl, Methylpropional, Citral, Citronellol, Geraniol, Hexyl, Cinnamal e Linalool. Buquê: Buganville, Jolie, Luz Lilás, Peregrina, Virtus e Zanqui.",
  },
  "home-care-aromatizador-spray-reequilibrio-do-ambiente": {
    about:
      "A linha de odorizadores Bio Florais alia a energia das essências florais ao delicado perfume das flores. O Aromatizador Reequilíbrio do Ambiente conduz à sensação de paz, buscando harmonizar e balancear a energia interna com o ambiente externo, favorecendo sensação de confiança e amparo.",

    howToUse:
      "Pulverizar a quantidade suficiente em materiais inertes, como sachês, ou nas roupas de banho e cama.",

    ingredients:
      "Alcohol, BHT, Parfurm (Fragrance), Aqua (Water), Alpha-Isomethyl-Ion-One, Hexyl Cinnamal, Hydroxyisohexyl-3-Cyclohexene Carboxaldehyde, D-Limonene e Linalool. Buquê: Alegria, Acalento, Helicônia, Virtus, Luz Lilás, Rosa Nina, Tigrídia e Sunaia.",
  },
  "home-care-aromatizador-spray-serenidade": {
    about:
      "A linha de odorizadores Bio Florais alia a energia das essências florais ao delicado perfume das flores. O Aromatizador Serenidade possui aroma suave e essências florais voltadas à sensação de serenidade, tranquilidade e coragem para agir com clareza diante das dificuldades, favorecendo paz interior, paciência, quietude, tolerância e suavidade.",

    howToUse:
      "Pulverizar a quantidade suficiente em materiais inertes, como sachês, ou nas roupas de banho e cama.",

    ingredients:
      "Alcohol, BHT, Parfurm (Fragrance), Aqua (Water), Butylphenyl, Methylpropional e D-Limonene. Buquê: Alba, Áurio, Genai, Giaguanto, Nivus, Pétala Igran e Solaris.",
  },
  "home-care-sabonete-liquido-alegria": {
    about:
      "A linha de sabonetes Bio Florais alia a energia das essências florais à qualidade do extrato natural. O Sabonete Líquido Alegria contém essências florais Bio Florais do composto Sensação de Tristeza e Depressão e Extrato de Ginseng, proporcionando uma experiência de cuidado e um toque estimulante para a pele.",

    indication:
      "Indicado para higiene das mãos e da pele, associado à proposta sensorial da versão Alegria.",

    howToUse:
      "Aplicar o produto na palma das mãos molhadas e massagear. Enxaguar a seguir. Pode ser usado várias vezes ao dia.",

    importantNote:
      "Uso externo.",
  },
  "home-care-sabonete-liquido-ansiedade": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para a higiene cotidiana da pele, associado à experiência sensorial da versão Ansiedade.",

    indication:
      "Indicado para higiene diária das mãos e da pele, transformando a limpeza em um momento de autocuidado.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. O nome Ansiedade refere-se ao conceito da versão e não representa tratamento de transtorno de ansiedade.",
  },

  "home-care-sabonete-liquido-energizante": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para limpeza da pele, associado a uma experiência sensorial inspirada em energia e vitalidade.",

    indication:
      "Indicado para higiene diária das mãos e da pele.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar bem.",

    importantNote:
      "Uso externo. O termo Energizante descreve a proposta sensorial do produto e não representa efeito estimulante fisiológico.",
  },

  "home-care-sabonete-liquido-hidratante": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para higiene diária da pele, com proposta de limpeza associada a uma sensação de cuidado e conforto.",

    indication:
      "Indicado para higiene cotidiana das mãos e da pele.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. Em caso de irritação ou sensibilidade, suspender o uso.",
  },

  "home-care-sabonete-liquido-harmonia-interior": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para a higiene diária da pele e associado ao conceito sensorial de Harmonia Interior.",

    indication:
      "Indicado para higiene das mãos e da pele e para quem aprecia transformar a rotina de cuidado em uma experiência sensorial.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente e enxaguar completamente.",

    importantNote:
      "Uso externo. Harmonia Interior representa o conceito da versão e não constitui alegação terapêutica.",
  },

  "home-care-sabonete-liquido-reequilibrio-dos-chakras": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para higiene cotidiana da pele e associado à experiência sensorial da versão Reequilíbrio dos Chakras.",

    indication:
      "Indicado para higiene diária e para pessoas que apreciam incorporar conceitos de equilíbrio e autocuidado à rotina.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. A referência aos chakras possui caráter simbólico e sensorial e não representa efeito médico ou fisiológico.",
  },

  "home-care-sabonete-liquido-refrescante": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para limpeza da pele, associado a uma experiência sensorial de frescor e renovação.",

    indication:
      "Indicado para higiene diária das mãos e da pele, especialmente para quem aprecia uma sensação refrescante durante o uso.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. O termo Refrescante descreve a experiência sensorial do produto.",
  },

  "home-care-sabonete-liquido-relaxante": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para higiene diária da pele e associado a uma experiência sensorial inspirada em tranquilidade e relaxamento.",

    indication:
      "Indicado para higiene cotidiana das mãos e da pele, especialmente em momentos em que se deseja uma experiência sensorial mais tranquila.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear até formar espuma e enxaguar bem.",

    importantNote:
      "Uso externo. O termo Relaxante representa a proposta sensorial da versão; o produto não é sedativo nem medicamento.",
  },

  "home-care-sabonete-liquido-rescue-sos": {
    about:
      "Sabonete Líquido Bio Florais desenvolvido para higiene diária da pele e associado à experiência sensorial da versão S.O.S..",

    indication:
      "Indicado para higiene cotidiana das mãos e da pele.",

    howToUse:
      "Aplicar sobre a pele úmida, massagear suavemente até formar espuma e enxaguar completamente.",

    importantNote:
      "Uso externo. S.O.S. é o nome conceitual da versão e não representa produto de emergência ou tratamento.",
  },
};

export function getProductEditorialContent(
  slug: string
) {
  return (
    productEditorialContent[
      slug
    ] ?? null
  );
}




























































