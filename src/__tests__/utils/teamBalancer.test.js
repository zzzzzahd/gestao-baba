import { describe, it, expect } from 'vitest';
import { balanceTeams, teamCount, parsePlayerList, planDraw, teamSizes, findImpossibleRestrictions } from '../../utils/teamBalancer';

const mk = (n, gk = 0) => Array.from({ length: n }, (_, i) => ({
  id: i, name: `J${i}`, position: i < gk ? 'goleiro' : 'linha', stars: (i % 3) + 1,
}));

describe('balanceTeams', () => {
  it('reserve: times completos, sobra vira reserva, ninguém repetido', () => {
    const { teams, reserves } = balanceTeams(mk(13), 2, 6, 'reserve');
    expect(teams.map((t) => t.players.length)).toEqual([6, 6]);
    expect(reserves).toHaveLength(1);
    const ids = [...teams.flatMap((t) => t.players), ...reserves].map((p) => p.id);
    expect(new Set(ids).size).toBe(13);
  });
  it('fill: 15 jogadores em 4 times → 4,4,4,3', () => {
    const { teams, reserves } = balanceTeams(mk(15), 4, 4, 'substitute');
    expect(teams.map((t) => t.players.length)).toEqual([4, 4, 4, 3]);
    expect(reserves).toHaveLength(0);
  });
  it('goleiros: um por time antes dos demais', () => {
    const { teams } = balanceTeams(mk(10, 2), 2, 5, 'reserve');
    expect(teams.every((t) => t.players.filter((p) => p.position === 'goleiro').length === 1)).toBe(true);
  });
  it('níveis equilibrados: diferença da soma de estrelas ≤ 2 (serpentina)', () => {
    for (let k = 0; k < 20; k++) {
      const { teams } = balanceTeams(mk(12), 2, 6, 'reserve');
      expect(Math.abs(teams[0].starSum - teams[1].starSum)).toBeLessThanOrEqual(2);
    }
  });
  it('rng fixo é determinístico', () => {
    const a = balanceTeams(mk(10), 2, 5, 'reserve', () => 0.5).teams.map((t) => t.players.map((p) => p.id));
    const b = balanceTeams(mk(10), 2, 5, 'reserve', () => 0.5).teams.map((t) => t.players.map((p) => p.id));
    expect(a).toEqual(b);
  });
});

describe('teamCount', () => {
  it('reserve = floor, fill = ceil', () => {
    expect(teamCount(13, 5, 'reserve')).toBe(2);
    expect(teamCount(13, 5, 'fill')).toBe(3);
    expect(teamCount(13, 0)).toBe(0);
  });
});

describe('parsePlayerList', () => {
  it('remove numeração, marcadores, emojis e duplicados', () => {
    const { names, duplicates } = parsePlayerList('Lista do baba:\n1. João ✅\n2) maria\n- Pedro\n• José\n4 - joão\n\nÁgata');
    expect(names).toEqual(['João', 'maria', 'Pedro', 'José', 'Ágata']);
    expect(duplicates).toEqual(['joão']);
  });
  it('aceita vazio', () => {
    expect(parsePlayerList('').names).toEqual([]);
    expect(parsePlayerList(null).names).toEqual([]);
  });
});

const sizes = (r) => r.teams.map((t) => t.players.length);
const draw = (players, per, left, gk) => {
  const plan = planDraw(players, per, left, gk);
  return { plan, ...balanceTeams(players, plan.numTeams, per, left, Math.random, gk) };
};
const allIds = (r) => [...r.teams.flatMap((t) => t.players), ...r.reserves, ...(r.goalkeeperQueue || [])].map((p) => p.id);

