// src/content/toolsArtigos.js
// Texto explicativo de cada ferramenta pública (renderizado abaixo da ferramenta).
// Dados puros: { [slug]: [{ h2, p: [...], ul: [...] }] }. Os números dos exemplos foram
// conferidos com as próprias funções do projeto (calculadora de torneio, calendário etc.).

export const TOOLS_ARTIGOS = {
  sorteador: [
    {
      h2: 'Para que serve o sorteador de times equilibrados',
      p: [
        'Sortear nomes de um chapéu é justo no processo, mas não no resultado: com dez ou doze jogadores, é comum juntar os melhores no mesmo time e arruinar o jogo. Este sorteador usa o nível e a posição de cada jogador para montar times parelhos, e deixa claro como chegou ao resultado, para que o grupo possa conferir.',
        'Você cola a lista do grupo (um nome por linha), ajusta o nível de cada jogador (abaixo, na média ou acima da média) e a posição (linha ou goleiro), define quantos jogam por time e sorteia. Nada é cadastrado: tudo acontece no navegador.',
      ],
    },
    {
      h2: 'Como o equilíbrio é calculado',
      ul: [
        'Os goleiros são distribuídos primeiro, um por time, para que nenhum time fique sem goleiro de verdade.',
        'Os jogadores de linha são ordenados por nível e distribuídos em serpentina (A, B, C, D, depois D, C, B, A e assim por diante). Isso evita que um time receba sempre o melhor de cada rodada.',
        'Dentro do mesmo nível, a ordem é aleatória, então o resultado muda a cada sorteio.',
        'Cada time mostra a soma de níveis, para você conferir a diferença entre eles.',
      ],
    },
    {
      h2: 'Quando sobra ou falta gente',
      p: [
        'Raramente o número de jogadores fecha. A ferramenta oferece três saídas, e a própria tela mostra como os times vão ficar antes de sortear. Em “Reserva”, os times ficam fechados e quem sobra aguarda. Em “Incompleto”, só o último time fica com menos jogadores e pede suplentes emprestados dos outros, recebendo jogadores de todos os níveis para a média ficar parecida. Em “Dividir a falta”, todos jogam e a diferença é repartida entre os times.',
        'Com 17 jogadores de linha e cinco por time, por exemplo, o modo Incompleto resulta em 5 + 5 + 5 + 2, e o último time pede 3 suplentes.',
      ],
    },
    {
      h2: 'Como o goleiro entra na conta',
      ul: [
        'Conta no time: o goleiro é um dos jogadores de cada time. Com cinco por time, ficam um goleiro e quatro de linha.',
        'Vaga à parte: o goleiro nunca entra na conta de linha. Cada time tem cinco de linha mais um goleiro.',
        'Fila da quadra: se houver exatamente um goleiro por time, cada um fica fixo no seu time; senão, os goleiros formam uma fila fora dos times.',
      ],
    },
    {
      h2: 'Restrições: juntos e separados',
      p: [
        'Todo grupo tem casos especiais: pai e filho que preferem jogar juntos, dois amigos que não se entendem em campo, o trio que sempre ganha. No painel “Restrições (opcional)”, você cria uma regra “Juntos” ou “Separados” e marca os jogadores, de dois em diante. O sorteio repete até cumprir todas as regras, sem perder o equilíbrio por nível.',
        'Algumas regras são impossíveis, como separar mais jogadores do que há times, ou pedir que os mesmos jogadores fiquem juntos e separados ao mesmo tempo. Nesses casos a ferramenta avisa qual regra não pôde ser cumprida, e o resto do sorteio continua. Dois goleiros “juntos” no modo Conta no time também não são possíveis, porque cada time tem um goleiro.',
      ],
    },
    {
      h2: 'Perguntas frequentes',
      ul: [
        'Preciso informar o nível de todo mundo? Não. Só o nome já basta (entra como “na média” e “linha”), mas sem níveis o sorteio fica praticamente aleatório.',
        'Posso sortear mais de uma vez? Pode, quantas vezes quiser. Para o grupo confiar no resultado, combine antes quantas vezes é aceitável repetir.',
        'A lista fica salva? Fica só no seu navegador. Se limpar os dados do navegador, ela some.',
        'O sorteio garante times idênticos? Não. O método é uma heurística e, com poucos jogadores, uma pequena diferença na soma de níveis é normal.',
      ],
    },
  ],

  'calculadora-torneio': [
    {
      h2: 'Para que serve a calculadora de torneio',
      p: [
        'Antes de convidar as equipes, você precisa saber se o torneio cabe no tempo da quadra. A calculadora responde a duas perguntas: quantos jogos o formato escolhido terá e quanto tempo ele deve durar, considerando o número de campos, a duração das partidas e o intervalo entre elas.',
        'Escolha mata-mata, pontos corridos ou fase de grupos (com ou sem eliminatórias depois), informe o número de equipes e preencha os tempos. A ferramenta mostra jogos por etapa, o total e a duração estimada.',
      ],
    },
    {
      h2: 'Exemplos reais de cálculo',
      ul: [
        'Mata-mata com 8 equipes: 7 jogos (4 nas quartas, 2 nas semifinais e a final). Com partidas de 20 minutos, intervalo de 5 e um campo, dura 170 minutos; com dois campos, 95 minutos.',
        'Pontos corridos com 6 equipes, turno único: 15 jogos em 5 rodadas. Com um campo, 370 minutos (6h10); com três campos, 120 minutos.',
        'Pontos corridos com 8 equipes e dois campos: 28 jogos em 7 rodadas, 345 minutos.',
        'Fase de grupos com 8 equipes em 2 grupos, passando 2 de cada para um mata-mata: 12 jogos nos grupos e 3 na fase final, 15 no total. Com dois campos, 195 minutos.',
        'Fase de grupos com 7 equipes em 2 grupos (4 + 3): 9 jogos nos grupos e 3 na fase final. Com um campo, 295 minutos.',
      ],
    },
    {
      h2: 'Como as contas são feitas',
      p: [
        'No mata-mata há sempre n menos 1 jogos, porque cada jogo elimina uma equipe. No pontos corridos, cada turno tem n(n − 1)/2 jogos. Na fase de grupos, as equipes são divididas o mais uniformemente possível, e cada grupo joga todos contra todos.',
        'A duração soma a quantidade de faixas de horário, multiplicada pela duração da partida, mais os intervalos entre as faixas. Uma etapa só começa quando a anterior termina, e mais campos significam mais jogos na mesma faixa.',
      ],
    },
    {
      h2: 'Como usar o resultado',
      ul: [
        'Compare formatos: com seis equipes, o pontos corridos tem 15 jogos, e o mata-mata, apenas 5.',
        'Deixe uma folga de 10% a 20% para atrasos, aquecimento e premiação.',
        'Confirme com a quadra se o horário previsto de término está disponível.',
        'Depois de escolher o formato, gere os confrontos no gerador de tabela de jogos e distribua os horários no modelo de calendário.',
      ],
    },
  ],

  'tabela-de-jogos': [
    {
      h2: 'Para que serve o gerador de tabela de jogos',
      p: [
        'A tabela é a lista de confrontos do campeonato: quem enfrenta quem em cada rodada. Fazer isso à mão é fácil com quatro equipes e difícil com dez, principalmente quando o número é ímpar e alguém precisa folgar. O gerador monta a tabela para você e trata folgas e byes automaticamente.',
        'Digite uma equipe por linha, escolha o formato e clique em “Gerar tabela”. O resultado pode ser copiado para o grupo.',
      ],
    },
    {
      h2: 'Os três formatos',
      ul: [
        'Pontos corridos: todas as equipes jogam contra todas. Usa o método do círculo, em que cada rodada tem todas as equipes jogando uma vez; com número ímpar, uma equipe folga por rodada. Em ida e volta, o returno repete as rodadas com o mando invertido.',
        'Mata-mata: a ordem da lista define os cabeças de chave, e a primeira equipe é a favorita. O chaveamento separa as melhores equipes, de modo que a primeira e a segunda só se encontram na final. Quando o número de equipes não é potência de 2, as melhores avançam direto na primeira rodada (bye).',
        'Fase de grupos: as equipes são distribuídas em serpentina pela ordem da lista, e cada grupo joga todos contra todos. Se você escolher eliminatórias, os primeiros colocados de cada grupo são os cabeças de chave.',
      ],
    },
    {
      h2: 'Como definir os cabeças de chave',
      p: [
        'A ordem da lista importa no mata-mata e nos grupos. Coloque as equipes mais fortes no topo. Se for a primeira edição do torneio e ninguém sabe quem é mais forte, use “Sortear ordem”: a ferramenta embaralha a lista antes de montar a chave.',
        'Registre o critério de seed no regulamento (desempenho em torneios anteriores, ranking do grupo ou sorteio), para que ninguém conteste depois.',
      ],
    },
    {
      h2: 'O que a tabela não faz',
      ul: [
        'Não distribui horários nem campos. Para isso, use o modelo de calendário de jogos.',
        'Não calcula a classificação. Para acompanhar pontos e saldo, use o modelo de pontos corridos.',
        'Não substitui o regulamento: critérios de desempate, W.O. e cartões precisam estar escritos antes do primeiro jogo.',
      ],
    },
  ],

  'divisao-de-despesas': [
    {
      h2: 'Para que serve a calculadora de rateio',
      p: [
        'Quem organiza o baba acaba fazendo conta de cabeça: quadra, árbitro, água, bola. Quando alguém falta, o valor por pessoa muda, e começa a discussão sobre quem paga a diferença. A calculadora divide o custo total entre os pagantes, mostra a sobra quando você arredonda e recalcula o valor para mais ou menos pessoas.',
        'Preencha só os custos que existem, informe quantas pessoas vão pagar (não conte quem joga de graça, como um goleiro isento) e escolha se quer arredondar o valor para cima.',
      ],
    },
    {
      h2: 'Exemplo: quadra, árbitro e água',
      p: [
        'Suponha que a quadra custe R$ 240, o árbitro R$ 60 e a água R$ 20, num total de R$ 320. Com 12 pagantes, o valor exato é R$ 26,67 por pessoa. Se o grupo arredondar para R$ 27,00, arrecada R$ 324 e sobram R$ 4 de caixa. Se vierem só 10 pagantes, o valor sobe para R$ 32,00; com 14, cai para cerca de R$ 22,86.',
        'Esse é o motivo da tabela de cenários: como a quadra custa o mesmo quando alguém falta, o valor por pessoa muda com o número de pagantes, e vale decidir antes um valor que feche mesmo com faltas.',
      ],
    },
    {
      h2: 'Como a conta é feita',
      ul: [
        'Total é a soma de todos os custos informados, e o valor por participante é o total dividido pelos pagantes.',
        'Quando você arredonda, o valor sempre sobe até o múltiplo escolhido, e a diferença vira sobra de caixa. Nunca falta dinheiro.',
        'Todos os cálculos usam centavos inteiros, para evitar diferenças de arredondamento.',
        'Aceita vírgula ou ponto nos valores, por exemplo 120,50.',
      ],
    },
    {
      h2: 'Boas práticas ao dividir o custo',
      ul: [
        'Arredonde para cima e guarde a sobra como pequena reserva para bola, coletes e imprevistos.',
        'Mostre a conta ao grupo, para ninguém achar que o organizador lucra.',
        'Combine antes o que acontece com quem confirma e falta, porque o custo da quadra não muda.',
        'Para acompanhar mensalidades e saldo ao longo do mês, use o modelo de controle financeiro.',
      ],
    },
  ],

  'lista-de-presenca': [
    {
      h2: 'Para que serve o organizador de lista de presença',
      p: [
        'A lista de presença do baba costuma viver dentro de uma conversa de WhatsApp, misturada com figurinhas e discussões. O organizador transforma essa lista em números: quantos confirmaram, quem ainda não respondeu, quantos times fecham e quem fica na reserva.',
        'Cole os nomes (um por linha), marque quem confirmou e veja o resultado atualizar sozinho. Numeração, marcadores e emojis de confirmação são removidos automaticamente.',
      ],
    },
    {
      h2: 'Como a contagem é feita',
      ul: [
        'Confirmados são os nomes marcados. Ausentes são os sem marcação, o que inclui quem ainda não respondeu.',
        'Com “Sobra vira reserva”, o número de times é confirmados ÷ jogadores por time, arredondado para baixo, e quem sobra, na ordem da lista, fica como reserva.',
        'Com “Times completos com suplente”, todos jogam: o número de times é arredondado para cima e os últimos times ficam com um jogador a menos.',
        'Nomes repetidos, ignorando maiúsculas e acentos, são contados uma só vez.',
      ],
    },
    {
      h2: 'Exemplo',
      p: [
        'Um grupo de 16 jogadores tem 13 confirmados para um baba de cinco por time. Com “Sobra vira reserva”, fecham dois times de cinco e três jogadores ficam na reserva. Com “Times completos com suplente”, fecham três times, dois de cinco e um de três, e ninguém fica de fora.',
        'Essa comparação ajuda o grupo a escolher a regra antes do jogo, em vez de decidir na hora, quando todo mundo já está na quadra.',
      ],
    },
    {
      h2: 'Dicas para a lista funcionar',
      ul: [
        'Fixe o número de vagas no topo da mensagem e um prazo de confirmação.',
        'Trate “talvez” como não confirmado.',
        'Mantenha a fila de reservas pela ordem de confirmação e deixe-a visível para todos.',
        'Quando a lista fechar, leve os confirmados para o sorteador de times equilibrados.',
        'A lista só existe nesta página: copie o resultado antes de sair.',
      ],
    },
  ],

  'gerador-de-regulamento': [
    {
      h2: 'Para que serve o gerador de regulamento',
      p: [
        'A maior parte das brigas de campeonato amador nasce de regras que ninguém escreveu. O gerador responde a algumas perguntas sobre o seu torneio e monta um regulamento completo em texto editável, que você revisa, ajusta e divulga para as equipes antes do primeiro jogo.',
        'Os campos já vêm com valores comuns no futebol amador. Preencha o nome do torneio, o formato, a pontuação e as regras que valem para você, e clique em “Gerar regulamento”.',
      ],
    },
    {
      h2: 'O que o regulamento gerado contém',
      ul: [
        'Formato da disputa e número de jogos, calculado com a mesma conta da calculadora de torneio.',
        'Pontuação e critérios de classificação, apenas para pontos corridos e grupos.',
        'Critérios de desempate em ordem, sempre terminando em sorteio para a classificação nunca ficar sem resposta.',
        'Regras de atraso e W.O., cartões e suspensões.',
        'No mata-mata, a regra de pênaltis (ou prorrogação seguida de pênaltis) em caso de empate.',
        'Disposições finais, como casos omissos decididos pela organização.',
      ],
    },
    {
      h2: 'Como revisar antes de divulgar',
      p: [
        'O texto é um ponto de partida. Adapte o que depende do seu caso: local, premiação, valor de inscrição, número de jogadores por equipe e regras da quadra. Leia com a organização e com um representante de cada equipe, porque uma regra que todos viram antes de começar é muito mais difícil de contestar depois.',
        'Esta ferramenta não gera um documento jurídico e não conhece o seu local, o seguro ou a arbitragem. Complemente o que faltar.',
      ],
    },
    {
      h2: 'Perguntas frequentes',
      ul: [
        'Posso editar o texto gerado? Pode, a caixa é editável. Copie, imprima ou baixe como arquivo de texto.',
        'Qual critério de desempate escolher? Veja o modelo de critérios de desempate, que explica o efeito de cada um. O sorteio deve ser sempre o último.',
        'Preciso de um regulamento para um baba simples? Para jogos semanais basta um combinado curto no grupo. O regulamento completo vale para torneios e campeonatos.',
      ],
    },
  ],

  'controle-financeiro': [
    {
      h2: 'Para que serve o controle financeiro do baba',
      p: [
        'Dinheiro mal registrado é a causa mais comum de desconfiança em grupo de amigos. Este modelo funciona como uma planilha simples, direto no navegador: você marca quem já pagou, registra outras receitas e despesas e vê o saldo na hora.',
        'Informe o período (por exemplo, o mês) e a contribuição de cada jogador. Cole a lista de jogadores, marque quem pagou e preencha as despesas, como quadra, árbitro e água. Depois, copie o resumo para o grupo, baixe o CSV para abrir no Excel ou imprima a folha.',
      ],
    },
    {
      h2: 'Como os números são calculados',
      ul: [
        'Receitas são as contribuições marcadas como pagas mais outras receitas. Saldo atual é receitas menos despesas.',
        'Saldo se todos pagarem é o total das contribuições esperadas, mais outras receitas, menos despesas.',
        'Contribuição sugerida é (despesas menos outras receitas) dividido pelo número de jogadores, arredondado para cima ao centavo.',
        'Os valores são somados em centavos, sem erro de arredondamento.',
      ],
    },
    {
      h2: 'Exemplo de mês',
      p: [
        'Um baba com 14 jogadores fixos paga R$ 600 pela quadra e gasta R$ 100 com água e bolas, num total de R$ 700 de despesas. A contribuição sugerida é R$ 50 por pessoa. Se 11 jogadores já pagaram, a receita atual é de R$ 550 e o saldo é de menos R$ 150; se os 14 pagarem, o saldo fecha em zero. Esse tipo de leitura mostra, no meio do mês, quanto falta arrecadar.',
        'Com uma rifa de R$ 140, a contribuição sugerida cai para R$ 40, porque as outras receitas são descontadas antes de dividir.',
      ],
    },
    {
      h2: 'Boas práticas',
      ul: [
        'Registre cada pagamento no mesmo dia, com o nome de quem pagou.',
        'Mostre o saldo ao grupo uma vez por mês, com a lista de despesas.',
        'Mantenha uma margem de 5% a 10% para imprevistos.',
        'Exporte o CSV ou imprima a folha antes de sair, porque nada é salvo nesta página.',
        'A ferramenta não cobra ninguém nem registra pagamentos de verdade: ela é um quadro de controle.',
      ],
    },
  ],
};
