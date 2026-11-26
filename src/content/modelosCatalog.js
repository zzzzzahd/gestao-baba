// src/content/modelosCatalog.js
// Fonte única da biblioteca de modelos de torneio (/modelos-de-torneio): hub,
// páginas, pré-render (title/description) e sitemap. Só entram modelos que existem.

export const MODELOS_HUB = {
  path: '/modelos-de-torneio',
  title: 'Modelos de Torneio de Futebol: Tabelas e Regulamento | Draft Play',
  description:
    'Modelos grátis para organizar torneio e campeonato de futebol amador: regulamento, tabela de mata-mata, fase de grupos, pontos corridos, calendário, artilharia e orçamento. Copie, imprima ou baixe.',
};

export const MODELO_CATEGORIAS = ['Regras', 'Tabelas e jogos', 'Controle', 'Finanças'];

export const MODELOS = [
  {
    slug: 'regulamento-torneio-interno',
    categoria: 'Regras',
    name: 'Regulamento de torneio interno',
    short: 'Texto-base completo, com formato, pontuação, atraso, W.O. e conduta.',
    title: 'Modelo de Regulamento de Campeonato de Futebol | Draft Play',
    description: 'Modelo pronto de regulamento para campeonato ou torneio interno de futebol amador: formato, pontuação, desempate, W.O. e cartões. Copie, imprima ou baixe.',
  },
  {
    slug: 'criterios-de-desempate',
    categoria: 'Regras',
    name: 'Critérios de desempate',
    short: 'Ordens de desempate comparadas, com o efeito de cada critério explicado.',
    title: 'Critérios de Desempate em Campeonato de Futebol | Draft Play',
    description: 'Critérios de desempate do futebol amador (vitórias, saldo, confronto direto, disciplina e sorteio): como cada um funciona e texto pronto para o regulamento.',
  },
  {
    slug: 'tabela-mata-mata',
    categoria: 'Tabelas e jogos',
    name: 'Tabela de mata-mata',
    short: 'Chave com cabeças de chave, byes e campo de placar para qualquer número de equipes.',
    title: 'Tabela de Mata-Mata: Gerador e Modelo Grátis | Draft Play',
    description: 'Gere a tabela de mata-mata com cabeças de chave, byes, disputa de 3º lugar e espaço para o placar, para qualquer número de equipes. Copie, imprima ou baixe.',
  },
  {
    slug: 'grupos-e-classificacao',
    categoria: 'Tabelas e jogos',
    name: 'Grupos e tabelas de classificação',
    short: 'Equipes divididas em grupos, cada um com a sua tabela de classificação.',
    title: 'Tabela de Classificação de Grupos: Modelo Grátis | Draft Play',
    description: 'Divida as equipes em grupos e imprima a tabela de classificação de cada um, com pontos, jogos, vitórias, empates, derrotas, gols e saldo. Modelo grátis.',
  },
  {
    slug: 'pontos-corridos',
    categoria: 'Tabelas e jogos',
    name: 'Pontos corridos com classificação automática',
    short: 'Tabela de jogos; digite os placares e a classificação se atualiza sozinha.',
    title: 'Planilha de Pontos Corridos com Classificação | Draft Play',
    description: 'Tabela de jogos em pontos corridos com classificação automática: digite os placares e veja pontos, saldo e posição. Turno único ou ida e volta, com CSV.',
  },
  {
    slug: 'calendario-de-partidas',
    categoria: 'Tabelas e jogos',
    name: 'Calendário de partidas',
    short: 'Jogos distribuídos por horário e campo, com o término previsto.',
    title: 'Calendário de Jogos de Torneio com Horários | Draft Play',
    description: 'Monte o calendário de jogos do torneio com horário e campo de cada partida, duração, intervalos e horário previsto de término. Copie, imprima ou baixe.',
  },
  {
    slug: 'controle-de-resultados',
    categoria: 'Controle',
    name: 'Controle de resultados',
    short: 'Súmula por rodada com data, hora, campo e placar para preencher.',
    title: 'Súmula de Futebol Amador: Controle de Resultados | Draft Play',
    description: 'Súmula imprimível por rodada para registrar data, hora, campo e placar dos jogos do torneio, em pontos corridos ou mata-mata. Copie, imprima ou baixe.',
  },
  {
    slug: 'lista-presenca-por-equipe',
    categoria: 'Controle',
    name: 'Lista de presença por equipe',
    short: 'Uma folha por equipe, com marcação jogo a jogo.',
    title: 'Lista de Presença de Jogadores por Equipe | Draft Play',
    description: 'Folha de presença por equipe para torneio de futebol amador, com espaço para marcar cada jogador em cada partida. Escolha linhas e jogos e imprima.',
  },
  {
    slug: 'artilharia',
    categoria: 'Controle',
    name: 'Controle de artilharia',
    short: 'Registre gols por jogador e veja o ranking de artilheiros com empates.',
    title: 'Tabela de Artilharia: Ranking de Artilheiros | Draft Play',
    description: 'Registre os gols de cada jogador e veja o ranking de artilheiros do torneio, com posições empatadas tratadas corretamente. Copie, imprima ou baixe em CSV.',
  },
  {
    slug: 'orcamento-do-torneio',
    categoria: 'Finanças',
    name: 'Orçamento do torneio',
    short: 'Receitas, despesas e a inscrição por equipe necessária para fechar a conta.',
    title: 'Orçamento de Torneio de Futebol: Modelo Pronto | Draft Play',
    description: 'Planeje receitas e despesas do torneio e descubra quanto cobrar de inscrição por equipe para fechar a conta. Modelo de orçamento para copiar ou imprimir.',
  },
];

export const modeloPath = (slug) => `${MODELOS_HUB.path}/${slug}`;