describe('sobra de jogadores: último time incompleto x dividir a falta', () => {
  it('incomplete: 13 jogadores, 4 por time → 4,4,4,1 e o último pede 3 suplentes', () => {
    const r = draw(mk(13), 4, 'incomplete');
    expect(sizes(r)).toEqual([4, 4, 4, 1]);
    expect(r.teams.map((t) => t.missing)).toEqual([0, 0, 0, 3]);
    expect(r.reserves).toHaveLength(0);
  });
  it('incomplete: 14 jogadores → 4,4,4,2 (só o último fica incompleto)', () => {
    expect(sizes(draw(mk(14), 4, 'incomplete'))).toEqual([4, 4, 4, 2]);
  });
  it('incomplete: 18 jogadores, 4 por time → 4,4,4,4,2 (e dividir a falta dá 4,4,4,3,3)', () => {
    expect(sizes(draw(mk(18), 4, 'incomplete'))).toEqual([4, 4, 4, 4, 2]);
    expect(sizes(draw(mk(18), 4, 'substitute'))).toEqual([4, 4, 4, 3, 3]);
  });
  it('incomplete: lista exata → todos completos, ninguém faltando', () => {
    const r = draw(mk(12), 4, 'incomplete');
    expect(sizes(r)).toEqual([4, 4, 4]);
    expect(r.teams.every((t) => t.missing === 0)).toBe(true);
  });
  it('substitute (dividir a falta) continua igual: 13 → 4,3,3,3 e 14 → 4,4,3,3', () => {
    expect(sizes(draw(mk(13), 4, 'substitute'))).toEqual([4, 3, 3, 3]);
    expect(sizes(draw(mk(14), 4, 'substitute'))).toEqual([4, 4, 3, 3]);
  });
  it('teamSizes mostra o formato de cada modo', () => {
    expect(teamSizes(13, 4, 4, 'incomplete')).toEqual([4, 4, 4, 1]);
    expect(teamSizes(13, 4, 4, 'substitute')).toEqual([4, 3, 3, 3]);
    expect(teamSizes(13, 3, 4, 'reserve')).toEqual([4, 4, 4]);
  });
  it('mínimo para formar 2 times: reserve = 2x por time; os demais = por time + 1', () => {
    expect(planDraw(mk(5), 4, 'reserve').minPool).toBe(8);
    expect(planDraw(mk(5), 4, 'incomplete').minPool).toBe(5);
    expect(sizes(draw(mk(5), 4, 'incomplete'))).toEqual([4, 1]);
  });
});

describe('goleiro: conta no time / vaga à parte / fila da quadra', () => {
  it('vaga à parte: 2 goleiros + 10 de linha, 5 por time → 5 de linha + 1 goleiro em cada time', () => {
    const r = draw(mk(12, 2), 5, 'reserve', 'separate');
    expect(r.plan.numTeams).toBe(2);
    expect(sizes(r)).toEqual([6, 6]);
    r.teams.forEach((t) => {
      expect(t.players.filter((p) => p.position === 'goleiro')).toHaveLength(1);
      expect(t.players.filter((p) => p.position !== 'goleiro')).toHaveLength(5);
      expect(t.missing).toBe(0);
    });
  });
  it('vaga à parte: só 1 goleiro → um time fica sem goleiro, sem perder ninguém de linha', () => {
    const r = draw(mk(11, 1), 5, 'reserve', 'separate');
    expect(sizes(r).sort()).toEqual([5, 6]);
    expect(new Set(allIds(r)).size).toBe(11);
  });
  it('vaga à parte: goleiro sobrando vira reserva (não ocupa vaga de linha)', () => {
    const r = draw(mk(13, 3), 5, 'reserve', 'separate');
    expect(r.plan.numTeams).toBe(2);
    expect(r.reserves.filter((p) => p.position === 'goleiro')).toHaveLength(1);
    r.teams.forEach((t) => expect(t.players.filter((p) => p.position !== 'goleiro')).toHaveLength(5));
  });
  it('conta no time: o goleiro ocupa 1 das vagas (comportamento antigo)', () => {
    const r = draw(mk(10, 2), 5, 'reserve', 'fixed');
    expect(sizes(r)).toEqual([5, 5]);
  });
  it('fila da quadra: 1 goleiro por time na conta exata → goleiro fixo no time', () => {
    const r = draw(mk(10, 2), 5, 'reserve', 'court');
    expect(r.plan.resolved).toBe('fixed');
    expect(r.goalkeeperQueue).toHaveLength(0);
    r.teams.forEach((t) => expect(t.players.filter((p) => p.position === 'goleiro')).toHaveLength(1));
  });
  it('fila da quadra: goleiros em número diferente dos times → fila da quadra, fora dos times', () => {
    const r = draw(mk(13, 3), 5, 'reserve', 'court');
    expect(r.plan.resolved).toBe('queue');
    expect(r.goalkeeperQueue).toHaveLength(3);
    expect(r.teams.flatMap((t) => t.players).some((p) => p.position === 'goleiro')).toBe(false);
    expect(sizes(r)).toEqual([5, 5]);
  });
  it('sem goleiro algum: todos os modos funcionam e batem com o modo antigo', () => {
    ['fixed', 'separate', 'court'].forEach((m) => expect(sizes(draw(mk(13), 4, 'incomplete', m))).toEqual([4, 4, 4, 1]));
  });
});

