import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../components/Logo', () => ({ default: () => <div>Logo</div> }));

// html2canvas agora é import dinâmico: mock no topo do arquivo (nunca dentro de it()).
// `unavailable` simula falha ao carregar o módulo (o getter lança dentro do try do componente).
const h2c = vi.hoisted(() => ({ fn: vi.fn(), unavailable: false }));
vi.mock('html2canvas', () => ({
  get default() {
    if (h2c.unavailable) throw new Error('módulo indisponível');
    return h2c.fn;
  },
}));

import FerramentasPage from '../../pages/FerramentasPage';
import TorneioCalculadora from '../../pages/tools/TorneioCalculadora';
import DivisaoDespesas from '../../pages/tools/DivisaoDespesas';
import OrganizadorPresenca from '../../pages/tools/OrganizadorPresenca';
import TabelaJogos from '../../pages/tools/TabelaJogos';
import SorteadorTimes from '../../pages/tools/SorteadorTimes';
import { TOOLS } from '../../content/toolsCatalog';

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('Hub /ferramentas', () => {
  it('tem um h1 e um link para cada ferramenta do catálogo', () => {
    wrap(<FerramentasPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    for (const t of TOOLS) {
      expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === t.path)).toBe(true);
    }
  });
});

describe('Calculadora de torneio', () => {
  it('8 equipes, mata-mata: 7 jogos; 6 equipes pontos corridos ida e volta: 30', () => {
    wrap(<TorneioCalculadora />);
    const results = screen.getByLabelText('Resultado', { selector: 'section' });
    expect(within(results).getAllByText('Jogos')[0].nextSibling.textContent).toBe('7');
    fireEvent.click(screen.getByRole('button', { name: 'Pontos corridos' }));
    type('Equipes', '6');
    fireEvent.click(screen.getByRole('button', { name: 'Ida e volta' }));
    expect(within(screen.getByLabelText('Resultado', { selector: 'section' })).getAllByText('Jogos')[0].nextSibling.textContent).toBe('30');
  });
  it('mostra erro com 1 equipe e some o resultado', () => {
    wrap(<TorneioCalculadora />);
    type('Equipes', '1');
    expect(screen.getByRole('alert').textContent).toMatch(/pelo menos 2 equipes/i);
    expect(screen.queryByText('Resultado')).toBeNull();
  });
  it('campo vazio não quebra', () => {
    wrap(<TorneioCalculadora />);
    type('Equipes', '');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});

describe('Divisão de despesas', () => {
  it('R$ 200 / 12 pagantes → R$ 16,67 por pessoa', () => {
    wrap(<DivisaoDespesas />);
    type(/Quadra/i, '150');
    type(/Arbitragem/i, '50');
    const r = screen.getByLabelText('Resultado', { selector: 'section' });
    expect(within(r).getByText('Total').nextSibling.textContent).toBe('R$ 200,00');
    expect(within(r).getByText('Por participante').nextSibling.textContent).toBe('R$ 16,67');
  });
  it('valor inválido mostra mensagem', () => {
    wrap(<DivisaoDespesas />);
    type(/Quadra/i, 'abc');
    expect(screen.getByRole('alert').textContent).toMatch(/valor inválido/i);
  });
});

describe('Lista de presença', () => {
  it('conta confirmados, ausentes, reservas e times', () => {
    wrap(<OrganizadorPresenca />);
    type('Lista de jogadores', '1. Ana\n2. Bia\n3. Caio\n4. Davi\n5. Edu\n6. Fer\n7. Gui');
    type('Jogadores por time', '3');
    for (const n of ['Ana', 'Bia', 'Caio', 'Davi', 'Edu', 'Fer', 'Gui']) fireEvent.click(screen.getByLabelText(n));
    const r = screen.getByLabelText('Resumo', { selector: 'section' });
    expect(within(r).getByText('Confirmados').nextSibling.textContent).toBe('7');
    expect(within(r).getByText('Times possíveis').nextSibling.textContent).toBe('2');
    expect(within(r).getByText('Reservas').nextSibling.textContent).toBe('1');
    fireEvent.click(screen.getByLabelText('Gui'));
    expect(within(screen.getByLabelText('Resumo', { selector: 'section' })).getByText('Ausentes').nextSibling.textContent).toBe('1');
  });
});

describe('Tabela de jogos', () => {
  it('gera pontos corridos com folga para 5 equipes', () => {
    wrap(<TabelaJogos />);
    type('Equipes (uma por linha)', 'A\nB\nC\nD\nE');
    fireEvent.click(screen.getByRole('button', { name: 'Gerar tabela' }));
    expect(screen.getAllByText(/^Folga:/).length).toBe(5);
  });
  it('bloqueia nomes repetidos', () => {
    wrap(<TabelaJogos />);
    type('Equipes (uma por linha)', 'A\nB\na');
    expect(screen.getByRole('alert').textContent).toMatch(/repetidos/i);
    expect(screen.getByRole('button', { name: 'Gerar tabela' })).toBeDisabled();
  });
});

describe('Sorteador', () => {
  it('importa lista, sorteia 2 times de 3 e mostra todos os jogadores', () => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type('Jogadores por time', '3');
    type(/Ou cole uma lista/i, 'Ana\nBia\nCaio\nDavi\nEdu\nFer');
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    fireEvent.click(screen.getByRole('button', { name: /Sortear times/i }));
    const teams = screen.getByLabelText('Times sorteados', { selector: 'section' });
    expect(within(teams).getAllByRole('listitem')).toHaveLength(6);
  });
  it('mostra o nome de cada jogador na lista e permite corrigir nome, posição e nível', () => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type(/Ou cole uma lista/i, 'Ana\nBia');
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    expect(screen.getByLabelText('Nome do jogador 1').value).toBe('Ana');
    expect(screen.getByLabelText('Nome do jogador 2').value).toBe('Bia');
    fireEvent.change(screen.getByLabelText('Nome do jogador 2'), { target: { value: 'Beatriz' } });
    expect(screen.getByLabelText('Nome do jogador 2').value).toBe('Beatriz');
    fireEvent.change(screen.getByLabelText('Posição de Beatriz'), { target: { value: 'goleiro' } });
    expect(screen.getByLabelText('Posição de Beatriz').value).toBe('goleiro');
    fireEvent.change(screen.getByLabelText('Nível de Beatriz'), { target: { value: '3' } });
    expect(screen.getByLabelText('Nível de Beatriz').value).toBe('3');
    // nome apagado volta para um nome padrão ao sair do campo
    fireEvent.change(screen.getByLabelText('Nome do jogador 1'), { target: { value: '   ' } });
    fireEvent.blur(screen.getByLabelText('Nome do jogador 1'));
    expect(screen.getByLabelText('Nome do jogador 1').value).toBe('Jogador 1');
  });
  it('avisa quando faltam jogadores', () => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type('Nome', 'Ana');
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar' }));
    expect(screen.getByRole('alert').textContent).toMatch(/pelo menos 10 jogadores/i);
  });
});

