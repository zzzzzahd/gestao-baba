// src/content/modelosArtigos.js
// Texto explicativo de cada modelo de torneio (renderizado abaixo da ferramenta).
// Dados puros: { [slug]: [{ h2, p: [...], ul: [...] }] }. Todos os textos são exclusivos
// do Draft Play e descrevem o que o modelo faz de fato. Não use HTML aqui.

export const MODELOS_ARTIGOS = {
  'regulamento-torneio-interno': [
    {
      h2: 'Para que serve um regulamento de torneio interno',
      p: [
        'A maior parte das brigas de campeonato amador nasce de regras que ninguém escreveu. Quanto vale o empate? Quanto tempo se espera um time atrasado? O que acontece com quem leva cartão vermelho? Um regulamento responde a essas perguntas antes do primeiro jogo, quando ninguém sabe quem será beneficiado ou prejudicado, e por isso é aceito com mais facilidade.',
        'O modelo desta página é um texto-base completo para torneio interno de baba. Você escolhe o formato (pontos corridos, grupos com mata-mata ou mata-mata) e recebe o regulamento correspondente, com pontuação, desempate, atraso, W.O., cartões e disposições finais.',
      ],
    },
    {
      h2: 'O que não pode faltar no regulamento',
      ul: [
        'Formato da disputa: quantas equipes, como são os jogos e como se chega à final.',
        'Pontuação: o padrão do futebol amador é 3 pontos por vitória, 1 por empate e nenhum por derrota.',
        'Duração das partidas e intervalos, para o calendário caber no horário da quadra.',
        'Tolerância de atraso e regra de W.O.: por exemplo, 10 minutos de tolerância e vitória por 1 x 0 para a equipe presente.',
        'Critérios de desempate em ordem, terminando em sorteio para nunca ficar sem resposta.',
        'Cartões e suspensões: quantos amarelos geram suspensão e o que acontece após o vermelho.',
        'Inscrição, documentos e prazo para substituir jogadores, quando houver.',
        'Quem decide os casos omissos, normalmente a organização.',
      ],
    },
    {
      h2: 'Como adaptar o modelo ao seu torneio',
      p: [
        'Use o texto como ponto de partida e ajuste o que depende do seu caso: local, premiação, valor de inscrição, número de jogadores por equipe e regras específicas da quadra. Se quiser trocar o nome do torneio, o número de equipes, a pontuação e as regras, abra o gerador de regulamento, que monta o texto com as suas escolhas.',
        'Antes de divulgar, leia com a organização e com um representante de cada equipe. Regra que todos viram antes de começar é muito mais difícil de contestar depois. Este modelo não é um documento jurídico.',
      ],
    },
    {
      h2: 'Erros comuns',
      ul: [
        'Divulgar o regulamento no dia do primeiro jogo, quando já não há tempo para discutir.',
        'Deixar o desempate em aberto e decidir caso a caso, o que parece favorecimento.',
        'Esquecer a regra de W.O., e assim perder o horário do torneio esperando um time que não vem.',
        'Copiar o regulamento de um campeonato profissional sem adaptá-lo à realidade do baba.',
      ],
    },
  ],

  'criterios-de-desempate': [
    {
      h2: 'Por que definir o desempate antes de o torneio começar',
      p: [
        'Dois times terminam com os mesmos pontos e a vaga na final depende de quem fica na frente. Se o critério for escolhido depois, quem perde sempre acha que a regra foi feita para beneficiar o outro. Por isso, a ordem de desempate precisa estar escrita no regulamento antes do primeiro jogo.',
        'Esta página compara três ordens comuns no futebol amador e explica o que cada critério significa na prática, para que o grupo escolha a que combina com o seu torneio.',
      ],
    },
    {
      h2: 'Os critérios mais usados, e o efeito de cada um',
      ul: [
        'Número de vitórias: premia quem ganha mais jogos, mesmo que tenha perdido outros por placar grande.',
        'Saldo de gols: gols marcados menos gols sofridos. Equilibra ataque e defesa, mas pode estimular goleada.',
        'Gols marcados: valoriza o ataque e o jogo aberto.',
        'Confronto direto: vale o resultado entre as equipes empatadas. Simples com duas equipes; com três ou mais, exige uma mini-classificação entre elas.',
        'Disciplina: menos cartões fica na frente, o que incentiva o fair-play.',
        'Sorteio: último recurso, feito pela organização com os responsáveis presentes, para nunca deixar a tabela sem decisão.',
      ],
    },
    {
      h2: 'Como escolher a ordem',
      p: [
        'Se o torneio é curto e com poucos jogos, o confronto direto costuma ser mais justo, porque as equipes se enfrentaram. Se o campeonato é longo, saldo de gols e vitórias refletem melhor a campanha inteira. Qualquer que seja a ordem, mantenha o sorteio por último.',
        'Evite listas muito longas. Quatro ou cinco critérios resolvem quase todos os casos, e o grupo consegue lembrar da ordem sem consultar o papel.',
      ],
    },
    {
      h2: 'Empate entre três ou mais equipes',
      p: [
        'É o caso mais traiçoeiro. O confronto direto entre três equipes pode formar um ciclo, em que A venceu B, B venceu C e C venceu A. A solução comum é montar uma mini-classificação só com os jogos entre as equipes empatadas e aplicar os critérios a ela. Escreva isso no regulamento, para não precisar improvisar.',
      ],
    },
  ],

  'tabela-mata-mata': [
    {
      h2: 'Como funciona a tabela de mata-mata',
      p: [
        'No mata-mata, quem perde está eliminado. Com n equipes há sempre n menos 1 jogos: oito equipes fazem sete jogos (quatro nas quartas, dois nas semifinais e a final). A tabela mostra o caminho de cada equipe até a final, e o campo de placar de cada jogo para você preencher durante o torneio.',
        'Digite as equipes em ordem, da melhor para a pior cabeça de chave, e a chave se monta sozinha. Marque a disputa de terceiro lugar se quiser que as duas equipes eliminadas nas semifinais joguem entre si.',
      ],
    },
    {
      h2: 'Cabeças de chave e byes',
      p: [
        'Cabeça de chave é a equipe considerada mais forte, posicionada de modo que não enfrente outra forte cedo demais. O chaveamento do modelo separa as melhores equipes: a primeira e a segunda só se encontram na final.',
        'Quando o número de equipes não é potência de 2 (4, 8, 16, 32), algumas avançam direto na primeira rodada. Isso se chama bye. No modelo, quem tem os melhores cabeças de chave recebe o bye, como no esporte profissional. Com seis equipes, por exemplo, as duas melhores pulam a primeira rodada.',
      ],
    },
    {
      h2: 'Quando o mata-mata é a melhor escolha',
      ul: [
        'Quando há pouco tempo: é o formato com menos jogos.',
        'Quando há muitas equipes e pouca quadra disponível.',
        'Para uma fase final, depois de uma fase de grupos ou de pontos corridos.',
      ],
    },
    {
      h2: 'Cuidados antes de usar',
      ul: [
        'Defina como o empate será resolvido (pênaltis, gol de ouro) antes de começar, porque no mata-mata não existe empate na tabela.',
        'Avise que uma equipe eliminada na primeira rodada joga só um jogo, e considere uma fase de consolação se o grupo quiser mais jogos para todos.',
        'Imprima a chave e deixe visível no local, para as equipes acompanharem.',
      ],
    },
  ],

  'grupos-e-classificacao': [
    {
      h2: 'Como funciona a fase de grupos',
      p: [
        'Na fase de grupos, as equipes são divididas em grupos menores, e dentro de cada grupo todas jogam entre si. Os melhores de cada grupo avançam, em geral, para um mata-mata. É o formato dos grandes campeonatos e funciona bem no baba quando há equipes demais para um único pontos corridos.',
        'O modelo divide as equipes em grupos e gera uma tabela de classificação para cada um, pronta para preencher a cada rodada.',
      ],
    },
    {
      h2: 'Como os grupos são formados',
      p: [
        'As equipes entram na ordem da lista, da melhor para a pior cabeça de chave, e são distribuídas em serpentina (A, B, B, A, A, B e assim por diante). Esse método equilibra a força entre os grupos: se todas as melhores caíssem no mesmo grupo, o outro teria caminho fácil.',
        'Se o número de equipes não divide igualmente, os primeiros grupos ficam com uma equipe a mais.',
      ],
    },
    {
      h2: 'O que significam as colunas da tabela',
      ul: [
        'P: pontos. Normalmente 3 por vitória, 1 por empate e 0 por derrota.',
        'J: jogos disputados.',
        'V, E e D: vitórias, empates e derrotas.',
        'GP: gols pró, ou gols marcados.',
        'GC: gols contra, ou gols sofridos.',
        'SG: saldo de gols, que é GP menos GC.',
      ],
    },
    {
      h2: 'Dicas para a fase de grupos',
      ul: [
        'Defina antes quantas equipes de cada grupo avançam e como será o cruzamento no mata-mata.',
        'Escreva a ordem de desempate no regulamento, porque empates de pontos são comuns em grupos pequenos.',
        'Para calcular a classificação automaticamente a partir dos placares, use o modelo de pontos corridos em cada grupo.',
      ],
    },
  ],

  'pontos-corridos': [
    {
      h2: 'Como funciona o pontos corridos',
      p: [
        'No pontos corridos, todas as equipes jogam contra todas e vence quem somar mais pontos. É o formato mais justo, porque ninguém é eliminado por um único jogo ruim, e o mais usado em campeonatos de baba com poucas equipes. O modelo gera a tabela de jogos e calcula a classificação a cada placar digitado.',
        'Escolha turno único, em que cada par se enfrenta uma vez, ou ida e volta, em que se enfrentam duas vezes. Com oito equipes, o turno único tem 28 jogos e o de ida e volta tem 56.',
      ],
    },
    {
      h2: 'Como a classificação é calculada',
      ul: [
        'Pontuação padrão: 3 pontos por vitória, 1 por empate e 0 por derrota, que você pode alterar.',
        'Ordem: pontos, vitórias, saldo de gols, gols marcados e, por fim, ordem alfabética.',
        'Só entram na conta jogos com os dois placares preenchidos, com números inteiros de 0 a 99.',
        'O confronto direto não é aplicado automaticamente: equipes iguais em todos os critérios ficam marcadas como empatadas, para você resolver conforme o regulamento.',
      ],
    },
    {
      h2: 'Como usar durante o campeonato',
      p: [
        'Digite o placar de cada jogo assim que ele termina e deixe em branco o que ainda não aconteceu. Ao final de cada rodada, copie a classificação para o grupo ou baixe em CSV para abrir no Excel ou no Google Planilhas.',
        'Atenção: os placares ficam só nesta página, no seu navegador. Se você recarregar ou fechar, eles são apagados. Baixe ou copie antes de sair e guarde o arquivo.',
      ],
    },
    {
      h2: 'Cuidados',
      ul: [
        'Com muitas equipes, o pontos corridos exige muitos jogos. Faça a conta antes e considere grupos com mata-mata.',
        'Combine o desempate antes do começo, principalmente para o confronto direto com três ou mais equipes.',
        'Em número ímpar de equipes, uma delas folga em cada rodada.',
      ],
    },
  ],

  'calendario-de-partidas': [
    {
      h2: 'Para que serve o calendário de partidas',
      p: [
        'O calendário transforma a tabela de jogos em horários: cada partida com hora e campo, e o horário previsto para o fim do torneio. É a diferença entre dizer “o campeonato é no sábado” e entregar a cada equipe o horário do seu primeiro jogo.',
        'Informe o horário de início, a duração das partidas, o intervalo entre elas e quantos campos ou quadras há. O modelo distribui os jogos e calcula quando tudo acaba.',
      ],
    },
    {
      h2: 'Como o horário é calculado',
      ul: [
        'Cada rodada só começa depois que a anterior termina.',
        'Dentro da rodada, os jogos ocupam os campos disponíveis; as faixas seguintes começam após a duração da partida mais o intervalo.',
        'Se o torneio passar da meia-noite, os horários recomeçam em 00:00.',
        'A regra é a mesma da calculadora de torneio, então a duração total bate com a estimativa de lá.',
      ],
    },
    {
      h2: 'Exemplo',
      p: [
        'Seis equipes em pontos corridos, turno único, têm 15 jogos em cinco rodadas de três jogos. Com um campo, partidas de 20 minutos e intervalo de 5, os jogos acontecem um após o outro e o torneio dura 370 minutos, ou seis horas e dez minutos (começando às 18h, termina às 00h10). Com três campos, cada rodada tem os três jogos ao mesmo tempo, e o total cai para 120 minutos, duas horas. Esse tipo de conta mostra, antes de fechar a data, se o torneio cabe no horário da quadra.',
      ],
    },
    {
      h2: 'Limitações',
      ul: [
        'É uma estimativa sem atrasos, aquecimento, cerimônias ou prorrogação. Deixe uma folga de 10% a 20%.',
        'Em pontos corridos, a ordem dos jogos não garante descanso mínimo entre as partidas de uma mesma equipe.',
        'Confirme a disponibilidade da quadra para o horário previsto de término.',
      ],
    },
  ],

  'controle-de-resultados': [
    {
      h2: 'Para que serve a súmula de resultados',
      p: [
        'A súmula é o registro oficial de cada jogo: data, hora, campo e placar. No torneio de baba, ela costuma ser uma folha impressa que fica com quem controla a mesa. Sem esse registro, a classificação depende da memória das equipes, e qualquer divergência vira discussão.',
        'O modelo gera uma folha por rodada, com os confrontos já preenchidos e espaço para o placar. Imprima, deixe com a organização e confira o resultado ao final de cada jogo.',
      ],
    },
    {
      h2: 'Como os confrontos são montados',
      ul: [
        'Em pontos corridos, o modelo usa o método do círculo: em cada rodada todas as equipes jogam uma vez. Se o número é ímpar, uma equipe folga por rodada.',
        'Em mata-mata, a chave usa cabeças de chave na ordem da lista, com byes quando for necessário.',
      ],
    },
    {
      h2: 'Boas práticas de registro',
      ul: [
        'Anote o placar logo ao final do jogo, antes de começar o próximo.',
        'Peça que um representante de cada equipe confira e assine o resultado.',
        'Registre também ocorrências, como atrasos, cartões e jogadores substituídos, no espaço de observações.',
        'Fotografe a súmula preenchida ao final do dia, como cópia de segurança.',
        'Para calcular a classificação automaticamente, passe os placares para o modelo de pontos corridos.',
      ],
    },
    {
      h2: 'Exemplo de uso em um torneio',
      p: [
        'Em um torneio de seis equipes em pontos corridos, a rodada 1 tem três jogos: A × B, C × D e E × F, cada um com horário e campo. Ao final do primeiro jogo, o responsável anota 2 x 1 para a equipe A, as duas equipes conferem e assinam, e só então a mesa chama o jogo seguinte. No fim da rodada, os três placares são passados para a tabela de classificação do modelo de pontos corridos.',
      ],
    },
    {
      h2: 'Perguntas frequentes',
      ul: [
        'Quem deve guardar as súmulas? A organização, até o fim do torneio e por algumas semanas depois, para resolver qualquer contestação.',
        'Preciso de uma súmula por jogo? O modelo gera uma folha por rodada, com todos os jogos dela, o que reduz o papel e facilita a conferência.',
        'E se o placar for corrigido depois? Anote a correção na própria súmula, com data e motivo, e avise as equipes envolvidas.',
        'Dá para usar no mata-mata? Dá. Escolha o formato mata-mata e a súmula sai com os confrontos da chave, rodada a rodada.',
      ],
    },
  ],

  'lista-presenca-por-equipe': [
    {
      h2: 'Para que serve a lista de presença por equipe',
      p: [
        'Em torneio, a lista de presença registra quem está inscrito em cada equipe e quem compareceu a cada jogo. Ela evita que um jogador não inscrito entre em campo e ajuda a aplicar regras como número mínimo de jogos para disputar a final.',
        'O modelo gera uma folha para cada equipe, com uma coluna por jogo. Entregue na inscrição e confira na mesa antes de cada partida.',
      ],
    },
    {
      h2: 'Como preencher',
      ul: [
        'Escolha quantas linhas (jogadores) e quantos jogos cada folha terá. Use o número máximo de inscritos por equipe do regulamento.',
        'O responsável pela equipe escreve os nomes dos jogadores na entrega da folha.',
        'A cada jogo, a organização marca a presença de quem está em campo.',
        'Ao final, a folha serve de base para conferir regras de participação e de suspensões.',
      ],
    },
    {
      h2: 'Privacidade',
      p: [
        'A folha sai em branco: o modelo não coleta nem guarda nenhum dado de jogador. Os nomes são escritos à mão no papel impresso, e tudo o que você digita na página fica só no seu navegador.',
      ],
    },
    {
      h2: 'Dica de organização',
      p: [
        'Combine no regulamento o prazo para incluir ou trocar jogadores na lista e o que acontece com quem joga sem estar inscrito, normalmente derrota por W.O. Regras assim são fáceis de aplicar quando estão escritas antes do início.',
      ],
    },
  ],

  artilharia: [
    {
      h2: 'Para que serve o controle de artilharia',
      p: [
        'Todo torneio tem uma disputa paralela: quem é o artilheiro. O controle de artilharia registra quantos gols cada jogador fez e mostra o ranking atualizado, o que dá mais um motivo para o jogador querer jogar e ajuda a premiar o artilheiro sem disputa sobre a contagem.',
        'Digite o nome do jogador, a equipe e os gols. Adicione uma linha por jogo em que ele marcou, ou o total acumulado. Se você lançar o mesmo jogador mais de uma vez, os gols são somados.',
      ],
    },
    {
      h2: 'Como o ranking é montado',
      ul: [
        'Jogadores com o mesmo nome em equipes diferentes são contados separadamente.',
        'Maiúsculas e acentos não diferenciam o mesmo jogador na mesma equipe.',
        'Quem tem o mesmo número de gols divide a posição: dois artilheiros com 5 gols são ambos primeiros e o próximo é o terceiro.',
        'A ordem entre empatados é alfabética, apenas para exibição.',
        'Linhas sem nome ou com gols fora de 1 a 99 são ignoradas.',
      ],
    },
    {
      h2: 'Critério de desempate da artilharia',
      p: [
        'Se o regulamento precisar de um único artilheiro, defina o desempate antes. Os mais comuns são menos jogos disputados, mais assistências e, por último, o sorteio. O modelo mostra os empatados na mesma posição para a organização decidir.',
      ],
    },
    {
      h2: 'Cuidados',
      ul: [
        'Os dados ficam só nesta página: ao recarregar, são apagados. Copie ou baixe em CSV antes de sair.',
        'Anote os gols durante o jogo, e não depois, para evitar divergências.',
        'Gol contra não entra na artilharia de quem o marcou.',
      ],
    },
  ],

  'orcamento-do-torneio': [
    {
      h2: 'Para que serve o orçamento do torneio',
      p: [
        'Quem organiza um torneio sem fazer a conta costuma descobrir, no meio do campeonato, que o dinheiro não fecha. O orçamento planeja receitas e despesas antes de abrir as inscrições e mostra quanto cobrar de cada equipe para a conta fechar.',
        'Informe o número de equipes e, se já tiver decidido, o valor da inscrição. Preencha as despesas previstas, como quadra, arbitragem, premiação e material, e as outras receitas, como patrocínio e venda de bebidas.',
      ],
    },
    {
      h2: 'Como a conta é feita',
      ul: [
        'Receitas: inscrições (equipes vezes o valor) mais outras receitas.',
        'Saldo previsto: receitas menos despesas.',
        'Inscrição necessária: (despesas menos outras receitas) divididas pelo número de equipes, arredondada para cima ao centavo.',
        'Se as outras receitas já cobrem tudo, não é preciso cobrar inscrição.',
        'Linhas de despesa sem valor são ignoradas, e você pode renomear, apagar ou adicionar linhas.',
      ],
    },
    {
      h2: 'Exemplo',
      p: [
        'Um torneio com 8 equipes tem despesas de R$ 1.200 (quadra R$ 600, arbitragem R$ 400 e troféus R$ 200) e R$ 200 de patrocínio. A conta é (1.200 menos 200) dividido por 8, ou R$ 125 por equipe. Com 10 equipes, o valor cai para R$ 100, e é por isso que vale calcular antes de abrir as inscrições.',
      ],
    },
    {
      h2: 'Despesas que costumam ser esquecidas',
      ul: [
        'Água, gelo e material de primeiros socorros.',
        'Bolas reserva, redes e bomba de ar.',
        'Taxa de reserva da quadra e eventual seguro.',
        'Troféus, medalhas e premiação em dinheiro, se houver.',
        'Reserva de segurança, de 5% a 10% do total, para imprevistos.',
      ],
    },
    {
      h2: 'Limitações',
      p: [
        'É uma previsão baseada nos valores que você informar. Não inclui imprevistos nem a conciliação do que foi realmente pago. Para acompanhar o caixa durante o torneio, use o modelo de controle financeiro e registre cada pagamento no mesmo dia.',
      ],
    },
  ],
};