describe('nenhum jogador some nem se repete (todas as combinações)', () => {
  it('varre quantidades, goleiros, estratégias e modos', () => {
    for (const left of ['reserve', 'incomplete', 'substitute']) {
      for (const gk of ['fixed', 'separate', 'court']) {
        for (let n = 9; n <= 22; n++) {
          for (let g = 0; g <= 4; g++) {
            const players = mk(n, g);
            const plan = planDraw(players, 4, left, gk);
            if (plan.pool < plan.minPool) continue;
            const r = balanceTeams(players, plan.numTeams, 4, left, Math.random, gk);
            const ids = allIds(r);
            expect(ids.length, `${left}/${gk}/n=${n}/g=${g}`).toBe(n);
            expect(new Set(ids).size, `${left}/${gk}/n=${n}/g=${g}`).toBe(n);
          }
        }
      }
    }
  });
});

describe('incompleto: o último time também fica equilibrado', () => {
  const rnd = (n) => Array.from({ length: n }, (_, i) => ({ id: i, name: `J${i}`, position: 'linha', stars: 1 + Math.floor(Math.random() * 3) }));
  const avg = (ps) => ps.reduce((a, p) => a + p.stars, 0) / ps.length;

  it('a média de nível do último time fica perto da média geral (18 jogadores, 4 por time)', () => {
    let soma = 0;
    const N = 300;
    for (let k = 0; k < N; k++) {
      const pl = rnd(18);
      const r = draw(pl, 4, 'incomplete');
      expect(sizes(r)).toEqual([4, 4, 4, 4, 2]);
      soma += Math.abs(avg(r.teams[4].players) - avg(pl));
    }
    expect(soma / N).toBeLessThan(0.3); // antes do ajuste ficava em ~0,68
  });

  it('times cheios continuam parelhos entre si (soma de níveis)', () => {
    let soma = 0;
    const N = 300;
    for (let k = 0; k < N; k++) {
      const r = draw(rnd(18), 4, 'incomplete');
      const full = r.teams.slice(0, 4).map((t) => t.starSum);
      soma += Math.max(...full) - Math.min(...full);
    }
    expect(soma / N).toBeLessThan(1.2);
  });

  it('sobrou só 1 jogador: quem sobra é sorteado, sem depender do nível', () => {
    // 13 jogadores, 4 por time → o último time tem 1 jogador. Níveis 1, 2 e 3 em partes iguais.
    const base = Array.from({ length: 13 }, (_, i) => ({ id: i, name: `J${i}`, position: 'linha', stars: (i % 3) + 1 }));
    const conta = { 1: 0, 2: 0, 3: 0 };
    const N = 450;
    for (let k = 0; k < N; k++) {
      const r = draw(base, 4, 'incomplete');
      expect(r.teams[3].players).toHaveLength(1);
      conta[r.teams[3].players[0].stars] += 1;
    }
    [1, 2, 3].forEach((n) => expect(conta[n] / N).toBeGreaterThan(0.15));
  });

  it('com rng fixo funciona e não perde ninguém', () => {
    const pl = rnd(18);
    const plan = planDraw(pl, 4, 'incomplete');
    const r = balanceTeams(pl, plan.numTeams, 4, 'incomplete', () => 0.5);
    expect(new Set(allIds(r)).size).toBe(18);
  });

  it('com goleiros (conta no time) o último time também recebe uma mistura de níveis', () => {
    let soma = 0;
    const N = 200;
    for (let k = 0; k < N; k++) {
      const pl = rnd(18).map((p, i) => (i < 2 ? { ...p, position: 'goleiro' } : p));
      const r = draw(pl, 4, 'incomplete');
      expect(new Set(allIds(r)).size).toBe(18);
      soma += Math.abs(avg(r.teams[4].players) - avg(pl));
    }
    expect(soma / N).toBeLessThan(0.45);
  });
});

