// src/data/guias.js
// Conteúdo dos guias públicos do Draft Play. Dados puros (sem JSX, sem TypeScript).
// Cada bloco: { h2, p: [...], ul: [...], media: [...] }  (todos opcionais, menos h2)
// Datas em ISO (YYYY-MM-DD). Atualize `updated` quando revisar o texto.

export const GUIAS = [
  {
    slug: "como-sortear-times-equilibrados-no-baba",
    title: "Como sortear times de futebol equilibrados: passo a passo",
    description:
      "Como sortear times de futebol equilibrados: níveis, método da serpentina com exemplo, goleiros, reservas, convidados e regras para evitar reclamação.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "Todo organizador de baba já viveu isso: o sorteio sai, um time fica cheio de craques e o outro vira treino de goleada. A reclamação começa no segundo jogo e, na semana seguinte, metade do grupo não aparece. Este guia mostra por que o sorteio no papelzinho falha, como avaliar os jogadores sem criar caso e como distribuir os times de um jeito que qualquer um consegue conferir. Tem um exemplo completo com números, para você ver o método funcionando antes de usar.",
    sections: [
      {
        h2: "Por que o sorteio no papelzinho costuma falhar",
        p: [
          "Tirar nomes de um chapéu é justo no processo, mas não no resultado. Com dez ou doze jogadores, a chance de juntar os melhores no mesmo time é grande, e basta uma vez para o jogo perder a graça. O contrário também acontece: um time sem ninguém que segure a bola, tomando a bola o jogo inteiro.",
          "A escolha por capitães parece mais equilibrada, mas cria outros problemas. Os últimos escolhidos ficam constrangidos, e o capitão tende a escolher primeiro os amigos, não os melhores. Em grupos pequenos, isso se repete toda semana e vira motivo de saída.",
          "O que funciona de verdade é um critério que não dependa de sorte nem de simpatia: saber o nível aproximado de cada jogador e distribuir com uma regra fixa, que todo mundo entende e pode refazer na mão se quiser conferir.",
        ],
      },
      {
        h2: "Passo 1: defina um nível para cada jogador",
        p: [
          "O equilíbrio começa por saber quem é quem. Notas de 0 a 10 geram discussão sobre décimos (“ele é 7 ou 7,5?”) e ninguém consegue sustentar essa precisão. Use apenas três categorias: abaixo da média, na média e acima da média. São fáceis de votar e difíceis de contestar.",
          "A palavra “média” é sempre em relação ao seu grupo, não ao futebol em geral. O melhor jogador do baba de terça é “acima da média” ali, mesmo que em outro grupo fosse só mediano. O que importa é a comparação entre quem joga junto.",
          "Evite que o organizador decida sozinho. Quando o grupo vota, o resultado reflete a opinião de quem joga ao lado de cada um. Se houver quatro ou mais votos por jogador, descarte o mais alto e o mais baixo: isso impede que uma implicância ou um favor entre amigos pese no resultado.",
          "Revise os níveis de tempos em tempos. Quem voltou de lesão, quem melhorou muito ou quem parou de treinar muda de categoria. Uma revisão a cada um ou dois meses é suficiente para o grupo continuar achando o sorteio justo.",
        ],
      },
      {
        h2: "Passo 2: trate os goleiros primeiro",
        p: [
          "Goleiro é a posição que mais desequilibra um time quando mal distribuída. Se um time tem um goleiro que fecha o gol e o outro põe um jogador de linha improvisado, o placar já está decidido antes da bola rolar.",
          "Por isso, decida antes do sorteio como o goleiro entra na conta. Há três formas comuns, e cada grupo escolhe a que combina com o seu baba:",
        ],
        ul: [
          "Goleiro conta como um dos jogadores do time: com cinco por time, cada time tem um goleiro e quatro de linha. É o mais simples para quem joga em quadra pequena.",
          "Goleiro em vaga à parte: ele nunca entra na conta dos jogadores de linha. Cada time tem cinco de linha mais um goleiro, o que deixa o time com um jogador a mais.",
          "Goleiro da quadra, em fila: se houver exatamente um goleiro por time, cada um fica fixo no seu time; se não, os goleiros formam uma fila da quadra, fora dos times. Serve para quem tem goleiros que atendem o baba inteiro, sem pertencer a um lado.",
        ],
      },
      {
        h2: "Passo 3: distribua em serpentina",
        p: [
          "Com os níveis definidos, ordene os jogadores de linha do mais forte ao mais fraco e distribua assim, com dois times: o primeiro vai para o A, o segundo para o B, o terceiro também para o B, o quarto volta para o A, e assim sucessivamente (A, B, B, A, A, B, B, A…). Com três ou mais times, o princípio é o mesmo: vai de A até o último time e volta até o A, como uma cobra.",
          "A graça da serpentina está na inversão. Se você distribuísse sempre na mesma ordem (A, B, A, B), o time A receberia o melhor de cada par e ficaria sistematicamente na frente. Ao inverter a cada rodada, a vantagem de quem escolhe primeiro é compensada logo em seguida.",
          "Dentro de um mesmo nível, a ordem deve ser aleatória. Assim, dois jogadores “na média” não ficam sempre juntos nem sempre separados: o sorteio muda de uma semana para outra e o grupo não enjoa de ver os mesmos times.",
        ],
      },
      {
        h2: "Exemplo completo: dez jogadores, dois times",
        p: [
          "Imagine um baba com dez jogadores, cinco por time, com o goleiro contando como um dos cinco. Dois são goleiros (Marcos e Léo, ambos na média, nível 2). Os oito de linha têm estes níveis: Bruno 3, Caio 3, Diego 2, Eduardo 2, Fábio 2, Gui 1, Hugo 1 e Igor 1.",
          "Primeiro, os goleiros: Marcos vai para o time A e Léo para o time B. Depois, os de linha em serpentina, do nível mais alto ao mais baixo: Bruno (3) para o A, Caio (3) para o B, Diego (2) para o B, Eduardo (2) para o A, Fábio (2) para o A, Gui (1) para o B, Hugo (1) para o B e Igor (1) para o A.",
          "Resultado: o time A fica com Marcos, Bruno, Eduardo, Fábio e Igor, somando 10 pontos de nível (2 + 3 + 2 + 2 + 1). O time B fica com Léo, Caio, Diego, Gui e Hugo, somando 9 (2 + 3 + 2 + 1 + 1). Cada time tem um goleiro, um craque, jogadores medianos e iniciantes. A diferença é de um ponto, o que é bem pouco.",
          "Note que a serpentina não promete times idênticos. Com poucos jogadores, uma pequena diferença na soma pode aparecer, e isso é normal. O que ela garante é que ninguém fica com os três melhores de uma vez.",
        ],
      },
      {
        h2: "Passo 4: o que fazer quando sobra (ou falta) gente",
        p: [
          "Raramente o número de jogadores fecha certinho. Com 17 jogadores de linha e cinco por time, por exemplo, dá para formar três times de cinco e sobram dois. Antes de sortear, o grupo precisa decidir o que fazer com essa sobra, e manter a regra de uma semana para outra. Há três saídas comuns.",
        ],
        ul: [
          "Reserva: os times ficam fechados com cinco, e quem sobrar aguarda como reserva, entrando quando alguém faltar, atrasar ou se machucar. É o mais justo em campo, mas quem sobra pode ficar sem jogar.",
          "Incompleto: os times são formados mesmo sem completar, e a falta fica concentrada em um só time, o último, que pede suplentes emprestados de outros times. No exemplo dos 17, ficam 5 + 5 + 5 + 2, e o último time pede três suplentes. Para que esse time não saia fraco, ele deve receber jogadores de todos os níveis; se sobrar só um jogador, ele é escolhido ao acaso.",
          "Dividir a falta: todos jogam e a falta é repartida entre os times, por exemplo todos com um jogador a menos. Ninguém fica de fora e nenhum time carrega sozinho a desvantagem.",
        ],
        },
      {
        h2: "Passo 5: convidados avulsos",
        p: [
          "Todo baba tem o amigo de um amigo que aparece só naquele dia. Como ninguém sabe como ele joga, o mais prático é o organizador definir um nível na hora, usando o mesmo critério dos demais, e perguntar ao amigo que o trouxe como ele joga. O convidado participa do sorteio sem precisar passar por votação do grupo.",
          "Se o convidado se mostrar muito melhor ou pior do que o nível dado, anote e ajuste na próxima vez em que ele aparecer. Mudar de time no meio do jogo por causa disso costuma gerar mais confusão do que resolve.",
        ],
      },
      {
        h2: "Quando alguns jogadores precisam (ou não podem) ficar juntos",
        p: [
          "Todo grupo tem casos especiais. Pai e filho que preferem jogar no mesmo time, dois amigos que chegam e saem juntos de carro, ou o trio que sempre se junta e sempre ganha. Também existe o oposto: jogadores que, juntos, desequilibram o jogo ou que o grupo prefere separar por um tempo.",
          "O jeito mais simples de lidar com isso é transformar o combinado em regra antes do sorteio, em vez de trocar gente na quadra depois. Há dois tipos: “juntos”, em que os jogadores ficam sempre no mesmo time, e “separados”, em que nunca caem no mesmo time. A regra vale para um grupo de duas ou mais pessoas, então um trio que não pode se juntar é uma única regra, e não três pares.",
          "Regras demais atrapalham o equilíbrio, porque limitam as combinações possíveis. Use só as que o grupo realmente precisa e revise de tempos em tempos. Algumas regras também podem ser impossíveis de cumprir: com três times, por exemplo, no máximo três jogadores conseguem ficar separados. E dois jogadores que precisam ficar juntos no mesmo time e também separados em outra regra geram contradição. Vale conferir isso antes de sortear.",
        ],
      },
      {
        h2: "Passo 6: mostre o resultado para todos",
        p: [
          "Sorteio justo também precisa parecer justo. Publique os times no grupo antes do jogo, com o nome de cada jogador, para que ninguém descubra a escalação só na quadra. Se alguém reclamar, o organizador pode refazer o sorteio uma única vez, e somente se todos concordarem antes de ver o novo resultado.",
          "Evite sortear de novo até sair um resultado que agrade a você. Se o sorteio for repetido muitas vezes, o grupo perde a confiança de que ele é realmente imparcial.",
        ],
      },
      {
        h2: "Como fazer isso no Sorteador do Draft Play",
        p: [
          "O Sorteador de times equilibrados faz os passos acima direto no navegador, sem cadastro. Você pode usá-lo mesmo que não use o resto do app.",
          "Para montar a lista, adicione os jogadores um a um ou cole a lista do grupo de WhatsApp, um por linha. Só o nome já basta: “1. João” entra como jogador de linha, na média. Para trazer tudo preenchido, use o formato “1. João - Linha - 2”, onde o último número é o nível (1 abaixo da média, 2 na média, 3 acima da média) e a posição é Linha ou Goleiro. Nomes repetidos são ignorados e a lista fica salva no seu navegador para não se perder ao recarregar a página.",
          "Se houver combinados especiais, use o painel “Restrições (opcional)” logo abaixo da lista, com o botão “+ Nova”. Escolha “Juntos” ou “Separados” e marque os jogadores da regra, de dois em diante. As restrições ficam salvas só no seu navegador, como a lista; se você remove um jogador, ele sai das regras, e uma regra que fica com menos de dois jogadores desaparece. Depois do sorteio, a ferramenta informa se todas as restrições foram respeitadas ou avisa qual não foi possível cumprir.",
          "Depois, defina quantos jogam por time e escolha o que fazer se sobrar gente: Reserva, Incompleto ou Dividir a falta. Escolha também como o goleiro entra no sorteio: Fila da quadra, Conta no time ou Vaga à parte. Um aviso na própria tela, “Como vai ficar”, mostra a divisão antes de sortear (por exemplo, com 17 jogadores de linha: 5 + 5 + 5 + 2, e o último time pede três suplentes de outros times). Ao sortear, os goleiros são distribuídos primeiro e os demais seguem em serpentina, com ordem aleatória dentro de cada nível. Cada time mostra a soma de níveis, para você conferir o equilíbrio. Dá para sortear de novo quantas vezes quiser, mas lembre do passo 6.",
          "Com o resultado na tela, você pode copiar os times para colar no grupo ou gerar uma imagem para compartilhar. Também é possível abrir a partida com os times já carregados, com placar, cronômetro e fila de times para saber quem entra depois de cada jogo.",
          "Se todos os jogadores estiverem com o mesmo nível, a ferramenta avisa que o sorteio será praticamente aleatório, porque não há como equilibrar sem diferença de nível. Ajuste a lista e sorteie de novo.",
        ],
      },
      {
        h2: "Erros comuns que desequilibram o sorteio",
        ul: [
          "Dar o mesmo nível para todo mundo por educação. Sem diferença, a serpentina não tem o que equilibrar.",
          "Avaliar pelo que o jogador já foi, e não pelo que joga hoje.",
          "Deixar o próprio organizador definir o nível de seus amigos mais próximos.",
          "Esquecer os goleiros e sortear tudo junto, deixando um time sem ninguém no gol.",
          "Refazer o sorteio até sair um resultado que agrade.",
          "Mudar a regra de reserva de uma semana para outra sem avisar o grupo.",
        ],
      },
      {
        h2: "Checklist rápido para o próximo baba",
        ul: [
          "Combine antes quantos jogadores por time e como funciona a reserva.",
          "Use três níveis de jogador, e não notas detalhadas.",
          "Deixe o grupo votar o nível, descartando os votos extremos quando houver quatro ou mais.",
          "Distribua os goleiros primeiro, um por time.",
          "Distribua os demais em serpentina, do mais forte ao mais fraco.",
          "Defina o nível dos convidados avulsos na hora, com o mesmo critério.",
          "Registre como regra os jogadores que precisam ficar juntos ou separados, sem trocar gente na quadra.",
          "Publique os times antes do jogo e só refaça o sorteio com acordo de todos.",
          "Revise os níveis a cada um ou dois meses.",
        ],
      },
      {
        h2: "Quando usar o app completo",
        media: [
          {
            src: "/marketing/app-sorteio.webp",
            alt: "Assistente de sorteio do Draft Play listando os jogadores confirmados e os convidados do dia",
            caption: "O assistente reúne confirmados e convidados antes de montar os times.",
            width: 540,
            height: 897,
          },
          {
            src: "/marketing/sorteio-times-guia.webp",
            alt: "Configuração do sorteio de times no Draft Play, com jogadores cadastrados e número de jogadores por time",
            caption: "Você define quantos jogam por time e o app distribui em serpentina pelo nível.",
          },
        ],
        p: [
          "O Sorteador público resolve o sorteio do dia. Se o seu baba é recorrente, o Draft Play completo guarda o grupo, a lista de presença, o histórico de partidas, o ranking e o financeiro, e usa os níveis votados pelo próprio grupo no sorteio dos confirmados.",
        ],
      },
    ],
  },

  {
    slug: "como-organizar-a-lista-de-presenca-do-baba",
    title: "Lista de presença para baba: como organizar e confirmar",
    description:
      "Como montar a lista de presença do baba: vagas, prazo de confirmação, reservas, faltas, atrasos e convidados, com regras prontas e uma mensagem para copiar.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "A confirmação de presença no grupo de WhatsApp é a maior fonte de dor de cabeça de quem organiza baba: mensagens perdidas, “vou, mas talvez” e gente que some na hora do jogo. O resultado é quadra com gente a menos, a mais, ou o organizador correndo para achar substituto. Este guia mostra como montar uma lista de presença que dá previsibilidade, com regras simples que o grupo aceita, uma mensagem pronta para copiar e um passo a passo para tratar faltas, atrasos e convidados.",
    sections: [
      {
        h2: "O problema da confirmação solta no grupo",
        p: [
          "Quando a presença é confirmada no meio de dezenas de mensagens, o organizador precisa reler a conversa, contar nomes e lembrar quem disse “talvez”. Qualquer descuido vira baba com gente a menos, ou a mais, e discussão sobre quem chegou primeiro e quem tinha vaga garantida.",
          "O segundo problema é a falta de compromisso. Responder “bora” custa nada, e desistir na última hora também parece custar nada, mas quem fica na quadra sente o efeito: um time incompleto, jogo corrido e gente que perde a vontade de voltar. Uma lista bem organizada resolve os dois problemas ao mesmo tempo, porque deixa claro quem está dentro, quem está na espera e o que acontece em cada caso.",
        ],
      },
      {
        h2: "Passo 1: fixe dia, hora, local e número de vagas",
        p: [
          "O baba com horário certo cria hábito. Quando todo mundo sabe que o jogo é na terça às 20h, a confirmação vira rotina e a lista fecha mais rápido. Mudanças de horário devem ser exceção e avisadas com antecedência, não no dia.",
          "Defina também o número de vagas, porque é ele que separa quem joga de quem fica na reserva. A conta é simples: multiplique a quantidade de times pelo número de jogadores de cada um. Dois times de cinco, com o goleiro contando como um dos cinco, fecham dez vagas. Três times de cinco fecham quinze. Se o grupo usa goleiro em vaga à parte, some um por time.",
          "Escreva o número no topo da lista. Com o limite visível, ninguém se surpreende quando o décimo primeiro a confirmar entra na reserva.",
        ],
      },
      {
        h2: "Passo 2: defina um prazo e uma regra de confirmação",
        p: [
          "Sem prazo, a confirmação vai até a hora do jogo. Estabeleça um limite, por exemplo até duas ou três horas antes do início, e deixe claro que quem não confirmar até lá entra na reserva. Isso estimula resposta e dá ao organizador tempo para chamar substitutos.",
          "Combine também o que significa confirmar. A regra mais simples é: confirmou, é compromisso. Quem precisar desistir avisa o quanto antes, e a vaga vai para o primeiro da reserva. “Talvez” não conta como confirmação e fica fora da lista até virar “vou” ou “não vou”.",
        ],
      },
      {
        h2: "Passo 3: tenha sempre uma lista de reservas",
        p: [
          "Faltas acontecem. Em vez de sair correndo para achar alguém, mantenha uma fila de reservas ordenada pela ordem de confirmação. Quando alguém desiste, o primeiro da fila entra automaticamente e o jogo não começa desfalcado.",
          "A ordem precisa ser transparente. Se todos veem a fila, ninguém reclama de favorecimento. Evite critérios subjetivos, como “fulano é mais amigo do organizador”: a regra de quem confirmou primeiro é a mais aceita, justamente porque qualquer um consegue conferir.",
          "Vale dar um incentivo para quem fica na reserva e aparece mesmo assim, por exemplo prioridade na lista do jogo seguinte. Quem vai à quadra sem garantia de jogar demonstra compromisso com o grupo.",
        ],
      },
      {
        h2: "Passo 4: faltas, atrasos e desistências de última hora",
        p: [
          "Toda regra sobre faltas e atrasos deve ser combinada antes do primeiro problema, quando ninguém está irritado com ninguém. Algumas que costumam funcionar:",
        ],
        ul: [
          "Registre as faltas sem aviso: o histórico ajuda o grupo a decidir, com justiça, quem tem prioridade nas vagas.",
          "Combine a regra do atraso: se o jogador não chegou até o início da primeira partida do time dele, o primeiro da reserva joga no lugar, e quem chegou depois entra na próxima.",
          "Defina o que é aviso com antecedência. Avisar com algumas horas de margem é diferente de desistir com o jogo em andamento.",
          "Trate a segunda falta sem aviso seguida como motivo para o jogador passar ao fim da fila de confirmação por um tempo.",
          "Mantenha o contador de faltas visível só para quem organiza, para não expor ninguém no grupo.",
        ],
      },
      {
        h2: "Passo 5: convidados avulsos",
        p: [
          "Todo baba tem o amigo de um amigo que aparece só naquele dia. Quem vem como convidado de alguém entra na lista do dia, mas depois dos membros fixos: a prioridade das vagas é de quem faz parte do grupo.",
          "O convidado também deve ser avisado das regras antes de chegar: horário, valor a pagar e o fato de que pode ficar na reserva. Isso evita a surpresa de ficar de fora e o constrangimento de quem o trouxe. Convidados avulsos entram na lista do dia, mas não precisam entrar no ranking do grupo, o que evita que o histórico seja contaminado por quem apareceu uma única vez.",
        ],
      },
      {
        h2: "Modelo de mensagem para o grupo",
        p: [
          "Para não reescrever tudo a cada semana, fixe uma mensagem padrão no grupo e apenas atualize a data. Um exemplo de estrutura, que você pode adaptar:",
        ],
        ul: [
          "Baba de terça, 20h, na quadra do bairro. Vagas: 10, com 2 goleiros.",
          "Confirme até as 17h respondendo “vou”. Quem não responder até lá vai para a reserva.",
          "Desistência: avise o quanto antes, e a vaga passa para o primeiro da reserva, na ordem de confirmação.",
          "Atraso: se chegar depois do início da primeira partida do seu time, o reserva joga no seu lugar.",
          "Convidados: avise quem trouxe e o valor; entram depois dos membros fixos.",
        ],
      },
      {
        h2: "Erros comuns que bagunçam a lista",
        ul: [
          "Aceitar “talvez” como confirmação e deixar a vaga em aberto até a hora do jogo.",
          "Mudar a ordem da reserva por preferência pessoal, sem avisar o grupo.",
          "Não ter limite de vagas escrito, o que gera discussão sobre quem entrou primeiro.",
          "Deixar a lista misturada com conversas e figurinhas, sem um local único para conferir.",
          "Não registrar faltas, e assim tratar o faltoso crônico igual a quem faltou uma vez por motivo real.",
          "Aplicar regras diferentes para amigos do organizador.",
        ],
      },
      {
        h2: "Como usar o Organizador de lista de presença gratuito",
        p: [
          "O Draft Play tem uma ferramenta gratuita para quem quer organizar a lista sem criar conta: o Organizador de lista de presença. Você cola a lista do grupo, marca quem confirmou e vê, em seguida, os confirmados, os reservas e quantos times é possível formar. Os dados ficam no seu navegador e a ferramenta funciona bem como um quadro de controle no dia do jogo.",
          "Depois de fechar a lista, é fácil levar os confirmados direto para o Sorteador de times equilibrados e montar os times com níveis e posição de cada jogador.",
        ],
      },
      {
        h2: "Como o Draft Play ajuda no baba recorrente",
        media: [
          {
            src: "/marketing/app-baba.webp",
            alt: "Painel do baba no Draft Play mostrando quanto falta para o próximo jogo, a agenda da semana e quem faz parte do grupo",
            caption: "Próximo jogo, agenda e lista de membros no mesmo painel.",
            width: 540,
            height: 897,
          },
        ],
        p: [
          "No Draft Play completo, os participantes confirmam presença em tempo real, a reserva é montada automaticamente e há checagem de presença antes da primeira partida de cada time. Se alguém faltar, o primeiro da reserva assume a vaga, sem que o organizador precise recontar mensagens.",
        ],
      },
      {
        h2: "Checklist da lista de presença",
        ul: [
          "Dia, hora, local e número de vagas escritos no topo da mensagem.",
          "Prazo de confirmação definido, com “talvez” fora da lista.",
          "Fila de reservas ordenada por ordem de confirmação e visível para todos.",
          "Regras de atraso, falta e desistência combinadas por escrito.",
          "Convidados entram depois dos membros fixos e conhecem as regras antes de chegar.",
          "Mensagem padrão fixada no grupo, atualizada a cada semana.",
        ],
      },
    ],
  },

  {
    slug: "como-cobrar-mensalidade-e-rateio-da-quadra",
    title: "Mensalidade do baba: como cobrar e ratear a quadra",
    description:
      "Como cobrar a mensalidade do baba e ratear a quadra: mensalidade ou rateio por jogo, cálculo com exemplo, Pix, atrasados e prestação de contas.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "Falar de dinheiro é o momento mais desconfortável de qualquer grupo de amigos. Quem organiza o baba acaba fazendo papel de cobrador, e quem paga atrasado sente-se constrangido. Com regras claras, uma conta simples e um registro aberto, a cobrança deixa de ser problema. Neste guia você compara mensalidade e rateio por jogo, vê um exemplo com números, aprende a organizar o Pix e a prestar contas sem climão.",
    sections: [
      {
        h2: "Mensalidade ou rateio por jogo?",
        p: [
          "Na mensalidade, cada jogador paga um valor fixo por mês, independentemente de quantas vezes foi. É mais simples de controlar e dá previsibilidade para pagar a quadra, mas pode parecer injusta para quem falta bastante. Funciona melhor em grupos fixos, em que quase todos jogam toda semana.",
          "No rateio por jogo, o custo da quadra é dividido entre quem realmente jogou naquele dia. É mais justo, porém exige que alguém faça a conta todas as semanas e que os jogadores paguem a cada jogo. Funciona melhor quando a presença varia muito ou quando o grupo usa quadras diferentes.",
          "Muitos grupos misturam os dois: mensalidade para os fixos, que garante o caixa, e valor avulso para os convidados e para quem joga eventualmente.",
        ],
      },
      {
        h2: "Como calcular o valor: um exemplo com números",
        p: [
          "Some os custos fixos do mês e divida pelo número de jogadores que vão pagar. Imagine um baba que aluga a quadra por R$ 600 por mês (quatro jogos de R$ 150), gasta R$ 60 em água e R$ 40 em bolas e coletes ao longo do mês. O custo total é de R$ 700. Com 14 jogadores fixos, a mensalidade fica em R$ 50 por pessoa.",
          "No rateio por jogo, o raciocínio é o mesmo, mas a conta é semanal. Se a quadra custa R$ 150 e jogam 12 pessoas, cada uma paga R$ 12,50. Se aparecerem só 10, o valor sobe para R$ 15. É por isso que muitos grupos arredondam para cima, por exemplo para R$ 13 ou R$ 15, e guardam a sobra em caixa.",
          "Uma boa prática é reservar uma margem, em torno de 5% a 10% do total, para imprevistos como bola furada, reajuste da quadra ou um jogo cancelado em que ainda haja taxa. Essa margem precisa ser conhecida do grupo, para que ninguém ache que o organizador está lucrando.",
        ],
      },
      {
        h2: "Deixe a regra por escrito",
        p: [
          "A maioria das brigas por dinheiro nasce de regras faladas e entendidas de formas diferentes. Escreva e fixe no grupo os pontos principais:",
        ],
        ul: [
          "Valor e data de vencimento da mensalidade, ou o valor do rateio por jogo.",
          "Chave Pix única para todos os pagamentos, de preferência a de quem faz o papel de tesoureiro do grupo.",
          "O que acontece com quem atrasa, por exemplo ficar na reserva até regularizar.",
          "Como os convidados avulsos pagam e quanto.",
          "O que acontece quando o jogo é cancelado por chuva ou por falta de gente.",
          "Quem pode pedir isenção ou desconto, e por qual motivo.",
        ],
      },
      {
        h2: "Como lidar com quem atrasa",
        p: [
          "Atraso no pagamento é inevitável, e a forma de tratá-lo define o clima do grupo. A primeira medida é lembrar de modo neutro e privado: uma mensagem direta, sem expor o jogador no grupo. A maioria das pessoas esquece e paga em seguida.",
          "Se o atraso se repetir, aplique a regra combinada. A mais comum é passar o jogador para a reserva até quitar, e não impedi-lo de aparecer. O importante é que a consequência valha para todos, inclusive para os amigos do organizador, e que seja avisada antes.",
          "Evite cobranças em público e piadas sobre quem deve. Dinheiro, para a maioria das pessoas, é assunto delicado, e a pressão pública afasta mais do que ajuda.",
        ],
      },
      {
        h2: "Use Pix e guarde o comprovante",
        p: [
          "O Pix resolveu boa parte do problema, mas ainda é preciso conferir quem pagou. Peça o comprovante ou use uma cobrança com QR code, de forma que cada pagamento fique associado a um jogador e a um período.",
          "Se vários jogadores pagam para uma única chave, o organizador precisa conferir o extrato com o nome de quem pagou. Para evitar confusão, peça que o pagamento venha identificado, com o nome do jogador na mensagem do Pix, e anote cada recebimento no mesmo dia.",
        ],
      },
      {
        h2: "Transparência: um caixa que todos podem ver",
        p: [
          "O que gera desconfiança é a falta de informação. Mostre quanto foi arrecadado, quanto foi gasto e qual é o saldo atual. Quando o grupo vê as contas, ninguém precisa pedir explicações, e o organizador fica protegido de insinuações.",
          "Uma prestação de contas mensal de poucas linhas é suficiente: total arrecadado, lista de despesas com os valores, saldo e quem está em atraso, se o grupo concordar em divulgar isso. Mesmo um registro simples, em planilha, já elimina a maior parte das dúvidas.",
        ],
      },
      {
        h2: "Despesas comuns do baba",
        p: [
          "Além do aluguel da quadra, vale prever outros custos para a mensalidade não ficar curta:",
        ],
        ul: [
          "Água e gelo para os jogos.",
          "Bolas, coletes, bomba de ar, rede e material de sorteio.",
          "Árbitro, quando o grupo contrata alguém para apitar.",
          "Taxa de reserva e multas por cancelamento de horário.",
          "Confraternização de fim de ano ou de campeonato, se o grupo decidir pagar do caixa.",
        ],
      },
      {
        h2: "Erros comuns na cobrança do baba",
        ul: [
          "Misturar o dinheiro do baba com a conta pessoal sem nenhum registro.",
          "Cobrar valores diferentes de quem joga a mesma coisa, sem explicação.",
          "Não ter regra para jogos cancelados, e assim discutir devolução caso a caso.",
          "Dar desconto informal para amigos, o que gera ressentimento nos demais.",
          "Deixar o caixa sem margem e precisar cobrar valor extra de uma hora para outra.",
          "Não anotar quem pagou, e depender da memória do tesoureiro.",
        ],
      },
      {
        h2: "Ferramentas gratuitas para fazer a conta",
        p: [
          "O Draft Play oferece duas ferramentas gratuitas para este assunto. A Calculadora de divisão de despesas divide quadra, árbitro, água e extras entre os pagantes, e é útil para o rateio de cada jogo. O Modelo de controle financeiro organiza mensalidades, outras receitas e despesas do baba, mostra o saldo e permite baixar em CSV ou imprimir uma folha para fixar no grupo.",
        ],
      },
      {
        h2: "Como o Draft Play ajuda",
        media: [
          {
            src: "/marketing/app-caixa.webp",
            alt: "Tela financeira do Draft Play com o valor arrecadado, as despesas e o saldo do caixa do baba",
            caption: "Arrecadado, despesas e saldo, com botões para nova cobrança e nova despesa.",
            width: 540,
            height: 897,
          },
        ],
        p: [
          "O Draft Play tem uma tela financeira com caixa do baba, valor arrecadado, despesas e saldo atual, além de cobranças via Pix com QR code dentro do app. Assim, mensalidade e rateio ficam no mesmo lugar da lista de presença.",
        ],
      },
      {
        h2: "Checklist da cobrança",
        ul: [
          "Escolha mensalidade, rateio por jogo ou um modelo misto.",
          "Calcule o valor com os custos do mês e uma margem para imprevistos.",
          "Escreva a regra: valor, vencimento, Pix, atraso, convidados e cancelamento.",
          "Registre cada pagamento no mesmo dia, com o nome de quem pagou.",
          "Mostre o caixa ao grupo todo mês.",
          "Aplique as regras de forma igual para todos.",
        ],
      },
    ],
  },

  {
    slug: "regras-de-goleiro-e-reserva-no-baba",
    title: "Regras de goleiro no baba: fixo, rodízio e reserva",
    description:
      "Como combinar as regras de goleiro e reserva no baba: goleiro fixo, rodízio ou fila da quadra, ordem da reserva, o que fazer quando sobra ou falta gente.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "Goleiro e reserva são os dois assuntos que mais geram discussão em baba. Quem fica no gol, quem entra quando alguém falta, o que fazer com o jogador que sobrou: sem regra combinada, cada jogo vira uma negociação. A saída é decidir tudo antes da bola rolar. Este guia apresenta os modelos mais comuns de goleiro, as formas de tratar a reserva e as opções para quando o número de jogadores não fecha, com orientações para escolher o que combina com o seu grupo.",
    sections: [
      {
        h2: "O goleiro fixo por time",
        p: [
          "Cada time tem o seu goleiro durante todo o dia. É o modelo mais simples e funciona bem quando há pelo menos tantos goleiros quanto times. O goleiro se acostuma com a defesa, e os jogadores de linha sabem em quem confiar.",
          "O risco é o desequilíbrio: se um time tem um goleiro muito bom e o outro não, o resultado já nasce torto. Por isso, quando os goleiros têm níveis diferentes, vale sortear os times levando a posição em conta e distribuindo os goleiros do mais bem avaliado para o menos.",
        ],
      },
      {
        h2: "O rodízio de goleiro",
        p: [
          "Todo mundo joga no gol por um período. É o mais justo quando ninguém quer ficar fixo na posição, e vale em babas informais. Uma forma de organizar é combinar que o goleiro troca a cada gol sofrido, a cada partida ou a cada cinco minutos, desde que seja sempre a mesma regra.",
          "A desvantagem é a qualidade irregular do gol, o que pode deixar os jogos menos disputados. Para atenuar, alguns grupos limitam o rodízio a jogadores que topam, e quem não quer ficar no gol joga a linha.",
        ],
      },
      {
        h2: "Goleiro na fila da quadra",
        p: [
          "Em quadras com muitos times, os goleiros ficam numa fila própria e entram quando o time joga. Assim, quem é goleiro de verdade joga mais, e os times de linha ficam sempre completos. É um bom modelo quando há mais times do que goleiros fixos.",
          "O cuidado é combinar a ordem da fila e o que acontece quando o goleiro está cansado ou precisa sair. Anote a fila e deixe-a visível, para o goleiro saber quando entra.",
        ],
      },
      {
        h2: "Goleiro conta no time ou vaga à parte?",
        p: [
          "Há ainda uma decisão aritmética, que muda o tamanho do time. Se o goleiro conta como um dos jogadores do time, um time de cinco tem quatro de linha mais o goleiro. Se ele entra em vaga à parte, o time tem cinco de linha mais um goleiro, ou seis jogadores no total.",
          "A primeira opção é comum em quadra pequena e em futsal. A segunda é mais usada em campo ou society, quando o goleiro não deve diminuir o número de jogadores de linha. O importante é que todos os times usem a mesma regra e que ela seja conhecida antes do sorteio.",
        ],
      },
      {
        h2: "Como funciona a reserva",
        p: [
          "A reserva é o conjunto de jogadores confirmados que sobraram depois de formar os times. A regra mais aceita é entrar na ordem de confirmação: o primeiro da fila substitui quem faltou, atrasou ou se machucou. Quando o baba tem mais de dois times, o reserva também pode servir de coringa e completar o time que ficou com um a menos, desde que isso seja combinado e transparente.",
          "Defina também o que acontece com o reserva que não chegou a jogar. Uma regra simples é dar a ele prioridade no jogo seguinte, o que reconhece o esforço de quem esperou e evita a sensação de injustiça.",
        ],
      },
      {
        h2: "Quando o número de jogadores não fecha",
        p: [
          "Raramente o número de jogadores é exatamente o de vagas. Há três formas de tratar a sobra ou a falta, e o grupo deve escolher uma:",
        ],
        ul: [
          "Reserva: os times ficam fechados com o número combinado e quem sobrar aguarda. É o mais justo em campo, mas pode deixar alguém sem jogar.",
          "Time incompleto: a falta fica concentrada em um só time, que pede suplentes emprestados dos outros. Evita que todos fiquem com um a menos, mas exige boa vontade na hora de emprestar.",
          "Dividir a falta: todos jogam e a falta é repartida entre os times, por exemplo todos com um jogador a menos. Ninguém fica de fora, e a desvantagem é parecida para todos.",
        ],
      },
      {
        h2: "E se o goleiro não aparecer?",
        p: [
          "Todo baba já ficou sem goleiro por falta ou lesão. Combine uma regra de contingência antes: um jogador de linha assume o gol por tempo determinado e é substituído a cada partida, ou os dois times improvisam no mesmo esquema. O que não funciona é um time improvisar e o outro ter goleiro de verdade sem nenhuma compensação.",
        ],
      },
      {
        h2: "Como decidir qual regra usar",
        ul: [
          "Conte quantos goleiros fixos o grupo tem em média.",
          "Veja quantos times jogam por dia e se todos têm goleiro.",
          "Pergunte ao grupo qual formato incomoda menos e teste por quatro semanas.",
          "Registre a regra no grupo para evitar mudanças no meio do jogo.",
          "Revise depois do teste: se alguém reclama toda semana, a regra precisa mudar.",
        ],
      },
      {
        h2: "Como testar as regras no Sorteador gratuito",
        media: [
          {
            src: "/marketing/app-visitante.webp",
            alt: "Tela de sorteio do Draft Play com os campos de jogadores por time, reserva e nível de cada jogador",
            caption: "O sorteio gratuito permite testar reserva, nível e posição sem criar conta.",
            width: 540,
            height: 897,
          },
        ],
        p: [
          "O Sorteador de times equilibrados do Draft Play permite experimentar essas decisões sem cadastro. Em “Suplentes”, você escolhe entre Reserva, Incompleto e Dividir a falta. Em “Goleiro no sorteio”, escolhe entre Fila da quadra, Conta no time e Vaga à parte. A própria tela mostra como os times vão ficar antes de sortear, o que ajuda o grupo a visualizar o efeito de cada regra.",
        ],
      },
      {
        h2: "Como o Draft Play lida com isso",
        p: [
          "No Draft Play completo, o presidente escolhe o modo de goleiro: fixo no time ou fila própria da quadra. Se houver goleiros suficientes para todos os times, cada um recebe o seu. Se não, os goleiros vão para a fila. A reserva também é montada automaticamente, e há troca de goleiro durante a partida.",
        ],
      },
      {
        h2: "Checklist de goleiro e reserva",
        ul: [
          "Escolha o modelo de goleiro: fixo, rodízio ou fila da quadra.",
          "Decida se o goleiro conta no time ou em vaga à parte.",
          "Defina a ordem da reserva pela confirmação.",
          "Escolha como tratar a sobra de jogadores: reserva, time incompleto ou dividir a falta.",
          "Combine o plano para quando faltar goleiro.",
          "Registre as regras por escrito e revise depois de algumas semanas.",
        ],
      },
    ],
  },

  {
    slug: "como-resolver-empate-no-baba",
    title: "Como resolver empate no baba: critérios de desempate",
    description:
      "Como resolver empate no baba: par ou ímpar, pênaltis, gol de ouro e quem sai da quadra, com exemplos de fila e critérios de desempate para torneios internos.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "Partida curta, vários times e a quadra esperando o próximo grupo: um empate no baba precisa de resposta rápida. Sem regra combinada, a decisão vira discussão sobre quem merece continuar, e o jogo seguinte atrasa. Este guia reúne os critérios mais usados para desempatar partidas do dia a dia, explica como cada um afeta a fila de times e mostra também como desempatar a classificação quando o grupo organiza um torneio interno ou um campeonato de pontos corridos.",
    sections: [
      {
        h2: "Por que o empate é um problema no baba",
        p: [
          "Em torneio, o regulamento define o desempate. No baba, o tempo é curto e muita gente está esperando para entrar. Sem regra combinada, o empate vira discussão sobre quem merece continuar, e o jogo seguinte atrasa. Em grupos com três ou mais times, o empate ainda mexe na ordem da fila e pode fazer um time jogar o dia inteiro enquanto outro quase não joga.",
          "Por isso o desempate deve ser rápido, conhecido de antemão e igual em todos os jogos do dia. Não precisa ser sofisticado: precisa ser aceito.",
        ],
      },
      {
        h2: "Os critérios mais usados para desempatar a partida",
        ul: [
          "Par ou ímpar entre os times: é rápido e ninguém discute, mas depende de sorte.",
          "Saem os dois times: o empate é considerado derrota para ambos e entram dois novos. Estimula quem está na fila, mas cansa quem jogou bem.",
          "Sai quem ganhou na partida anterior: premia o desempenho recente e dá chance a quem esperava, mas pode afastar o time mais forte da quadra.",
          "Pênaltis ou cobranças alternadas: dá emoção, mas leva tempo, e a decisão fica nas mãos de poucos jogadores.",
          "Gol de ouro: o próximo gol decide. Vale se houver tempo extra e quando poucos times esperam.",
          "Quem tem menos jogos: o time que entrou há menos tempo na quadra fica, o que equilibra o tempo de jogo de todos.",
        ],
      },
      {
        h2: "Como escolher o critério certo",
        p: [
          "Pense no tempo da quadra e no tamanho do grupo. Se há muita gente esperando, escolha critérios rápidos como par ou ímpar. Se o grupo é pequeno e todos jogam o dia inteiro, vale o gol de ouro ou os pênaltis, que valorizam o jogo e não cobram tanto tempo de espera.",
          "Qualquer que seja o critério, o importante é que seja o mesmo em todos os jogos do dia e conhecido de todos. Mudar o critério depois de ver quem seria beneficiado é o caminho mais curto para a briga.",
        ],
      },
      {
        h2: "Exemplo de fila com três times",
        p: [
          "Imagine três times, A, B e C, jogando em fila de dois contra um: quem ganha continua, quem perde sai e entra o terceiro. A e B empatam em 1 a 1. Se a regra for “saem os dois”, A e B vão para o fim da fila e C joga contra um time novo, o que exigiria mais gente. Como são só três, essa regra não funciona bem. Nesse caso, usar par ou ímpar para decidir quem fica é mais prático: o vencedor segue em quadra, o perdedor cede lugar ao C, e a fila continua rodando.",
          "A lição é que o critério precisa conversar com o número de times. Com dois times jogando contra uma fila grande, “saem os dois” é razoável. Com três times, prefira um critério que mantenha um deles em campo.",
        ],
      },
      {
        h2: "Empate com mais de dois times",
        p: [
          "Quando três ou mais times disputam o mesmo dia, o empate não afeta só quem jogou: ele muda a ordem da fila. Defina de antemão se o time que empatou volta ao fim da fila ou se mantém a vaga. Isso evita que o mesmo time monopolize a quadra e que outro fique esperando.",
          "Uma regra equilibrada é fazer os dois times que empataram decidirem por par ou ímpar, e o perdedor vai para o fim da fila. Assim, o desempate é rápido e a ordem da fila segue previsível.",
        ],
      },
      {
        h2: "Como cobrar pênaltis no baba de forma justa",
        p: [
          "Se o grupo escolher pênaltis, combine as regras antes: número de cobranças por time (normalmente três), ordem dos batedores, quem fica no gol e o que acontece se continuar empatado, por exemplo cobranças alternadas até alguém errar. Todos os jogadores do time devem poder bater, e o mesmo goleiro não deve ficar sempre em desvantagem.",
          "Evite decidir na hora quem cobra, porque o time mais cansado tende a escolher mal. Uma ordem definida antes, ou sorteada, resolve.",
        ],
      },
      {
        h2: "Desempate na classificação de um torneio interno",
        p: [
          "Quando o grupo organiza um torneio ou um campeonato com tabela, o empate é de pontos, não de partida, e o regulamento precisa de uma ordem de critérios. As sequências mais comuns no futebol amador são, em ordem: número de vitórias, saldo de gols, gols marcados, confronto direto, disciplina (menos cartões) e, por último, sorteio.",
          "Escreva essa ordem antes do primeiro jogo e inclua o sorteio como último critério, para que a classificação nunca fique sem resposta. O confronto direto funciona bem com duas equipes empatadas; com três ou mais, é preciso definir como será a mini-classificação entre elas.",
          "O Draft Play tem um modelo gratuito de Critérios de desempate, com três ordens comuns e o efeito de cada critério explicado, pronto para copiar para o regulamento. Para montar o regulamento completo, existe também o Gerador de regulamento, com formato, pontuação, desempate, atrasos e conduta.",
        ],
      },
      {
        h2: "Erros comuns ao resolver empates",
        ul: [
          "Decidir o critério depois do empate, quando já se sabe quem será favorecido.",
          "Usar critérios diferentes em jogos diferentes do mesmo dia.",
          "Escolher pênaltis em um dia de quadra cheia, o que atrasa todos os jogos.",
          "Ignorar o efeito do empate na fila e deixar o mesmo time jogar o dia inteiro.",
          "Não ter sorteio como último critério em torneios, deixando a tabela sem decisão.",
        ],
      },
      {
        h2: "Como o Draft Play resolve",
        media: [
          {
            src: "/marketing/placar-ao-vivo-guia.webp",
            alt: "Partida ao vivo no Draft Play com cronômetro, placar dos dois times e a fila dos próximos a jogar",
            caption: "Cronômetro, placar e fila de próximos times na mesma tela.",
          },
        ],
        p: [
          "No Draft Play, o empate pausa o cronômetro e abre o desempate por par ou ímpar entre os dois times envolvidos, sem alterar o restante da fila. O resultado fica registrado na partida. A mesma tela de placar, com cronômetro e fila de times, está disponível no Sorteador gratuito, na opção de começar a partida com os times sorteados.",
        ],
      },
      {
        h2: "Checklist de desempate",
        ul: [
          "Escolha um critério rápido e igual para todos os jogos do dia.",
          "Combine antes como o empate afeta a fila quando há três ou mais times.",
          "Se houver pênaltis, defina número de cobranças e ordem dos batedores.",
          "Em torneios, escreva a ordem de desempate da classificação e termine com sorteio.",
          "Registre o resultado do desempate, para ninguém contestar depois.",
        ],
      },
    ],
  },

  {
    slug: "como-montar-ranking-de-gols-e-assistencias-do-baba",
    title: "Como montar ranking de artilheiros e assistências do baba",
    description:
      "Como montar o ranking de artilheiros e assistências do baba: o que registrar, quem anota, empates, ranking do mês e fair-play, com exemplo de pontuação.",
    published: "2026-10-12",
    updated: "2026-11-25",
    intro:
      "“Mas eu fiz dois!” é a frase mais ouvida depois de uma partida. Um ranking registrado resolve a discussão e dá ao grupo uma razão extra para aparecer toda semana. Mas ranking mal feito cria outro tipo de briga: quem anotou, o que valia, como contou o empate. Este guia mostra como montar um ranking de artilheiros e assistências que funcione, com regras simples de registro, uma sugestão de pontuação e dicas para manter o grupo motivado durante a temporada.",
    sections: [
      {
        h2: "Por que vale a pena registrar",
        p: [
          "Estatística transforma uma pelada em temporada. O artilheiro tem uma meta, o garçom ganha reconhecimento e o jogador que melhorou pode provar isso. O ranking também acaba com a memória seletiva de cada um, já que, depois de algumas semanas, todos esquecem quem fez o quê.",
          "Há ainda um efeito menos óbvio: a presença aumenta. Quem está disputando a artilharia ou o prêmio de melhor do mês tem motivo para não faltar, e o grupo ganha coesão.",
        ],
      },
      {
        h2: "O que registrar",
        ul: [
          "Gols: o básico de qualquer ranking.",
          "Assistências: valorizam quem constrói o jogo, e não só quem finaliza.",
          "Cartões: amarelo e vermelho alimentam um ranking de fair-play.",
          "Presenças: mostram quem é fiel ao grupo.",
          "Vitórias: ajudam a calcular o aproveitamento.",
          "Gols contra: registre à parte, para não entrar na artilharia.",
        ],
      },
      {
        h2: "Quem registra e quando",
        p: [
          "A tarefa precisa ser de uma pessoa só por partida, de preferência quem não está jogando ou o coordenador do dia. Se cada um anota o próprio gol, o ranking perde a credibilidade. Registre durante o jogo, e não depois, porque a memória atrapalha.",
          "Defina também o que conta como assistência: o último passe antes do gol, desde que o gol não dependa de um drible longo do jogador que recebeu. Em dúvida, a decisão é de quem está anotando, e ela vale para todos. A regra de dúvida precisa ser aceita antes do primeiro jogo.",
        ],
      },
      {
        h2: "Como tratar posições empatadas",
        p: [
          "Dois jogadores com o mesmo número de gols dividem a mesma posição. Se há dois artilheiros com 12 gols, ambos são primeiros e o próximo é o terceiro, e não o segundo. Esse tratamento, chamado de classificação por competição padrão, evita a sensação de injustiça de quem empatou.",
          "Se o grupo quiser um critério de desempate, a ordem mais usada é menos jogos disputados (quem fez os gols em menos partidas fica à frente), depois mais assistências e, por último, o sorteio. O importante é combinar antes da temporada.",
        ],
      },
      {
        h2: "Rankings além do artilheiro",
        p: [
          "Um único ranking favorece sempre os mesmos atacantes. Crie categorias: artilheiro, líder de assistências, melhor do mês, fair-play e MVP do dia, escolhido por votação do grupo. Assim, mais gente tem chance de aparecer no topo, inclusive defensores e goleiros.",
          "Separe também a temporada do mês. O ranking da temporada mostra o campeão do ano, e o do mês renova a disputa e dá chance a quem entrou depois. Um zerar mensal evita que o líder isolado desmotive os demais.",
        ],
      },
      {
        h2: "Uma sugestão de pontuação para o craque do mês",
        p: [
          "Para eleger o melhor do mês sem depender só de gols, o grupo pode adotar uma pontuação simples. Como sugestão, que pode ser ajustada ao seu grupo: 3 pontos por gol, 2 por assistência, 1 por presença e 1 por vitória, com desconto de 1 ponto por cartão amarelo e de 3 por vermelho.",
          "Com essa conta, um jogador que fez 4 gols, 3 assistências, esteve em 4 jogos e venceu 3 soma 12 + 6 + 4 + 3 = 25 pontos, menos 1 de um cartão amarelo: 24. Um meia que fez só 1 gol, mas 5 assistências, esteve em 4 jogos e venceu 3 soma 3 + 10 + 4 + 3 = 20. O sistema valoriza quem marca, mas reconhece quem constrói.",
          "O que importa é publicar a fórmula antes do mês começar. Pontuação definida depois do resultado é sempre contestada.",
        ],
      },
      {
        h2: "Convidados e o ranking",
        p: [
          "Convidados avulsos podem marcar gol, mas não devem entrar no ranking do grupo. Registre o que aconteceu no histórico da partida, e mantenha o ranking só com quem faz parte do baba. Isso evita que alguém que apareceu uma única vez e fez três gols apareça no topo da temporada.",
        ],
      },
      {
        h2: "Como divulgar o ranking sem criar climão",
        ul: [
          "Publique o ranking em dia fixo, por exemplo na segunda-feira, junto com o resumo da semana.",
          "Mostre o top 3 ou top 5 e não a lista inteira de últimos colocados.",
          "Destaque conquistas: artilheiro do mês, garçom da temporada, fair-play.",
          "Faça brincadeiras com carinho, sem expor quem está mal.",
          "Aceite correção de erros em um prazo curto, por exemplo até a quarta-feira.",
        ],
      },
      {
        h2: "Erros comuns na montagem do ranking",
        ul: [
          "Cada jogador anotar os próprios gols, sem conferência.",
          "Mudar a pontuação no meio da temporada.",
          "Contar gols de convidados no ranking do grupo.",
          "Não distinguir gol contra de gol a favor.",
          "Ter um único ranking, que sempre premia os mesmos jogadores.",
          "Deixar o registro para o fim do jogo, quando a memória já falhou.",
        ],
      },
      {
        h2: "Ferramentas gratuitas e o app completo",
        media: [
          {
            src: "/marketing/app-rankings.webp",
            alt: "Rankings do Draft Play com abas de gols, assistências, MVP, mês e fair-play e o pódio dos três primeiros",
            caption: "Rankings por gols, assistências, MVP, mês e fair-play.",
            width: 540,
            height: 897,
          },
          {
            src: "/marketing/app-perfil.webp",
            alt: "Perfil de jogador no Draft Play com estatísticas, conquistas e botão para copiar o link público",
            caption: "Cada jogador tem um perfil com estatísticas e conquistas.",
            width: 540,
            height: 897,
          },
          {
            src: "/marketing/app-comparacao.webp",
            alt: "Comparação entre dois jogadores no Draft Play, com gols, assistências e vitórias lado a lado",
            caption: "Comparação 1v1: dois jogadores lado a lado.",
            width: 540,
            height: 897,
          },
        ],
        p: [
          "Para torneios e campeonatos internos, o Draft Play tem um modelo gratuito de Controle de artilharia: você registra os gols de cada jogador e vê o ranking de artilheiros, com as posições empatadas tratadas corretamente, e pode copiar, imprimir ou baixar em CSV.",
          "No Draft Play completo, o app registra gols, assistências e cartões durante a partida e alimenta rankings por gols, assistências, MVP, mês e fair-play. Cada jogador tem um perfil com conquistas, divisões de Ferro a Diamante e um link público opcional para compartilhar.",
        ],
      },
      {
        h2: "Checklist do ranking",
        ul: [
          "Decida o que será registrado: gols, assistências, cartões, presenças e vitórias.",
          "Escolha uma pessoa por partida para anotar, de preferência quem não joga.",
          "Defina como contar assistência e como tratar empates de posição.",
          "Crie mais de um ranking: artilharia, assistências, fair-play e melhor do mês.",
          "Publique a fórmula de pontuação antes do mês começar.",
          "Deixe os convidados fora do ranking do grupo.",
        ],
      },
    ],
  },
];

export const getGuia = (slug) => GUIAS.find((g) => g.slug === slug) || null;