describe('Sorteador — importação detalhada da lista', () => {
  const colar = (texto) => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type(/Ou cole uma lista/i, texto);
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
  };
  it('lê nome, posição e nível, e usa o padrão (linha, nível 2) quando só vem o nome', () => {
    colar('1. Ana\n2. Bruno - Goleiro - 3\n3. Tiago - Linha - 1');
    expect(screen.getByText(/3 jogadores importados/)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do jogador 2').value).toBe('Bruno');
    expect(screen.getByLabelText('Posição de Ana').value).toBe('linha');
    expect(screen.getByLabelText('Nível de Ana').value).toBe('2');
    expect(screen.getByLabelText('Posição de Bruno').value).toBe('goleiro');
    expect(screen.getByLabelText('Nível de Bruno').value).toBe('3');
    expect(screen.getByLabelText('Nível de Tiago').value).toBe('1');
  });
  it('ignora repetidos sem diferenciar maiúsculas e acentos e informa quantos', () => {
    colar('João\njoao\nBia');
    expect(screen.getByText(/2 jogadores importados\. 1 nome repetido ignorado\./)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do jogador 1').value).toBe('João');
  });
  it('avisa quando posição ou nível não são reconhecidos e usa o padrão', () => {
    colar('Carlos - banana');
    expect(screen.getByText(/Linha 1: "banana" não foi reconhecido/)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do jogador 1').value).toBe('Carlos');
    expect(screen.getByLabelText('Posição de Carlos').value).toBe('linha');
  });
  it('a lista importada continua com nome editável', () => {
    colar('Bruno - Goleiro - 3');
    fireEvent.change(screen.getByLabelText('Nome do jogador 1'), { target: { value: 'Bruninho' } });
    expect(screen.getByLabelText('Posição de Bruninho').value).toBe('goleiro');
    expect(screen.getByLabelText('Nível de Bruninho').value).toBe('3');
  });
});

describe('Exportar imagem dos times', () => {
  beforeEach(() => {
    h2c.fn.mockReset();
    h2c.unavailable = false;
  });
  const sortear = () => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type('Jogadores por time', '3');
    type(/Ou cole uma lista/i, 'Ana\nBia\nCaio\nDavi\nEdu\nFer');
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    fireEvent.click(screen.getByRole('button', { name: /Sortear times/i }));
  };
  it('flag desligada: botão baixa direto, sem modal de anúncio', async () => {
    sortear();
    h2c.fn.mockResolvedValue({ toBlob: (cb) => cb(new Blob(['x'])) });
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    fireEvent.click(screen.getByRole('button', { name: /Baixar imagem dos times/i }));
    expect(screen.queryByText(/Assista a um anúncio curto/i)).toBeNull();
    await waitFor(() => expect(h2c.fn).toHaveBeenCalled());
  });
  it('flag ligada: abre o modal e só gera a imagem depois', () => {
    vi.stubEnv('VITE_TOOLS_REWARDED_EXPORT', 'true');
    sortear();
    fireEvent.click(screen.getByRole('button', { name: /Baixar imagem dos times/i }));
    expect(screen.getByText(/Assista a um anúncio curto/i)).toBeInTheDocument();
    expect(h2c.fn).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
  it('sem html2canvas mostra erro amigável e o texto continua copiável', async () => {
    sortear();
    h2c.unavailable = true;
    fireEvent.click(screen.getByRole('button', { name: /Baixar imagem dos times/i }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Copiar times/);
    expect(screen.getByRole('button', { name: /Copiar times/i })).toBeInTheDocument();
  });
});

import GeradorRegulamento from '../../pages/tools/GeradorRegulamento';
import ControleFinanceiro from '../../pages/tools/ControleFinanceiro';

describe('Gerador de regulamento', () => {
  it('exige o nome e mantém o botão desabilitado', () => {
    wrap(<GeradorRegulamento />);
    expect(screen.getByRole('alert').textContent).toMatch(/nome do torneio/i);
    expect(screen.getByRole('button', { name: 'Gerar regulamento' })).toBeDisabled();
  });
  it('gera o texto, que fica editável, e some a seção de pontuação no mata-mata', () => {
    wrap(<GeradorRegulamento />);
    type('Nome do torneio', 'Copa Teste');
    fireEvent.click(screen.getByRole('button', { name: 'Gerar regulamento' }));
    const ta = screen.getByLabelText('Texto do regulamento');
    expect(ta.value).toContain('COPA TESTE');
    expect(ta.value).toMatch(/PONTUAÇÃO, CLASSIFICAÇÃO E DESEMPATE/);
    fireEvent.change(ta, { target: { value: 'editado' } });
    expect(screen.getByLabelText('Texto do regulamento').value).toBe('editado');
    fireEvent.click(screen.getByRole('button', { name: 'Mata-mata' }));
    expect(screen.getByRole('status').textContent).toMatch(/Gerar novamente/);
    fireEvent.click(screen.getByRole('button', { name: 'Gerar novamente' }));
    expect(screen.getByLabelText('Texto do regulamento').value).not.toMatch(/PONTUAÇÃO/);
  });
  it('reordena critérios de desempate', () => {
    wrap(<GeradorRegulamento />);
    type('Nome do torneio', 'Copa');
    fireEvent.click(screen.getByRole('button', { name: /Descer Maior número de vitórias/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Gerar regulamento' }));
    const t = screen.getByLabelText('Texto do regulamento').value;
    expect(t.indexOf('saldo de gols')).toBeLessThan(t.indexOf('número de vitórias'));
  });
});

describe('Controle financeiro', () => {
  it('calcula saldo atual e se todos pagarem', () => {
    wrap(<ControleFinanceiro />);
    type('Contribuição por jogador (R$)', '50');
    type('Jogadores (um por linha)', 'Ana\nBia\nCaio\nDavi');
    fireEvent.click(screen.getByLabelText('Ana'));
    fireEvent.click(screen.getByLabelText('Bia'));
    fireEvent.change(screen.getByLabelText('Despesas: descrição 1'), { target: { value: 'Quadra' } });
    fireEvent.change(screen.getByLabelText('Despesas: valor 1 (R$)'), { target: { value: '120' } });
    const r = screen.getByLabelText(/^Resumo/, { selector: 'section' });
    expect(within(r).getByText('Saldo atual').nextSibling.textContent).toBe('-R$ 20,00');
    expect(within(r).getByText('Se todos pagarem').nextSibling.textContent).toBe('R$ 80,00');
    expect(r.textContent).toMatch(/Pagaram 2 de 4/);
    expect(r.textContent).toMatch(/Pendentes: Caio, Davi/);
  });
  it('valor inválido gera alerta', () => {
    wrap(<ControleFinanceiro />);
    type('Contribuição por jogador (R$)', 'abc');
    expect(screen.getByRole('alert').textContent).toMatch(/valor inválido/i);
  });
  it('linhas de despesa podem ser adicionadas e removidas', () => {
    wrap(<ControleFinanceiro />);
    fireEvent.click(screen.getAllByRole('button', { name: /Adicionar linha/i })[1]);
    expect(screen.getByLabelText('Despesas: descrição 2')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Remover linha 2 de Despesas'));
    expect(screen.queryByLabelText('Despesas: descrição 2')).toBeNull();
  });
});

describe('Sorteador — sobra de jogadores e goleiro', () => {
  const lista = (n, gks = 0) => Array.from({ length: n }, (_, i) => (i < gks ? `Goleiro${i + 1} - Goleiro - 2` : `Jogador${i + 1} - Linha - 2`)).join('\n');
  const preparar = (texto, porTime) => {
    localStorage.clear();
    wrap(<SorteadorTimes />);
    type('Jogadores por time', String(porTime));
    type(/Ou cole uma lista/i, texto);
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
  };
  const sortear = () => fireEvent.click(screen.getByRole('button', { name: /Sortear times/i }));

  it('incompleto: 13 jogadores, 4 por time → 4 + 4 + 4 + 1 e avisa quantos suplentes faltam', () => {
    preparar(lista(13), 4);
    fireEvent.click(screen.getByRole('button', { name: 'Incompleto' }));
    expect(screen.getByText(/4 \+ 4 \+ 4 \+ 1/)).toBeInTheDocument();
    sortear();
    const teams = screen.getByLabelText('Times sorteados', { selector: 'section' });
    expect(within(teams).getAllByRole('listitem')).toHaveLength(13);
    expect(within(teams).getByText(/1 jogador ·/)).toBeInTheDocument();
    expect(within(teams).getByText(/Faltam 3: complete com suplentes de outros times/)).toBeInTheDocument();
  });

  it('18 jogadores, 4 por time: Incompleto = 4+4+4+4+2 (um time só) e Dividir a falta = 4+4+4+3+3', () => {
    preparar(lista(18), 4);
    fireEvent.click(screen.getByRole('button', { name: 'Incompleto' }));
    expect(screen.getByText(/4 \+ 4 \+ 4 \+ 4 \+ 2/)).toBeInTheDocument();
    sortear();
    const teams = screen.getByLabelText('Times sorteados', { selector: 'section' });
    expect(within(teams).getAllByText(/4 jogadores ·/)).toHaveLength(4);
    expect(within(teams).getAllByText(/2 jogadores ·/)).toHaveLength(1);
    expect(within(teams).getByText(/Faltam 2: complete com suplentes/)).toBeInTheDocument();
    expect(within(teams).getAllByText(/média 2,0/)).toHaveLength(5); // todos com nível 2: média igual em todos os times
    fireEvent.click(screen.getByRole('button', { name: 'Dividir a falta' }));
    expect(screen.getByText(/4 \+ 4 \+ 4 \+ 3 \+ 3/)).toBeInTheDocument();
  });

  it('o texto copiado leva a marca e o link do Draft Play', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    preparar(lista(8), 4);
    sortear();
    fireEvent.click(screen.getByRole('button', { name: /Copiar times/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    const copiado = writeText.mock.calls[0][0];
    expect(copiado).toMatch(/TIME A/);
    expect(copiado).toMatch(/Sorteio feito no Draft Play: https:\/\/www\.draftplay\.app\.br\/ferramentas\/sorteador$/);
  });

  it('a imagem dos times leva a marca e o link do Draft Play', () => {
    preparar(lista(8), 4);
    sortear();
    // O cartão da imagem fica fora da tela (aria-hidden), mas está no DOM.
    expect(document.body.textContent).toMatch(/DRAFT PLAY/);
    expect(document.body.textContent).toMatch(/Sorteio feito no Draft Play/);
    expect(document.body.textContent).toMatch(/www\.draftplay\.app\.br\/ferramentas\/sorteador/);
  });

  it('as opções mostram só o nome e a explicação abre e fecha em "Como funciona"', () => {
    preparar(lista(10), 5);
    expect(screen.getByRole('button', { name: 'Reserva' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Conta no time' })).toHaveAttribute('aria-pressed', 'true');
    // explicação escondida de início
    expect(screen.queryByText(/a falta fica concentrada em 1 time/i)).toBeNull();
    const [suplentes, goleiro] = screen.getAllByRole('button', { name: 'Como funciona' });
    expect(suplentes).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(suplentes);
    expect(screen.getByText(/a falta fica concentrada em 1 time/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar explicação' })).toHaveAttribute('aria-expanded', 'true');
    // o outro grupo continua fechado até ser aberto
    expect(screen.queryByText(/Goleiro nunca entra na conta de linha/i)).toBeNull();
    fireEvent.click(goleiro);
    expect(screen.getByText(/Goleiro nunca entra na conta de linha/i)).toBeInTheDocument();
    // fecha de novo
    fireEvent.click(screen.getAllByRole('button', { name: 'Fechar explicação' })[0]);
    expect(screen.queryByText(/a falta fica concentrada em 1 time/i)).toBeNull();
  });

  it('dividir a falta mantém o jeito antigo: 13 jogadores → 4 + 3 + 3 + 3', () => {
    preparar(lista(13), 4);
    fireEvent.click(screen.getByRole('button', { name: 'Dividir a falta' }));
    expect(screen.getByText(/4 \+ 3 \+ 3 \+ 3/)).toBeInTheDocument();
  });

  it('vaga à parte: o goleiro não entra na conta (5 de linha + 1 goleiro por time)', () => {
    preparar(lista(12, 2), 5);
    fireEvent.click(screen.getByRole('button', { name: 'Vaga à parte' }));
    sortear();
    const teams = screen.getByLabelText('Times sorteados', { selector: 'section' });
    expect(within(teams).getAllByRole('listitem')).toHaveLength(12);
    expect(within(teams).getAllByText(/6 jogadores ·/)).toHaveLength(2);
  });

  it('fila da quadra: goleiros em número diferente dos times ficam numa fila, fora dos times', () => {
    preparar(lista(13, 3), 5);
    fireEvent.click(screen.getByRole('button', { name: 'Fila da quadra' }));
    sortear();
    // aparece na tela e também no cartão da imagem (fora da tela)
    expect(screen.getAllByText(/Goleiros da quadra \(fila\):/)).toHaveLength(2);
    const teams = screen.getByLabelText('Times sorteados', { selector: 'section' });
    expect(within(teams).getAllByRole('listitem')).toHaveLength(10);
  });

  it('avisa que não há goleiro na lista quando o modo de goleiro é irrelevante', () => {
    preparar(lista(10), 5);
    expect(screen.getByText(/Nenhum goleiro na lista/)).toBeInTheDocument();
  });

  it('mínimo para formar 2 times muda com o modo: Incompleto aceita 5 jogadores com 4 por time', () => {
    preparar(lista(5), 4);
    expect(screen.getByRole('alert').textContent).toMatch(/pelo menos 8 jogadores/i);
    fireEvent.click(screen.getByRole('button', { name: 'Incompleto' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Sorteador — restrições (juntos e separados)', () => {
  const lista = (n) => Array.from({ length: n }, (_, i) => `Jogador${String(i + 1).padStart(2, '0')}`).join('\n');
  const preparar = (n, porTime) => {
    localStorage.clear();
    const view = wrap(<SorteadorTimes />);
    type('Jogadores por time', String(porTime));
    type(/Ou cole uma lista/i, lista(n));
    fireEvent.click(screen.getByRole('button', { name: 'Importar lista' }));
    return view;
  };
  const sortear = () => fireEvent.click(screen.getByRole('button', { name: /Sortear times|Sortear de novo/i }));
  const times = () => {
    const sec = screen.getByLabelText('Times sorteados', { selector: 'section' });
    return within(sec).getAllByRole('heading', { level: 3 }).map((h) => within(h.closest('div')).getAllByRole('listitem').map((li) => li.textContent));
  };
  const timeDe = (nome) => times().findIndex((t) => t.includes(nome));
  const novaRestricao = (tipo, nomes) => {
    fireEvent.click(screen.getByRole('button', { name: /Nova/ }));
    fireEvent.click(screen.getByRole('button', { name: tipo }));
    const grupo = screen.getByRole('list', { name: 'Jogadores da restrição' });
    nomes.forEach((n) => fireEvent.click(within(grupo).getByLabelText(n)));
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar restrição' }));
  };

  it('só deixa adicionar com pelo menos 2 jogadores marcados', () => {
    preparar(8, 4);
    fireEvent.click(screen.getByRole('button', { name: /Nova/ }));
    const adicionar = screen.getByRole('button', { name: 'Adicionar restrição' });
    expect(adicionar).toBeDisabled();
    const grupo = screen.getByRole('list', { name: 'Jogadores da restrição' });
    fireEvent.click(within(grupo).getByLabelText('Jogador01'));
    expect(adicionar).toBeDisabled();
    fireEvent.click(within(grupo).getByLabelText('Jogador02'));
    expect(adicionar).toBeEnabled();
  });

  it('separados: o trio nunca cai no mesmo time em vários sorteios', () => {
    preparar(12, 4);
    novaRestricao('Separados', ['Jogador01', 'Jogador02', 'Jogador03']);
    expect(screen.getByText(/Separados/, { selector: 'span' })).toBeInTheDocument();
    sortear();
    for (let i = 0; i < 25; i++) {
      const idx = ['Jogador01', 'Jogador02', 'Jogador03'].map(timeDe);
      expect(new Set(idx).size).toBe(3);
      sortear();
    }
    expect(screen.getByText('Todas as restrições foram respeitadas.')).toBeInTheDocument();
  });

  it('juntos: a dupla sempre cai no mesmo time', () => {
    preparar(12, 4);
    novaRestricao('Juntos', ['Jogador05', 'Jogador06']);
    sortear();
    for (let i = 0; i < 25; i++) {
      expect(timeDe('Jogador05')).toBe(timeDe('Jogador06'));
      sortear();
    }
  });

  it('as restrições ficam salvas no navegador e voltam ao recarregar', () => {
    const { unmount } = preparar(8, 4);
    novaRestricao('Separados', ['Jogador01', 'Jogador02']);
    expect(JSON.parse(localStorage.getItem('sorteador_restricoes'))).toHaveLength(1);
    unmount();
    wrap(<SorteadorTimes />);
    expect(screen.getByRole('button', { name: /Remover restrição Separados: Jogador01, Jogador02/ })).toBeInTheDocument();
  });

  it('remover um jogador tira ele das restrições e apaga a restrição que ficar com menos de 2', () => {
    preparar(8, 4);
    novaRestricao('Juntos', ['Jogador01', 'Jogador02']);
    fireEvent.click(screen.getByRole('button', { name: 'Remover Jogador02' }));
    expect(screen.queryByRole('button', { name: /Remover restrição/ })).toBeNull();
    expect(screen.getByText(/Nenhuma restrição/)).toBeInTheDocument();
  });

  it('remover a restrição pelo botão e "Limpar tudo" limpam a lista', () => {
    preparar(8, 4);
    novaRestricao('Separados', ['Jogador01', 'Jogador02']);
    fireEvent.click(screen.getByRole('button', { name: /Remover restrição/ }));
    expect(screen.getByText(/Nenhuma restrição/)).toBeInTheDocument();
    novaRestricao('Juntos', ['Jogador03', 'Jogador04']);
    fireEvent.click(screen.getByRole('button', { name: /Limpar tudo/ }));
    expect(JSON.parse(localStorage.getItem('sorteador_restricoes'))).toEqual([]);
  });

  it('avisa quando a restrição é impossível (5 separados com 3 times) e depois do sorteio', () => {
    preparar(12, 4);
    novaRestricao('Separados', ['Jogador01', 'Jogador02', 'Jogador03', 'Jogador04', 'Jogador05']);
    expect(screen.getByText(/Só há 3 times: no máximo 3 jogadores podem ficar separados/)).toBeInTheDocument();
    sortear();
    expect(screen.getByText(/Não foi possível cumprir esta restrição/)).toBeInTheDocument();
    expect(times().flat()).toHaveLength(12); // ninguém some
  });
});