describe('incompleto: o último time também fica equilibrado', () => {
  const rnd = (n) => Array.from({ length: n }, (_, i) => ({ id: i, name: `J${i}`, position: 'linha', stars: 1 + Math.floor(Math.random() * 3) }));
  const media = (t) => t.players.reduce((a, p) => a + p.stars, 0) / t.players.length;

  it('a média do último time fica perto da média geral (18 jogadores, 4 por time)', () => {
    let dif = 0;
    const N = 300;
    for (let k = 0; k < N; k++) {
      const pl = rnd(18);
      const plan = planDraw(pl, 4, 'incomplete');
      const r = balanceTeams(pl, plan.numTeams, 4, 'incomplete');
      const geral = pl.reduce((a, p) => a + p.stars, 0) / pl.length;
      dif += Math.abs(media(r.teams[r.teams.length - 1]) - geral);
    }
    expect(dif / N).toBeLessThan(0.3); // antes do ajuste ficava em ~0,68
  });

  it('sobrando só 1 jogador, quem fica é sorteado sem olhar o nível', () => {
    const vistos = { 1: 0, 2: 0, 3: 0 };
    const N = 300;
    for (let k = 0; k < N; k++) {
      const pl = Array.from({ length: 13 }, (_, i) => ({ id: i, name: `J${i}`, position: 'linha', stars: (i % 3) + 1 }));
      const r = balanceTeams(pl, 4, 4, 'incomplete');
      expect(r.teams[3].players).toHaveLength(1);
      vistos[r.teams[3].players[0].stars] += 1;
    }
    // os 3 níveis aparecem com frequência parecida (cada um é ~1/3 da lista)
    Object.values(vistos).forEach((v) => expect(v).toBeGreaterThan(N * 0.15));
  });

  it('os times cheios continuam parelhos e nenhum goleiro é trocado de time', () => {
    for (let k = 0; k < 100; k++) {
      const pl = rnd(18).map((p, i) => (i < 4 ? { ...p, position: 'goleiro' } : p));
      const plan = planDraw(pl, 4, 'incomplete');
      const r = balanceTeams(pl, plan.numTeams, 4, 'incomplete');
      expect(r.teams.map((t) => t.players.length)).toEqual([4, 4, 4, 4, 2]);
      const cheios = r.teams.slice(0, 4).map((t) => t.starSum);
      expect(Math.max(...cheios) - Math.min(...cheios)).toBeLessThanOrEqual(3);
      r.teams.slice(0, 4).forEach((t) => expect(t.players.filter((p) => p.position === 'goleiro')).toHaveLength(1));
      expect(new Set([...r.teams.flatMap((t) => t.players), ...r.reserves].map((p) => p.id)).size).toBe(18);
    }
  });
});

