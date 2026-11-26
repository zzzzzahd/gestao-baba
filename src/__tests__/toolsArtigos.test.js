import { describe, it, expect } from 'vitest';
import { TOOLS } from '../content/toolsCatalog';
import { TOOLS_ARTIGOS } from '../content/toolsArtigos';
import { MODELOS } from '../content/modelosCatalog';
import { MODELOS_ARTIGOS } from '../content/modelosArtigos';

const words = (secs) => secs.flatMap((s) => [...(s.p || []), ...(s.ul || [])]).join(' ').split(/\s+/).length;

describe('textos explicativos das ferramentas e modelos', () => {
  it('toda ferramenta pública tem artigo, e não sobra artigo sem ferramenta', () => {
    TOOLS.forEach((t) => expect(TOOLS_ARTIGOS[t.slug], t.slug).toBeTruthy());
    Object.keys(TOOLS_ARTIGOS).forEach((slug) => expect(TOOLS.some((t) => t.slug === slug), slug).toBe(true));
  });

  it('todo modelo de torneio tem artigo, e não sobra artigo sem modelo', () => {
    MODELOS.forEach((m) => expect(MODELOS_ARTIGOS[m.slug], m.slug).toBeTruthy());
    Object.keys(MODELOS_ARTIGOS).forEach((slug) => expect(MODELOS.some((m) => m.slug === slug), slug).toBe(true));
  });

  it('cada artigo tem pelo menos 3 seções com h2 únicos e conteúdo suficiente', () => {
    [...Object.entries(TOOLS_ARTIGOS), ...Object.entries(MODELOS_ARTIGOS)].forEach(([slug, secs]) => {
      expect(secs.length, slug).toBeGreaterThanOrEqual(3);
      expect(new Set(secs.map((s) => s.h2)).size, slug).toBe(secs.length);
      secs.forEach((s) => expect((s.p?.length || 0) + (s.ul?.length || 0), `${slug}: ${s.h2}`).toBeGreaterThan(0));
      expect(words(secs), slug).toBeGreaterThanOrEqual(200);
    });
  });

  it('títulos e descrições de SEO cabem no limite do Google (descrição até 160)', () => {
    [...TOOLS, ...MODELOS].forEach((x) => {
      expect(x.description.length, x.slug).toBeLessThanOrEqual(160);
      expect(x.title.endsWith('| Draft Play'), x.slug).toBe(true);
    });
  });
});
