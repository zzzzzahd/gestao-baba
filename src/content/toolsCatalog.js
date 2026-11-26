// src/content/toolsCatalog.js
// Fonte única das ferramentas públicas: usada pelo hub (/ferramentas), pelo
// rodapé de cada ferramenta, pelo pré-render (title/description) e pelo sitemap.
// Só entram aqui ferramentas que EXISTEM e funcionam.

export const TOOLS = [
  {
    slug: 'sorteador',
    path: '/ferramentas/sorteador',
    name: 'Sorteador de times equilibrados',
    short: 'Cole a lista, defina nível e posição, sorteie times parelhos e já comece a partida com placar e cronômetro.',
    title: 'Sorteador de Times de Futebol Equilibrados | Draft Play',
    description:
      'Sorteie times de futebol equilibrados por nível e posição, com goleiros, reservas e restrições (juntos ou separados). Grátis, sem cadastro, no navegador.',
  },
  {
    slug: 'calculadora-torneio',
    path: '/ferramentas/calculadora-torneio',
    name: 'Calculadora de torneio',
    short: 'Quantos jogos e quanto tempo dura um mata-mata, pontos corridos ou grupos.',
    title: 'Calculadora de Jogos e Duração de Torneio | Draft Play',
    description:
      'Calcule quantos jogos e quanto tempo leva um torneio de mata-mata, pontos corridos ou fase de grupos, com número de campos, duração das partidas e intervalos.',
  },
  {
    slug: 'tabela-de-jogos',
    path: '/ferramentas/tabela-de-jogos',
    name: 'Gerador de tabela de jogos',
    short: 'Confrontos de mata-mata, pontos corridos ou grupos, com folgas tratadas.',
    title: 'Gerador de Tabela de Campeonato de Futebol | Draft Play',
    description:
      'Gere a tabela de jogos do campeonato: mata-mata com cabeças de chave, pontos corridos em 1 ou 2 turnos e fase de grupos, com folgas tratadas. Copie e envie.',
  },
  {
    slug: 'divisao-de-despesas',
    path: '/ferramentas/divisao-de-despesas',
    name: 'Calculadora de divisão de despesas',
    short: 'Quadra, árbitro, água e extras divididos entre os pagantes.',
    title: 'Calculadora de Rateio da Quadra e Despesas | Draft Play',
    description:
      'Divida o custo da quadra, arbitragem, água e outros gastos entre os participantes do baba, com arredondamento e cenários de faltas e convidados.',
  },
  {
    slug: 'lista-de-presenca',
    path: '/ferramentas/lista-de-presenca',
    name: 'Organizador de lista de presença',
    short: 'Cole a lista, marque presenças e veja confirmados, reservas e times possíveis.',
    title: 'Lista de Presença de Futebol: Organizador Online | Draft Play',
    description:
      'Cole a lista de jogadores, marque quem confirmou e veja confirmados, ausentes, reservas e quantos times fecham. No navegador, sem enviar dados.',
  },
  {
    slug: 'gerador-de-regulamento',
    path: '/ferramentas/gerador-de-regulamento',
    name: 'Gerador de regulamento',
    short: 'Modelo editável de regulamento: formato, pontuação, desempate, atrasos e conduta.',
    title: 'Gerador de Regulamento de Campeonato de Futebol | Draft Play',
    description:
      'Gere um modelo editável de regulamento para o seu torneio: formato, pontuação, desempate, atraso e W.O., cartões e disposições finais. Copie, imprima ou baixe.',
  },
  {
    slug: 'controle-financeiro',
    path: '/ferramentas/controle-financeiro',
    name: 'Modelo de controle financeiro',
    short: 'Mensalidades, outras receitas e despesas do baba, com saldo, CSV e folha para imprimir.',
    title: 'Planilha de Controle Financeiro do Baba | Draft Play',
    description:
      'Planilha simples para o baba: marque quem pagou, registre receitas e despesas, veja o saldo e exporte em CSV ou imprima. No navegador, sem cadastro.',
  },
];

export const TOOLS_HUB = {
  path: '/ferramentas',
  title: 'Ferramentas Gratuitas para Organizar o Baba | Draft Play',
  description:
    'Sorteador de times, calculadora de torneio, tabela de jogos, rateio, lista de presença, regulamento e controle financeiro. Grátis e sem cadastro.',
};
