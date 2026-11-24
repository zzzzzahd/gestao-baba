// src/pages/tools/SorteadorTimes.jsx
//
// Substitui o antigo "Modo Visitante" (/visitor): mesma lógica de sorteio
// (src/utils/teamBalancer.js), agora como ferramenta pública com explicação,
// colagem de lista e resultado na própria página (sem anúncio recompensado).
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Shuffle, Play, Timer, Target, ListOrdered, Info, Users, Plus, X } from 'lucide-react';
import { ToolLayout, Panel, ErrorList, Field, CopyButton, inputCls } from '../../components/tools/ui';
import ExportTeamsImage from '../../components/tools/ExportTeamsImage';
import { TOOLS } from '../../content/toolsCatalog';
import { SITE_URL } from '../../content/guiasSeo';
import { balanceTeams, planDraw, teamSizes, findImpossibleRestrictions } from '../../utils/teamBalancer';
import { parseDetailedPlayerList, normalizeName } from '../../utils/parseDetailedPlayerList';

const tool = TOOLS.find((t) => t.slug === 'sorteador');
// Todo texto copiado e imagem baixada leva a marca e o link: é a divulgação da ferramenta.
const SHARE_LINE = `Sorteio feito no Draft Play: ${SITE_URL}${tool.path}`;
const STORAGE_KEY = 'visitor_players_list'; // mesma chave do modo visitante: listas antigas continuam valendo
const RESTRICTIONS_KEY = 'sorteador_restricoes'; // restrições (juntos/separados), salvas só neste navegador
const LEVELS = { 1: 'Abaixo da média', 2: 'Na média', 3: 'Acima da média' };
const MIN_PER_TEAM = 2;
const MAX_PER_TEAM = 11;

let idSeq = 0;
const newId = () => `${Date.now()}-${idSeq++}`;

