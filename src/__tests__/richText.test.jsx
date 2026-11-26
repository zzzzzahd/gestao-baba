import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { renderRich, stripRich } from '../utils/richText';

const R = ({ t }) => <MemoryRouter><p>{renderRich(t)}</p></MemoryRouter>;

describe('renderRich', () => {
  it('devolve o texto puro quando não há link', () => {
    expect(renderRich('sem link aqui')).toBe('sem link aqui');
  });

  it('transforma [texto](/caminho) em link interno', () => {
    render(<R t="Use o [Sorteador](/ferramentas/sorteador) agora." />);
    expect(screen.getByRole('link', { name: 'Sorteador' })).toHaveAttribute('href', '/ferramentas/sorteador');
    expect(screen.getByText(/Use o/)).toBeInTheDocument();
  });

  it('aceita vários links no mesmo parágrafo', () => {
    render(<R t="[A](/a) e [B](/b)" />);
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('ignora links externos e esquemas perigosos', () => {
    render(<R t="[x](https://exemplo.com) [y](javascript:alert(1))" />);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('stripRich remove a sintaxe e mantém o texto', () => {
    expect(stripRich('veja [o guia](/guias/x) hoje')).toBe('veja o guia hoje');
  });
});
