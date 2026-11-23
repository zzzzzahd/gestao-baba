// src/utils/teamBalancer.js
// Sorteio equilibrado em "serpentina" para as ferramentas públicas.
// Extraído do antigo Modo Visitante (src/pages/VisitorMode.jsx) sem alterar o
// algoritmo, e com rng injetável para ser testável.
//
// Como funciona: goleiros são distribuídos primeiro (um por time, do mais bem
// avaliado para o menos); os demais jogadores são ordenados por nível e
// distribuídos de time em time, indo e voltando (A B C D D C B A ...).
// Limitação: com poucos jogadores ou níveis muito concentrados, a soma dos
// níveis pode diferir entre times — o método é uma heurística, não uma garantia.

import { shuffle } from './tournamentMath';

export const POSITIONS = { LINE: 'linha', GK: 'goleiro' };

export const GK_MODES = { FIXED: 'fixed', SEPARATE: 'separate', COURT: 'court' };

/**
 * Quantos jogadores cabem em cada time quando `count` jogadores entram na conta.
 *   'reserve'              : todos com `perTeam`; quem sobra não entra na conta (vira reserva).
 *   'incomplete'           : times fechados com `perTeam`; a falta fica toda no ÚLTIMO time.
 *   'substitute' / 'fill'  : todos jogam; a falta é dividida entre os times (diferença de até 1).
 */
export function teamSizes(count, numTeams, perTeam, leftoverStrategy = 'reserve') {
  if (numTeams < 1) return [];
  if (leftoverStrategy === 'reserve') return Array(numTeams).fill(perTeam);
  if (leftoverStrategy === 'incomplete') {
    const sizes = Array(numTeams).fill(perTeam);
    sizes[numTeams - 1] = Math.max(0, Math.min(perTeam, count - perTeam * (numTeams - 1)));
    return sizes;
  }
  const base = Math.floor(count / numTeams);
  const extra = count % numTeams;
  return Array.from({ length: numTeams }, (_, i) => (i < extra ? base + 1 : base));
}

/**
 * Planeja o sorteio: quantos times saem e como o goleiro é tratado.
 *   gkMode 'fixed'   (conta no time): o goleiro é 1 dos `perTeam` jogadores do time.
 *   gkMode 'separate' (vaga à parte): o goleiro NÃO entra na conta; time = `perTeam` de linha + 1 goleiro.
 *   gkMode 'court'   (fila da quadra): goleiro fixo no time só se houver exatamente 1 por time;
 *                     senão os goleiros ficam numa fila da quadra, fora dos times (como no app).
 * `pool` = quantos jogadores entram na conta de formar times; `minPool` = mínimo para 2 times.
 */
export function planDraw(players, perTeam, leftoverStrategy = 'reserve', gkMode = GK_MODES.FIXED) {
  const total = players.length;
  const gks = players.filter((p) => p.position === POSITIONS.GK).length;
  const line = total - gks;
  const countIfFixed = teamCount(total, perTeam, leftoverStrategy);

  let resolved = 'fixed';
  if (gkMode === GK_MODES.SEPARATE) resolved = 'separate';
  else if (gkMode === GK_MODES.COURT) resolved = countIfFixed > 0 && gks === countIfFixed ? 'fixed' : 'queue';

  const pool = resolved === 'fixed' ? total : line;
  const numTeams = resolved === 'fixed' ? countIfFixed : teamCount(line, perTeam, leftoverStrategy);
  const minPool = leftoverStrategy === 'reserve' ? perTeam * 2 : perTeam + 1;
  return { resolved, numTeams, pool, minPool, gks, line, total };
}

/**
 * Escolhe `k` jogadores para o time incompleto de forma que a MÉDIA de nível dele fique
 * parecida com a média de todos (o time tem menos gente, então a soma não pode igualar).
 *  - k = 1: sorteio puro, sem olhar nível (quem sobrou, sobrou).
 *  - k >= 2: divide a lista (ordenada por nível) em k faixas, tira um de cada faixa ao acaso
 *    e, entre várias tentativas, fica com a amostra de média mais próxima da média geral.
 * `sorted` precisa estar ordenado do maior para o menor nível.
 */
