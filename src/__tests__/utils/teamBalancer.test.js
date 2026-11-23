import { describe, it, expect } from 'vitest';
import { balanceTeams, teamCount, parsePlayerList, planDraw, teamSizes } from '../../utils/teamBalancer';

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
