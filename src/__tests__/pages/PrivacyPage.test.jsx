// src/__tests__/pages/PrivacyPage.test.jsx

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

import PrivacyPage from '../../pages/PrivacyPage';

const renderPage = () =>
  render(<MemoryRouter><PrivacyPage /></MemoryRouter>);

describe('PrivacyPage — estrutura', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('renderiza sem crashar', () => {
    expect(() => renderPage()).not.toThrow();
  });

  it('exibe título "Privacidade"', () => {
    renderPage();
    expect(screen.getByText('Privacidade')).toBeInTheDocument();
  });

  it('exibe versão e data da política', () => {
    renderPage();
    expect(screen.getByText(/Versão 1\.2/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Dez\/2026/i).length).toBeGreaterThan(0);
  });

  it('exibe ícone Shield (intro LGPD)', () => {
    const { container } = renderPage();
    // Lucide renderiza como SVG
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(0);
  });

  it('exibe menção à LGPD na introdução', () => {
    renderPage();
    expect(screen.getAllByText(/LGPD/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Lei 13\.709\/2018/i)).toBeInTheDocument();
  });
});

describe('PrivacyPage — seções de conteúdo', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  const sections = [
    '1. Quais dados coletamos',
    '2. Como usamos seus dados',
    '3. Com quem compartilhamos',
    '4. Publicidade e cookies',
    '5. Por quanto tempo guardamos',
    '6. Seus direitos (LGPD)',
    '7. Segurança',
    '8. Encarregado de Dados (DPO)',
    '9. Exercício de direitos',
    '10. Draft Play Replay (vídeo gravado no aparelho)',
    '11. Contato',
  ];

  sections.forEach((section) => {
    it(`exibe seção "${section}"`, () => {
      renderPage();
      expect(screen.getByText(section)).toBeInTheDocument();
    });
  });
});

describe('PrivacyPage — itens de coleta de dados', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('lista nome e email como dados coletados', () => {
    renderPage();
    expect(screen.getByText('Nome e email (cadastro)')).toBeInTheDocument();
  });

  it('lista foto de perfil como opcional', () => {
    renderPage();
    expect(screen.getByText('Foto de perfil (opcional)')).toBeInTheDocument();
  });

  it('menciona dados de partidas', () => {
    renderPage();
    expect(screen.getByText(/gols, assistências, presenças/i)).toBeInTheDocument();
  });

  it('menciona chave Pix como opcional', () => {
    renderPage();
    expect(screen.getByText(/Chave Pix/i)).toBeInTheDocument();
  });
});

describe('PrivacyPage — direitos LGPD', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('menciona exportar dados em JSON', () => {
    renderPage();
    expect(screen.getByText(/Exportar seus dados/i)).toBeInTheDocument();
  });

  it('menciona exclusão de conta', () => {
    renderPage();
    expect(screen.getByText(/Excluir sua conta/i)).toBeInTheDocument();
  });

  it('menciona revogação de consentimento', () => {
    renderPage();
    expect(screen.getAllByText(/Revogar consentimento/i).length).toBeGreaterThan(0);
  });
});

describe('PrivacyPage — segurança', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('menciona Row Level Security', () => {
    renderPage();
    expect(screen.getByText(/Row Level Security/i)).toBeInTheDocument();
  });

  it('menciona HTTPS', () => {
    renderPage();
    expect(screen.getByText(/HTTPS/i)).toBeInTheDocument();
  });

  it('menciona Supabase Auth', () => {
    renderPage();
    expect(screen.getByText(/Supabase Auth/i)).toBeInTheDocument();
  });

  it('garante que senhas não são em texto simples', () => {
    renderPage();
    expect(screen.getByText(/Senhas nunca são armazenadas em texto/i)).toBeInTheDocument();
  });
});

describe('PrivacyPage — compartilhamento', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('afirma que dados nunca são vendidos', () => {
    renderPage();
    expect(screen.getByText(/nunca são vendidos/i)).toBeInTheDocument();
  });

  it('menciona Supabase como parceiro de dados', () => {
    renderPage();
    expect(screen.getAllByText(/Supabase/i).length).toBeGreaterThan(0);
  });

  it('menciona Sentry como parceiro de monitoramento', () => {
    renderPage();
    expect(screen.getAllByText(/Sentry/i).length).toBeGreaterThan(0);
  });

  it('menciona Vercel como hospedagem', () => {
    renderPage();
    expect(screen.getByText(/Vercel/i)).toBeInTheDocument();
  });
});

describe('PrivacyPage — contato e DPO', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('exibe email de contato de privacidade', () => {
    renderPage();
    const links = screen.getAllByText('draftplayapp@gmail.com');
    expect(links.length).toBeGreaterThan(0);
  });

  it('link de email tem href correto', () => {
    renderPage();
    const link = screen.getAllByText('draftplayapp@gmail.com')[0].closest('a');
    expect(link).toHaveAttribute('href', 'mailto:draftplayapp@gmail.com');
  });

  it('exibe link para ANPD', () => {
    renderPage();
    expect(screen.getByText('www.gov.br/anpd')).toBeInTheDocument();
  });

  it('link da ANPD abre em nova aba', () => {
    renderPage();
    const link = screen.getByText('www.gov.br/anpd').closest('a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('menciona prazo de resposta de 15 dias úteis', () => {
    renderPage();
    expect(screen.getByText(/15 dias úteis/i)).toBeInTheDocument();
  });
});

describe('PrivacyPage — navegação', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('botão voltar chama navigate(-1)', () => {
    renderPage();
    const backBtn = screen.getByRole('button');
    fireEvent.click(backBtn);
    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it('exibe rodapé com versão LGPD', () => {
    renderPage();
    expect(screen.getByText(/Draft Play · LGPD v1\.2/i)).toBeInTheDocument();
  });
});


describe('PrivacyPage — atualização v1.2 (Play Store)', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('cita Plausible, Cloudflare Turnstile e Mercado Pago', () => {
    renderPage();
    expect(screen.getAllByText(/Plausible/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Turnstile/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mercado Pago/i).length).toBeGreaterThan(0);
  });

  it('esclarece que as telas internas não exibem anúncios', () => {
    renderPage();
    expect(screen.getByText(/não exibem anúncios/i)).toBeInTheDocument();
  });

  it('Replay: vídeo fica só no aparelho e não é enviado', () => {
    renderPage();
    expect(screen.getByText(/ficam guardados somente no aparelho/i)).toBeInTheDocument();
    expect(screen.getByText(/Não são enviados aos nossos servidores/i)).toBeInTheDocument();
  });

  it('Replay: só sai do aparelho por escolha do usuário', () => {
    renderPage();
    expect(screen.getByText(/só sai do aparelho se você escolher/i)).toBeInTheDocument();
  });

  it('há caminho de exclusão sem o app (âncora #excluir-conta e e-mail)', () => {
    const { container } = renderPage();
    expect(container.querySelector('#excluir-conta')).not.toBeNull();
    expect(screen.getByText(/Sem acesso ao app\?/i)).toBeInTheDocument();
    const mail = container.querySelector('a[href^="mailto:draftplayapp@gmail.com?subject="]');
    expect(mail).not.toBeNull();
  });
});