function pickRepresentative(sorted, k, rng) {
  const n = sorted.length;
  if (k <= 0 || n === 0) return [];
  if (k >= n) return [...sorted];
  if (k === 1) return [sorted[Math.floor(rng() * n)]];
  const mean = (arr) => arr.reduce((a, p) => a + p.stars, 0) / arr.length;
  const target = mean(sorted);
  const bounds = Array.from({ length: k + 1 }, (_, i) => Math.round((i * n) / k));
  let best = null;
  let bestDiff = Infinity;
  for (let t = 0; t < 60; t++) {
    const sample = [];
    for (let b = 0; b < k; b++) {
      const lo = bounds[b];
      const hi = bounds[b + 1];
      sample.push(sorted[lo + Math.floor(rng() * (hi - lo))]);
    }
    const diff = Math.abs(mean(sample) - target);
    if (diff < bestDiff - 1e-9) { best = sample; bestDiff = diff; }
  }
  return best;
}

/**
 * Ajuste fino só entre os times cheios (modo incompleto): enquanto trocar dois jogadores de linha
 * entre o time de maior soma e o de menor soma diminuir a diferença, troca. Não mexe em goleiros
 * nem no tamanho de nenhum time.
 */
function improveFullTeams(teams) {
  const isLine = (p) => p.position !== POSITIONS.GK;
  for (let iter = 0; iter < 200; iter++) {
    const hi = teams.reduce((a, t) => (t.starSum > a.starSum ? t : a));
    const lo = teams.reduce((a, t) => (t.starSum < a.starSum ? t : a));
    const gap = hi.starSum - lo.starSum;
    if (gap <= 1) return;
    let best = null;
    let bestGap = gap;
    for (const a of hi.players.filter(isLine)) {
      for (const b of lo.players.filter(isLine)) {
        const d = a.stars - b.stars;
        if (d <= 0) continue;
        const novo = Math.abs(gap - 2 * d);
        if (novo < bestGap) { best = [a, b, d]; bestGap = novo; }
      }
    }
    if (!best) return;
    const [a, b, d] = best;
    hi.players[hi.players.indexOf(a)] = b;
    lo.players[lo.players.indexOf(b)] = a;
    hi.starSum -= d;
    lo.starSum += d;
  }
}

/**
 * @param {Array<{id:any,name:string,position:'linha'|'goleiro',stars:number}>} players
 * @param {number} numTeams
 * @param {number} playersPerTeam
 * @param {'reserve'|'incomplete'|'fill'|'substitute'} leftoverStrategy
 *   'reserve': todos os times têm playersPerTeam; quem sobra vira reserva.
 *   'incomplete': times fechados com playersPerTeam; só o último fica incompleto.
 *   'fill' / 'substitute': todos entram; a falta é dividida (times do início ficam com 1 a mais).
 * @param {() => number} rng
 * @param {'fixed'|'separate'|'court'} gkMode  ver planDraw (padrão 'fixed' = comportamento antigo).
 * @returns {{teams: Array, reserves: Array, goalkeeperQueue: Array}}
 *   Cada time traz `target` (tamanho ideal) e `missing` (quantos faltam para completar).
 */
