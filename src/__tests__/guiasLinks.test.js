// Garante que todo link interno escrito nos guias aponta para uma rota que existe.
import { describe, it, expect } from 'vitest';
import { GUIAS } from '../data/guias';
import { MODELOS, modeloPath } from '../content/modelosCatalog';
import { TOOLS } from '../content/toolsCatalog';

const LINK_RE = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

const validPaths = new Set([
  '/guias',
  ...GUIAS.map((g) => `/guias/${g.slug}`),
  ...MODELOS.map((m) => modeloPath(m.slug)),
  ...TOOLS.map((t) => `/ferramentas/${t.slug}`),
]);

describe('links internos dos guias', () => {
  it('todos apontam para guias, ferramentas ou modelos existentes', () => {
    const achados = [];
    GUIAS.forEach((g) => {
      const textos = g.sections.flatMap((s) => [...(s.p || []), ...(s.ul || [])]);
      textos.forEach((t) => {
        for (const m of t.matchAll(LINK_RE)) achados.push({ guia: g.slug, path: m[2] });
      });
    });
    expect(achados.length).toBeGreaterThan(10);
    achados.forEach(({ guia, path }) => {
      expect(validPaths.has(path), `${guia} -> ${path}`).toBe(true);
    });
  });

  it('um guia não linka para si mesmo', () => {
    GUIAS.forEach((g) => {
      const todo = g.sections.flatMap((s) => [...(s.p || []), ...(s.ul || [])]).join(' ');
      expect(todo.includes(`](/guias/${g.slug})`), g.slug).toBe(false);
    });
  });

  it('o texto da introdução não tem sintaxe de link (ela é renderizada como texto puro)', () => {
    GUIAS.forEach((g) => expect(g.intro.includes('](/'), g.slug).toBe(false));
  });
});