describe('restrições: juntos e separados', () => {
  const lv2 = (n, gks = 0) => Array.from({ length: n }, (_, i) => ({ id: i, name: `J${i}`, position: i < gks ? 'goleiro' : 'linha', stars: 2 }));
  const run = (players, per, left, restrictions, gk = 'fixed') => {
    const plan = planDraw(players, per, left, gk);
    return balanceTeams(players, plan.numTeams, per, left, Math.random, gk, restrictions);
  };
  const teamIdx = (r, id) => r.teams.findIndex((t) => t.players.some((p) => p.id === id));
  const apart = (ids, id = 'a') => ({ id, type: 'apart', playerIds: ids });
  const together = (ids, id = 't') => ({ id, type: 'together', playerIds: ids });

  it('separados: um trio nunca cai no mesmo time (500 sorteios) e o sorteio continua variando', () => {
    const vistos = new Set();
    for (let k = 0; k < 500; k++) {
      const r = run(lv2(16), 4, 'reserve', [apart([5, 6, 7])]);
      const t = [5, 6, 7].map((id) => teamIdx(r, id));
      expect(new Set(t).size).toBe(3);
      expect(r.restrictionIssues).toEqual([]);
      vistos.add(r.teams.map((x) => x.players.map((p) => p.id).sort((a, b) => a - b).join(',')).join('|'));
    }
    expect(vistos.size).toBeGreaterThan(200); // não ficou repetindo o mesmo sorteio
  });

  it('juntos: dupla e trio sempre no mesmo time (500 sorteios)', () => {
    for (let k = 0; k < 500; k++) {
      const r = run(lv2(16), 4, 'reserve', [together([0, 1], 't1'), together([8, 9, 10], 't2')]);
      expect(teamIdx(r, 0)).toBe(teamIdx(r, 1));
      expect(new Set([8, 9, 10].map((id) => teamIdx(r, id))).size).toBe(1);
      expect(r.restrictionIssues).toEqual([]);
    }
  });

  it('juntos com 2 jogadores de nível alto: cumpre a regra mesmo contra a serpentina e mantém tudo equilibrado', () => {
    const players = lv2(16).map((p) => (p.id < 2 ? { ...p, stars: 3 } : p.id > 11 ? { ...p, stars: 1 } : p));
    for (let k = 0; k < 100; k++) {
      const r = run(players, 4, 'reserve', [together([0, 1])]);
      expect(teamIdx(r, 0)).toBe(teamIdx(r, 1));
      expect(r.restrictionIssues).toEqual([]);
      const sums = r.teams.map((t) => t.starSum);
      expect(Math.max(...sums) - Math.min(...sums)).toBeLessThanOrEqual(3);
      expect(new Set(allIds(r)).size).toBe(16);
    }
  });

  it('funciona junto com o modo incompleto e com a reserva', () => {
    for (let k = 0; k < 200; k++) {
      const r = run(lv2(18), 4, 'incomplete', [apart([0, 1, 2], 'x'), together([3, 4], 'y')]);
      expect(r.teams.map((t) => t.players.length)).toEqual([4, 4, 4, 4, 2]);
      expect(new Set([0, 1, 2].map((id) => teamIdx(r, id))).size).toBe(3);
      expect(teamIdx(r, 3)).toBe(teamIdx(r, 4));
      expect(new Set(allIds(r)).size).toBe(18);
    }
  });

  it('goleiros: dois goleiros "separados" e goleiro "junto" com jogador de linha', () => {
    for (let k = 0; k < 200; k++) {
      const r = run(lv2(14, 2), 7, 'reserve', [together([0, 5], 't')]);
      expect(teamIdx(r, 0)).toBe(teamIdx(r, 5));
      r.teams.forEach((t) => expect(t.players.filter((p) => p.position === 'goleiro')).toHaveLength(1));
    }
  });

  it('impossível: 5 separados com só 4 times → avisa, não perde ninguém e cumpre o resto', () => {
    const r = run(lv2(16), 4, 'reserve', [apart([0, 1, 2, 3, 4], 'imp'), apart([10, 11], 'ok')]);
    expect(r.restrictionIssues.map((i) => i.id)).toEqual(['imp']);
    expect(teamIdx(r, 10)).not.toBe(teamIdx(r, 11));
    expect(new Set(allIds(r)).size).toBe(16);
  });

  it('contradição: os mesmos 2 jogadores "juntos" e "separados" → pelo menos uma é apontada', () => {
    const r = run(lv2(16), 4, 'reserve', [together([0, 1], 't'), apart([0, 1], 'a')]);
    expect(r.restrictionIssues.length).toBeGreaterThanOrEqual(1);
    expect(new Set(allIds(r)).size).toBe(16);
  });

  it('ids que não estão mais na lista são ignorados', () => {
    const r = run(lv2(16), 4, 'reserve', [apart([0, 999], 'x'), together([998, 999], 'y')]);
    expect(r.restrictionIssues).toEqual([]);
    expect(new Set(allIds(r)).size).toBe(16);
  });

  it('sem restrições: mesmo resultado de antes e lista de problemas vazia', () => {
    const r = run(lv2(16), 4, 'reserve', []);
    expect(r.restrictionIssues).toEqual([]);
    expect(r.teams.map((t) => t.players.length)).toEqual([4, 4, 4, 4]);
  });

  it('varredura: com restrições aleatórias ninguém some nem se repete', () => {
    for (const left of ['reserve', 'incomplete', 'substitute']) {
      for (let n = 10; n <= 20; n += 2) {
        for (let k = 0; k < 20; k++) {
          const players = lv2(n, 2).map((p) => ({ ...p, stars: 1 + (p.id % 3) }));
          const ids = players.map((p) => p.id).sort(() => Math.random() - 0.5);
          const rules = [apart(ids.slice(0, 3), 'a'), together(ids.slice(3, 5), 't')];
          const r = run(players, 4, left, rules);
          expect(new Set(allIds(r)).size, `${left}/n=${n}`).toBe(n);
        }
      }
    }
  });
});

describe('findImpossibleRestrictions', () => {
  const apart = (ids, id) => ({ id, type: 'apart', playerIds: ids });
  const together = (ids, id) => ({ id, type: 'together', playerIds: ids });
  it('separados demais para o número de times', () => {
    expect(findImpossibleRestrictions([apart([1, 2, 3, 4, 5], 'a')], 4, 4).map((i) => i.id)).toEqual(['a']);
    expect(findImpossibleRestrictions([apart([1, 2, 3, 4], 'a')], 4, 4)).toEqual([]);
  });
  it('juntos demais para o tamanho do time (somando grupos que se encontram)', () => {
    expect(findImpossibleRestrictions([together([1, 2, 3], 't1'), together([3, 4, 5], 't2')], 4, 4).map((i) => i.id)).toEqual(['t1', 't2']);
    expect(findImpossibleRestrictions([together([1, 2, 3], 't1')], 4, 4)).toEqual([]);
  });
  it('contradição entre juntos e separados', () => {
    const r = findImpossibleRestrictions([together([1, 2], 't'), apart([1, 2, 3], 'a')], 4, 4);
    expect(r.map((i) => i.id)).toEqual(['a']);
  });
});