// Opções em cartões compactos (só o nome). A explicação de cada uma abre e fecha em "Como funciona".
function OptionCards({ legend, options, value, onChange }) {
  const baseId = useId();
  const [open, setOpen] = useState(false);
  return (
    <div role="group" aria-labelledby={`${baseId}-legend`} className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span id={`${baseId}-legend`} className="text-[11px] font-black uppercase tracking-wider opacity-70">{legend}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${baseId}-info`}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-bold text-cyan-electric/80 hover:text-cyan-electric"
        >
          <Info size={13} aria-hidden="true" /> {open ? 'Fechar explicação' : 'Como funciona'}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`min-h-[44px] rounded-xl border px-2 py-2 text-center text-[11px] font-black uppercase tracking-wider leading-tight transition-all ${on ? 'border-cyan-electric bg-cyan-electric/10 text-cyan-electric' : 'border-white/10 bg-white/5 text-white/60 hover:border-white/25'}`}
            >
              {o.title}
            </button>
          );
        })}
      </div>
      {open && (
        <dl id={`${baseId}-info`} className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
          {options.map((o) => (
            <div key={o.value}>
              <dt className={`text-[11px] font-black uppercase tracking-wider ${value === o.value ? 'text-cyan-electric' : 'text-white/70'}`}>{o.title}</dt>
              <dd className="mt-0.5 text-[11px] leading-snug opacity-70">{o.desc}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

const RESTRICTION_LABEL = { together: 'Juntos', apart: 'Separados' };

// Remove de cada restrição os jogadores que não estão mais na lista e descarta as que ficaram com menos de 2.
const pruneRestrictions = (restrictions, players) => {
  const ids = new Set(players.map((p) => p.id));
  return restrictions
    .map((r) => ({ ...r, playerIds: r.playerIds.filter((id) => ids.has(id)) }))
    .filter((r) => r.playerIds.length >= 2);
};

// "Juntos" = mesmo time; "Separados" = nunca no mesmo time. Salvo só no navegador.
function RestrictionsPanel({ players, restrictions, issues, onAdd, onRemove }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('together');
  const [selected, setSelected] = useState([]);
  const nameOf = (id) => players.find((p) => p.id === id)?.name ?? '';
  const toggle = (id) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const submit = () => {
    if (selected.length < 2) return;
    onAdd({ id: newId(), type, playerIds: selected });
    setSelected([]);
    setOpen(false);
  };
  return (
    <section aria-labelledby="restricoes" className="card-glass rounded-2xl border border-border-mid p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="restricoes" className="flex items-center gap-2 text-base font-black"><Users size={16} className="text-cyan-electric" aria-hidden="true" /> Restrições (opcional)</h2>
          <p className="mt-0.5 text-[11px] opacity-60">Defina quem deve cair no mesmo time e quem nunca pode cair junto.</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => { setOpen((o) => !o); setSelected([]); }}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-cyan-electric/40 bg-cyan-electric/10 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-cyan-electric"
        >
          {open ? <><X size={12} aria-hidden="true" /> Cancelar</> : <><Plus size={12} aria-hidden="true" /> Nova</>}
        </button>
      </div>

      {open && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de restrição">
            {Object.entries(RESTRICTION_LABEL).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={type === v}
                onClick={() => setType(v)}
                className={`min-h-[44px] rounded-xl border px-2 py-2 text-[11px] font-black uppercase tracking-wider ${type === v ? 'border-cyan-electric bg-cyan-electric/10 text-cyan-electric' : 'border-white/10 bg-white/5 text-white/60'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-[11px] opacity-70">{type === 'together' ? 'Os jogadores marcados ficam sempre no mesmo time.' : 'Os jogadores marcados nunca ficam no mesmo time.'}</p>
          <ul className="grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2" aria-label="Jogadores da restrição">
            {players.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/5 bg-black/30 px-3 py-2 text-sm">
                  <input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
                  <span className="min-w-0 truncate">{p.name}{p.position === 'goleiro' ? ' (goleiro)' : ''}</span>
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={submit}
            disabled={selected.length < 2}
            className="w-full rounded-xl py-3 text-[11px] font-black uppercase tracking-widest text-black disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #00f2ff, #0066ff)' }}
          >
            Adicionar restrição
          </button>
          {selected.length < 2 && <p className="text-[11px] opacity-50">Marque pelo menos 2 jogadores.</p>}
        </div>
      )}

      {restrictions.length > 0 ? (
        <ul className="space-y-2">
          {restrictions.map((r) => {
            const issue = issues.find((i) => i.id === r.id);
            const nomes = r.playerIds.map(nameOf).join(', ');
            return (
              <li key={r.id} className="rounded-xl border border-white/5 bg-white/5 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 text-sm">
                    <span className={`mr-2 rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${r.type === 'together' ? 'bg-cyan-electric/15 text-cyan-electric' : 'bg-orange-400/15 text-orange-300'}`}>{RESTRICTION_LABEL[r.type]}</span>
                    {nomes}
                  </p>
                  <button type="button" aria-label={`Remover restrição ${RESTRICTION_LABEL[r.type]}: ${nomes}`} onClick={() => onRemove(r.id)} className="shrink-0 p-1 text-red-400">
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
                {issue && <p className="mt-1.5 text-[11px] text-yellow-300">{issue.reason}</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        !open && <p className="text-[11px] opacity-50">Nenhuma restrição. O sorteio fica livre.</p>
      )}
    </section>
  );
}

export default function SorteadorTimes() {
  const navigate = useNavigate();
  const [players, setPlayers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('linha');
  const [stars, setStars] = useState(2);
  const [paste, setPaste] = useState('');
  const [perTeam, setPerTeam] = useState(5);
  const [perTeamText, setPerTeamText] = useState('5'); // texto digitado (permite apagar/digitar livremente)
  const [leftover, setLeftover] = useState('reserve'); // reserve | incomplete | substitute
  const [gkMode, setGkMode] = useState('fixed'); // fixed (conta no time) | separate (vaga à parte) | court (fila da quadra)
  const [restrictions, setRestrictions] = useState([]); // [{ id, type: 'together'|'apart', playerIds }]
  const [result, setResult] = useState(null);
  const [formError, setFormError] = useState('');
  const [importInfo, setImportInfo] = useState(null); // { text, warnings } após importar uma lista
  const resultRef = useRef(null);

  // Carrega/salva só no navegador (nada vai para servidor).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) {
        setPlayers(saved.filter((p) => p && typeof p.name === 'string').map((p) => ({
          id: p.id ?? newId(), name: p.name, position: p.position === 'goleiro' ? 'goleiro' : 'linha',
          stars: [1, 2, 3].includes(p.stars) ? p.stars : 2,
        })));
      }
    } catch { /* lista corrompida: começa vazia */ }
    try {
      const savedR = JSON.parse(localStorage.getItem(RESTRICTIONS_KEY) || '[]');
      if (Array.isArray(savedR)) {
        setRestrictions(savedR.filter((r) => r && (r.type === 'together' || r.type === 'apart') && Array.isArray(r.playerIds)).map((r) => ({ id: r.id ?? newId(), type: r.type, playerIds: r.playerIds })));
      }
    } catch { /* restrições corrompidas: começa sem */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(players)); } catch { /* storage cheio */ }
  }, [players, loaded]);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(RESTRICTIONS_KEY, JSON.stringify(restrictions)); } catch { /* storage cheio */ }
  }, [restrictions, loaded]);
  // Jogador removido da lista sai das restrições (e a restrição some se sobrar menos de 2).
  useEffect(() => {
    if (!loaded) return;
    setRestrictions((prev) => {
      const next = pruneRestrictions(prev, players);
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
  }, [players, loaded]);

  const plan = useMemo(() => planDraw(players, perTeam, leftover, gkMode), [players, perTeam, leftover, gkMode]);
  const need = plan.minPool;
  const numTeams = plan.numTeams;
  const lineOnly = plan.resolved !== 'fixed'; // goleiros fora da conta de jogadores por time
  const teamSize = perTeam + (gkMode === 'separate' ? 1 : 0);
  const restrictionWarnings = useMemo(() => findImpossibleRestrictions(restrictions, numTeams, teamSize), [restrictions, numTeams, teamSize]);
  const allEqualLevels = players.length > 0 && players.every((p) => p.stars === players[0].stars);

  // Compara sem diferenciar maiúsculas e acentos (João = joao), igual à importação.
  const exists = (n) => players.some((p) => normalizeName(p.name) === normalizeName(n));

  // Campo "Jogadores por time": deixa digitar/apagar livremente e só aplica o limite ao sair do campo.
  const handlePerTeamChange = (e) => {
    const raw = e.target.value;
    setPerTeamText(raw);
    const n = Number(raw);
    if (raw !== '' && Number.isFinite(n) && n >= MIN_PER_TEAM && n <= MAX_PER_TEAM) {
      setPerTeam(Math.floor(n));
      setResult(null);
    }
  };
  const handlePerTeamBlur = () => {
    const n = Math.max(MIN_PER_TEAM, Math.min(MAX_PER_TEAM, Math.floor(Number(perTeamText)) || MIN_PER_TEAM));
    setPerTeam(n);
    setPerTeamText(String(n));
    setResult(null);
  };

  const addPlayer = () => {
    const n = name.trim();
    if (!n) { setFormError('Digite o nome do jogador.'); return; }
    if (exists(n)) { setFormError(`"${n}" já está na lista.`); return; }
    setFormError('');
    setImportInfo(null);
    setPlayers((prev) => [...prev, { id: newId(), name: n.slice(0, 40), position, stars }]);
    setName('');
    setResult(null);
  };

  // Aceita "1. Nome" (posição linha, nível 2) ou "1. Nome - Linha - 2" (tudo preenchido).
  const importPaste = () => {
    const { players: parsed, duplicates: dupInPaste, warnings } = parseDetailedPlayerList(paste);
    if (!parsed.length && !dupInPaste.length) {
      setImportInfo(null);
      setFormError('Nenhum nome encontrado no texto colado.');
      return;
    }

    const seen = new Set(players.map((p) => normalizeName(p.name)));
    let duplicates = dupInPaste.length;
    const fresh = [];
    parsed.forEach((p) => {
      if (seen.has(normalizeName(p.name))) { duplicates += 1; return; }
      fresh.push({ id: newId(), name: p.name, position: p.position, stars: p.stars });
    });

    if (!fresh.length) {
      setImportInfo(null);
      setFormError('Todos os nomes colados já estão na lista.');
      return;
    }

    const imported = `${fresh.length} ${fresh.length === 1 ? 'jogador importado' : 'jogadores importados'}.`;
    const ignored = duplicates
      ? ` ${duplicates} ${duplicates === 1 ? 'nome repetido ignorado' : 'nomes repetidos ignorados'}.`
      : '';
    setFormError('');
    setImportInfo({ text: `${imported}${ignored}`, warnings });
    setPlayers((prev) => [...prev, ...fresh]);
    setPaste('');
    setResult(null);
  };

  const update = (id, patch) => { setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))); setResult(null); };
  const remove = (id) => { setPlayers((prev) => prev.filter((p) => p.id !== id)); setResult(null); };

  const errors = useMemo(() => {
    const e = [];
    if (plan.pool < plan.minPool) {
      const falta = plan.minPool - plan.pool;
      if (lineOnly) e.push(`Sem contar os goleiros, com ${perTeam} por time, são necessários pelo menos ${plan.minPool} jogadores de linha (faltam ${falta}).`);
      else if (leftover === 'reserve') e.push(`Com ${perTeam} por time, são necessários pelo menos ${plan.minPool} jogadores (faltam ${falta}).`);
      else e.push(`Com ${perTeam} por time, são necessários pelo menos ${plan.minPool} jogadores para formar 2 times (faltam ${falta}).`);
    } else if (numTeams < 2) e.push('Jogadores insuficientes para formar 2 times.');
    return e;
  }, [plan, lineOnly, perTeam, leftover, numTeams]);

  // Prévia do resultado para a lista atual (antes de sortear).
  const preview = (() => {
    if (!players.length || errors.length) return null;
    const sz = teamSizes(plan.pool, numTeams, perTeam, leftover);
    const resto = plan.pool - sz.reduce((x, y) => x + y, 0);
    let txt = `Com ${plan.pool} ${lineOnly ? 'jogadores de linha' : 'jogadores'}: ${sz.join(' + ')}`;
    if (leftover === 'reserve' && resto > 0) txt += `, mais ${resto} na reserva`;
    if (leftover === 'incomplete') {
      const falta = perTeam - sz[sz.length - 1];
      if (falta > 0) txt += `. O último time pede ${falta} ${falta === 1 ? 'suplente' : 'suplentes'} de outros times`;
    }
    return `${txt}.`;
  })();
  const gkNote = plan.gks === 0
    ? 'Nenhum goleiro na lista: marque a posição "Goleiro" nos jogadores para usar esta opção.'
    : gkMode === 'court'
      ? (plan.resolved === 'fixed'
        ? `Com ${plan.gks} ${plan.gks === 1 ? 'goleiro' : 'goleiros'} e ${numTeams} times: um fixo em cada time.`
        : `Com ${plan.gks} ${plan.gks === 1 ? 'goleiro' : 'goleiros'} e ${numTeams} times: os goleiros ficam numa fila da quadra, fora dos times.`)
      : null;

  const draw = () => {
    if (errors.length) return;
    const r = balanceTeams(players, numTeams, perTeam, leftover, Math.random, gkMode, restrictions);
    setResult(r);
    setTimeout(() => resultRef.current?.focus(), 0);
  };

  const resultText = result && [
    ...result.teams.map((t) => `${t.name}${t.missing > 0 ? ` (faltam ${t.missing}: completar com suplentes)` : ''}\n${t.players.map((p) => `- ${p.name}${p.position === 'goleiro' ? ' (goleiro)' : ''}`).join('\n')}`),
    result.goalkeeperQueue.length ? `GOLEIROS DA QUADRA\n${result.goalkeeperQueue.map((p) => `- ${p.name}`).join('\n')}` : null,
    result.reserves.length ? `RESERVAS\n${result.reserves.map((p) => `- ${p.name}`).join('\n')}` : null,
    SHARE_LINE,
  ].filter(Boolean).join('\n\n');

  const toScoreboard = () => {
    localStorage.setItem('temp_teams', JSON.stringify(result.teams));
    if (result.reserves.length) localStorage.setItem('temp_reserves', JSON.stringify(result.reserves));
    else localStorage.removeItem('temp_reserves');
    navigate('/visitor-match');
  };

  return (
    <ToolLayout
      slug={tool.slug}
      title="Sorteador de times equilibrados"
      metaTitle={tool.title}
      metaDescription={tool.description}
      intro="Monte a lista de jogadores, informe o nível e a posição de cada um (se quiser) e sorteie times parelhos para o baba. Sem cadastro, direto no navegador."
      howTo={[
        'Adicione os jogadores um a um ou cole a lista do grupo, um por linha. Só o nome já basta ("1. João": entra como "na média" e "linha"). Para já trazer tudo preenchido, use "1. João - Linha - 2" (nível: 1 abaixo da média, 2 na média, 3 acima da média; posição: Linha ou Goleiro).',
        'Ajuste o nível (abaixo, na média ou acima) e a posição (linha ou goleiro) de cada jogador na lista.',
        'Defina quantos jogam por time, o que fazer com quem sobrar (reserva, time incompleto pedindo suplentes, ou dividir a falta) e como contar o goleiro. Clique em sortear; sorteie de novo quantas vezes quiser.',
        'Copie os times para mandar no grupo ou clique em "Começar a partida" para abrir o placar com cronômetro e fila de times.',
      ]}
      premises={[
        'Restrições: "Juntos" mantém os jogadores marcados no mesmo time e "Separados" impede que caiam no mesmo time. O sorteio repete até cumprir todas, sem perder o equilíbrio por nível; se alguma for impossível (por exemplo, separar mais jogadores do que há times), avisa qual.',
        'Goleiros são distribuídos primeiro, um por time. Em "Conta no time", o goleiro é 1 dos jogadores por time e os que sobram jogam na linha. Em "Vaga à parte", ele não entra na conta (time = jogadores de linha + 1 goleiro) e os que sobram ficam na reserva. Em "Fila da quadra", o goleiro só fica fixo no time se houver exatamente 1 por time; senão os goleiros formam uma fila da quadra, fora dos times.',
        'Os demais jogadores são ordenados por nível e distribuídos em serpentina (A B C D, D C B A, A B C D…), para que cada time receba craques, medianos e iniciantes em proporção parecida. Dentro do mesmo nível, a ordem é aleatória.',
        'Com "Reserva", todos os times têm o mesmo tamanho e quem sobra fica na reserva. Com "Incompleto", os times fecham com o número escolhido e só o último fica com menos jogadores; o sorteio avisa quantos suplentes faltam para completá-lo. Esse último time recebe uma mistura de todos os níveis (a média dele fica parecida com a dos outros) e, se sobrar só 1 jogador, ele é escolhido ao acaso, sem olhar o nível. Com "Dividir a falta", todos jogam e a falta é dividida entre os times.',
      ]}
      limitations="O equilíbrio depende dos níveis que você informar: o método é uma heurística e não garante times idênticos, principalmente com poucos jogadores. Se ninguém tiver nível definido, o sorteio é praticamente aleatório."
    >
      <Panel>
        <div className="grid grid-cols-3 gap-3 items-end">
          <div className="col-span-3 sm:col-span-1">
            <Field label="Jogadores por time" hint={`Mínimo de ${need} jogadores${lineOnly ? ' de linha' : ''}`}>
              <input
                type="number"
                inputMode="numeric"
                min={MIN_PER_TEAM}
                max={MAX_PER_TEAM}
                value={perTeamText}
                onChange={handlePerTeamChange}
                onBlur={handlePerTeamBlur}
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        <OptionCards
          legend="Suplentes (se sobrar gente)"
          value={leftover}
          onChange={(v) => { setLeftover(v); setResult(null); }}
          options={[
            { value: 'reserve', title: 'Reserva', desc: `Times fechados com ${perTeam}; quem sobrar fica aguardando como reserva.` },
            { value: 'incomplete', title: 'Incompleto', desc: 'Times formados mesmo sem completar; a falta fica concentrada em 1 time (o último), que pede suplentes de outros times. O último time recebe jogadores de todos os níveis, para a média ficar parecida com a dos outros; se sobrar só 1 jogador, ele é escolhido ao acaso.' },
            { value: 'substitute', title: 'Dividir a falta', desc: 'Todos jogam e a falta é dividida entre os times (por exemplo, todos com 1 a menos).' },
          ]}
        />

        <OptionCards
          legend="Goleiro no sorteio"
          value={gkMode}
          onChange={(v) => { setGkMode(v); setResult(null); }}
          options={[
            { value: 'court', title: 'Fila da quadra', desc: 'Goleiro fixo no time se houver exatamente 1 por time; senão ele é da quadra (fila), fora dos times.' },
            { value: 'fixed', title: 'Conta no time', desc: 'Goleiro é sempre 1 dos jogadores por time.' },
            { value: 'separate', title: 'Vaga à parte', desc: `Goleiro nunca entra na conta de linha: cada time tem ${perTeam} de linha + 1 goleiro.` },
          ]}
        />
        {gkNote && <p className="text-[11px] text-cyan-electric">{gkNote}</p>}

        <div role="status" className="rounded-xl border border-cyan-electric/30 bg-cyan-electric/5 px-3 py-2 text-xs">
          <strong className="text-cyan-electric">Como vai ficar: </strong>
          {preview ?? 'adicione jogadores para ver como os times vão ficar.'}
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-black">Adicionar jogador</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Nome">
            <input type="text" value={name} maxLength={40} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPlayer()} className={inputCls} />
          </Field>
          <Field label="Posição">
            <select value={position} onChange={(e) => setPosition(e.target.value)} className={inputCls}>
              <option value="linha">Linha</option>
              <option value="goleiro">Goleiro</option>
            </select>
          </Field>
          <Field label="Nível">
            <select value={stars} onChange={(e) => setStars(Number(e.target.value))} className={inputCls}>
              {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
        <button type="button" onClick={addPlayer} className="px-5 py-3 rounded-xl border border-cyan-electric/30 bg-cyan-electric/10 text-cyan-electric text-xs font-black uppercase tracking-wider">
          + Adicionar
        </button>

        <Field
          label="Ou cole uma lista (um jogador por linha)"
          hint="Só o nome ou completo: 1. Nome - Linha - 2 (nível: 1 abaixo, 2 na média, 3 acima)"
        >
          <textarea
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            className={inputCls}
            placeholder={'1. João\n2. Bruno - Linha - 3\n3. Tiago - Goleiro - 2'}
          />
        </Field>
        <button type="button" onClick={importPaste} disabled={!paste.trim()} className="px-5 py-3 rounded-xl border border-white/15 bg-white/5 text-xs font-black uppercase tracking-wider disabled:opacity-40">
          Importar lista
        </button>
        {formError && <p role="alert" className="text-[12px] text-red-400 font-bold">{formError}</p>}
        {importInfo && (
          <div role="status" className="space-y-1">
            <p className="text-[12px] text-green-400 font-bold">{importInfo.text}</p>
            {importInfo.warnings.length > 0 && (
              <ul className="text-[11px] text-yellow-300 space-y-0.5 list-disc pl-4">
                {importInfo.warnings.slice(0, 5).map((w) => <li key={w}>{w}</li>)}
                {importInfo.warnings.length > 5 && <li>e mais {importInfo.warnings.length - 5} aviso(s).</li>}
              </ul>
            )}
          </div>
        )}
      </Panel>

      {players.length > 0 && (
        <section aria-labelledby="lista" className="card-glass rounded-2xl border border-border-mid p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="lista" className="text-base font-black">Jogadores ({players.length})</h2>
            <button type="button" onClick={() => { setPlayers([]); setRestrictions([]); setResult(null); setImportInfo(null); }} className="flex items-center gap-1 text-[11px] font-black text-red-400 uppercase tracking-wider">
              <Trash2 size={12} aria-hidden="true" /> Limpar tudo
            </button>
          </div>
          <ul className="space-y-2">
            {players.map((p, i) => (
              // Celular: nome (editável) + lixeira na 1ª linha, posição e nível na 2ª. Desktop: tudo numa linha.
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-2 items-center bg-white/5 rounded-xl border border-white/5 p-2.5">
                <input
                  type="text"
                  value={p.name}
                  maxLength={40}
                  aria-label={`Nome do jogador ${i + 1}`}
                  onChange={(e) => update(p.id, { name: e.target.value })}
                  onBlur={() => { const n = p.name.trim(); if (n !== p.name || !n) update(p.id, { name: n || `Jogador ${i + 1}` }); }}
                  className="min-w-0 w-full bg-black/40 border border-white/10 rounded-lg text-sm font-bold px-3 py-2"
                />
                <button type="button" aria-label={`Remover ${p.name}`} onClick={() => remove(p.id)} className="p-2 text-red-400 col-start-2 row-start-1 sm:col-start-4">
                  <Trash2 size={14} aria-hidden="true" />
                </button>
                <div className="col-span-2 grid grid-cols-2 gap-2 sm:contents">
                  <select aria-label={`Posição de ${p.name}`} value={p.position} onChange={(e) => update(p.id, { position: e.target.value })} className="min-w-0 bg-black/40 border border-white/10 rounded-lg text-xs px-2 py-2 sm:col-start-2 sm:row-start-1">
                    <option value="linha">Linha</option>
                    <option value="goleiro">Goleiro</option>
                  </select>
                  <select aria-label={`Nível de ${p.name}`} value={p.stars} onChange={(e) => update(p.id, { stars: Number(e.target.value) })} className="min-w-0 bg-black/40 border border-white/10 rounded-lg text-xs px-2 py-2 sm:col-start-3 sm:row-start-1">
                    {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[11px] opacity-50">A lista fica salva só neste navegador, para você não perdê-la ao recarregar. "Limpar tudo" apaga.</p>
        </section>
      )}

      {players.length >= 2 && (
        <RestrictionsPanel
          players={players}
          restrictions={restrictions}
          issues={restrictionWarnings}
          onAdd={(r) => { setRestrictions((prev) => [...prev, r]); setResult(null); }}
          onRemove={(id) => { setRestrictions((prev) => prev.filter((r) => r.id !== id)); setResult(null); }}
        />
      )}

      {players.length > 0 && <ErrorList errors={errors} />}

      {players.length > 0 && (
        <div className="space-y-2">
          <button type="button" onClick={draw} disabled={errors.length > 0}
            className="w-full py-4 rounded-2xl font-black text-black uppercase text-sm tracking-widest flex items-center justify-center gap-3 disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #00f2ff, #0066ff)' }}>
            <Shuffle size={18} aria-hidden="true" /> {result ? 'Sortear de novo' : 'Sortear times'}
          </button>
          {allEqualLevels && !errors.length && (
            <p role="status" className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-3 py-2 text-xs text-yellow-300">Todos os jogadores estão com o mesmo nível: o sorteio será praticamente aleatório. Ajuste os níveis na lista acima para equilibrar melhor.</p>
          )}
        </div>
      )}

      {result && (
        <section ref={resultRef} tabIndex={-1} aria-live="polite" aria-labelledby="times" className="space-y-4 outline-none">
          <h2 id="times" className="text-base font-black">Times sorteados</h2>
          {restrictions.length > 0 && (result.restrictionIssues.length === 0 ? (
            <p role="status" className="text-[11px] text-cyan-electric">Todas as restrições foram respeitadas.</p>
          ) : (
            <div role="status" className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-3 py-2 text-xs text-yellow-300">
              <p className="font-bold">Não foi possível cumprir {result.restrictionIssues.length === 1 ? 'esta restrição' : 'estas restrições'}:</p>
              <ul className="mt-1 list-disc pl-4">
                {result.restrictionIssues.map((i) => (
                  <li key={i.id}>{RESTRICTION_LABEL[i.type]}: {i.playerIds.map((id) => players.find((p) => p.id === id)?.name).filter(Boolean).join(', ')}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="grid sm:grid-cols-2 gap-3">
            {result.teams.map((t) => (
              <div key={t.id} className="card-glass rounded-xl border border-border-mid p-4">
                <h3 className="text-sm font-black text-cyan-electric">{t.name}</h3>
                <p className="text-[11px] opacity-50 mb-2">{t.players.length} {t.players.length === 1 ? 'jogador' : 'jogadores'} · soma de níveis {t.starSum}{t.players.length > 0 ? ` · média ${(t.starSum / t.players.length).toFixed(1).replace('.', ',')}` : ''}</p>
                {t.missing > 0 && (
                  <p className="text-[11px] text-yellow-300 mb-2">Faltam {t.missing}: complete com {t.missing === 1 ? 'um suplente' : 'suplentes'} de outros times.</p>
                )}
                <ul className="text-sm space-y-1">
                  {t.players.map((p) => <li key={p.id}>{p.name}{p.position === 'goleiro' ? ' 🧤' : ''}</li>)}
                </ul>
              </div>
            ))}
          </div>
          {result.goalkeeperQueue.length > 0 && (
            <p className="text-sm"><strong>Goleiros da quadra (fila):</strong> {result.goalkeeperQueue.map((p) => p.name).join(', ')}. Os dois primeiros defendem a partida e os demais esperam a vez.</p>
          )}
          {result.reserves.length > 0 && (
            <p className="text-sm"><strong>Reservas:</strong> {result.reserves.map((p) => p.name).join(', ')}</p>
          )}
          {/* Próximo passo principal: abrir o placar com os times sorteados */}
          <div className="rounded-3xl border border-cyan-electric/40 bg-gradient-to-br from-cyan-electric/10 to-transparent p-4 space-y-3">
            <button
              type="button"
              onClick={toScoreboard}
              className="w-full py-4 rounded-2xl font-black text-black uppercase text-sm tracking-widest flex items-center justify-center gap-3 shadow-[0_0_24px_rgba(0,229,255,0.35)] transition hover:brightness-110 active:scale-[0.99]"
              style={{ background: 'linear-gradient(135deg, #00f2ff, #0066ff)' }}
            >
              <Play size={18} aria-hidden="true" /> Começar a partida com esses times
            </button>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] leading-tight opacity-80">
              <span className="flex flex-col items-center gap-1"><Timer size={16} className="text-cyan-electric" aria-hidden="true" />Cronômetro</span>
              <span className="flex flex-col items-center gap-1"><Target size={16} className="text-cyan-electric" aria-hidden="true" />Placar com toque</span>
              <span className="flex flex-col items-center gap-1"><ListOrdered size={16} className="text-cyan-electric" aria-hidden="true" />Fila de times</span>
            </div>
            <p className="text-center text-[11px] opacity-55">Sem cadastro, direto no navegador. Os times sorteados já entram no placar.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={resultText} label="Copiar times" />
            <ExportTeamsImage teams={result.teams} reserves={result.reserves} goalkeeperQueue={result.goalkeeperQueue} />
          </div>
          <p className="text-[11px] opacity-50">O texto copiado e a imagem já levam a marca e o link do Draft Play.</p>
        </section>
      )}
    </ToolLayout>
  );
}