export function balanceTeams(players, numTeams, playersPerTeam, leftoverStrategy = 'reserve', rng = Math.random, gkMode = GK_MODES.FIXED) {
  const plan = planDraw(players, playersPerTeam, leftoverStrategy, gkMode);
  const mode = plan.resolved; // 'fixed' | 'separate' | 'queue'

  const goalies = shuffle(players.filter((p) => p.position === POSITIONS.GK), rng);
  let outfield = shuffle(players.filter((p) => p.position !== POSITIONS.GK), rng);

  const teams = Array.from({ length: numTeams }, (_, i) => ({
    id: i + 1,
    name: `TIME ${String.fromCharCode(65 + i)}`,
    players: [],
    starSum: 0,
    target: playersPerTeam,
    missing: 0,
  }));

  // fixed: o goleiro conta na capacidade (todos os jogadores entram na conta).
  // separate/queue: só os jogadores de linha entram na conta (o goleiro é vaga à parte ou fica na fila).
  const capacities = teamSizes(mode === 'fixed' ? players.length : outfield.length, numTeams, playersPerTeam, leftoverStrategy);

  goalies.sort((a, b) => b.stars - a.stars);
  const goalkeeperQueue = [];
  const reserves = [];
  if (mode === 'queue') {
    goalkeeperQueue.push(...goalies.splice(0));
  } else {
    for (let i = 0; i < numTeams && goalies.length > 0; i++) {
      const g = goalies.shift();
      teams[i].players.push(g);
      teams[i].starSum += g.stars;
      if (mode === 'separate') { capacities[i] += 1; teams[i].target += 1; } // vaga à parte: não ocupa vaga de linha
    }
    // Goleiros que sobraram: na vaga à parte viram reserva; em "conta no time" jogam na linha (comportamento antigo).
    if (mode === 'separate') reserves.push(...goalies.splice(0));
  }
  outfield = [...outfield, ...goalies];
  // sort estável: empates mantêm a ordem aleatória do shuffle
  outfield.sort((a, b) => b.stars - a.stars);

  // Incompleto: o último time recebe uma amostra representativa (média parecida com a dos outros;
  // se faltar só 1 jogador, ele é escolhido ao acaso). O restante entra na serpentina dos times cheios.
  if (leftoverStrategy === 'incomplete' && numTeams >= 2) {
    const last = teams[numTeams - 1];
    const vagas = capacities[numTeams - 1] - last.players.length;
    const picked = vagas > 0 ? pickRepresentative(outfield, vagas, rng) : [];
    if (picked.length) {
      const pickedSet = new Set(picked);
      outfield = outfield.filter((p) => !pickedSet.has(p));
      picked.forEach((p) => { last.players.push(p); last.starSum += p.stars; });
    }
  }

  let direction = 1;
  let teamIndex = 0;
  const advance = () => {
    teamIndex += direction;
    if (teamIndex >= numTeams) { direction = -1; teamIndex = numTeams - 1; }
    else if (teamIndex < 0) { direction = 1; teamIndex = 0; }
  };

  while (outfield.length > 0) {
    if (teams.every((t, i) => t.players.length >= capacities[i])) {
      reserves.push(...outfield);
      break;
    }
    let guard = 0;
    while (teams[teamIndex].players.length >= capacities[teamIndex] && guard < numTeams * 2 + 2) {
      advance();
      guard++;
    }
    const player = outfield.shift();
    teams[teamIndex].players.push(player);
    teams[teamIndex].starSum += player.stars;
    advance();
  }

  if (leftoverStrategy === 'incomplete' && numTeams >= 3) improveFullTeams(teams.slice(0, numTeams - 1));

  teams.forEach((t) => { t.missing = Math.max(0, t.target - t.players.length); });
  return { teams, reserves, goalkeeperQueue };
}

/** Número de times possível para uma lista de jogadores. */
export function teamCount(totalPlayers, playersPerTeam, leftoverStrategy = 'reserve') {
  if (!Number.isInteger(playersPerTeam) || playersPerTeam < 1) return 0;
  return leftoverStrategy === 'reserve'
    ? Math.floor(totalPlayers / playersPerTeam)
    : Math.ceil(totalPlayers / playersPerTeam);
}

/**
 * Lê uma lista colada (WhatsApp, planilha, anotação): uma pessoa por linha.
 * Remove numeração ("1.", "2)", "3 -"), marcadores ("-", "•", "*") e emojis de
 * confirmação (✅ ☑️ ✔️ ❌). Ignora linhas vazias e títulos comuns ("Lista", "Baba")
 * só quando terminam em ":" . Nomes repetidos (sem diferenciar maiúsculas e
 * acentos) são mantidos uma única vez e reportados em `duplicates`.
 */
export function parsePlayerList(text) {
  const names = [];
  const duplicates = [];
  const seen = new Set();
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  for (const raw of String(text ?? '').split(/\r?\n|;/)) {
    let line = raw
      .replace(/[✅☑️✔️❌✖️🟢🔴]/gu, '')
      .replace(/^\s*(?:\d{1,3}\s*[.)\-–:]\s*|[-•*]\s+)/, '')
      .trim();
    if (!line || /:$/.test(line)) continue;
    if (line.length > 40) line = line.slice(0, 40).trim();
    const key = norm(line);
    if (seen.has(key)) { duplicates.push(line); continue; }
    seen.add(key);
    names.push(line);
  }
  return { names, duplicates };
}
