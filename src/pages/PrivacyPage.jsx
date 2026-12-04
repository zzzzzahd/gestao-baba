// src/pages/PrivacyPage.jsx
// ─────────────────────────────────────────────────────────────────────────────
// Política de Privacidade — LGPD (Lei 13.709/2018). Sprint 10.5 Fase C.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import PublicPagesFooter from '../components/PublicPagesFooter';

const Section = ({ title, id, children }) => (
  <div id={id} className="space-y-2 scroll-mt-6">
    <h2 className="text-[11px] font-black text-cyan-electric uppercase tracking-widest">{title}</h2>
    <div className="text-[13px] text-text-low leading-relaxed space-y-2">{children}</div>
  </div>
);

const PrivacyPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black text-white pb-16">
      <main id="main-content" tabIndex={-1} className="max-w-xl mx-auto px-5 pt-6 space-y-8 outline-none">

        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2.5 bg-surface-2 border border-border-subtle rounded-2xl text-text-low hover:text-white transition-all"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-black uppercase italic tracking-tighter">Privacidade</h1>
            <p className="text-[10px] text-text-muted font-bold uppercase">Versão 1.2 — Dez/2026</p>
          </div>
        </div>

        {/* Intro */}
        <div className="p-5 rounded-3xl bg-cyan-electric/5 border border-cyan-electric/20 flex gap-4">
          <Shield size={20} className="text-cyan-electric shrink-0 mt-0.5" />
          <p className="text-[12px] text-text-mid leading-relaxed">
            O Draft Play respeita a sua privacidade e cumpre a Lei Geral de Proteção de Dados
            (LGPD — Lei 13.709/2018). Esta política explica quais dados coletamos, como usamos
            e quais são seus direitos.
          </p>
        </div>

        {/* Seções */}
        <div className="space-y-7">

          <Section title="1. Quais dados coletamos">
            <p>Coletamos apenas o mínimo necessário para o funcionamento do app:</p>
            <ul className="space-y-1 pl-4">
              {[
                'Nome e email (cadastro)',
                'Foto de perfil (opcional)',
                'Fotos de partidas enviadas por você (opcional)',
                'Dados de partidas: gols, assistências, presenças',
                'Avaliações técnicas recebidas de outros membros do grupo',
                'Dados financeiros: cobranças e pagamentos dentro do grupo',
                'Chave Pix (opcional, para receber pagamentos)',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="2. Como usamos seus dados">
            <ul className="space-y-1 pl-4">
              {[
                'Identificação e autenticação no app',
                'Gerenciamento de grupos de futebol (babas)',
                'Sorteio e balanceamento de times',
                'Controle de presença e financeiro do grupo',
                'Ranking e estatísticas dentro do grupo',
                'Monitoramento de erros técnicos (Sentry) — sem dados pessoais',
                'Medição agregada de uso do site (Plausible), sem cookies e sem identificar você',
                'Verificação anti-robôs no cadastro e no login (Cloudflare Turnstile)',
                'Processamento de pagamentos de compras dentro do app (Mercado Pago)',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="3. Com quem compartilhamos">
            <p>Seus dados <strong className="text-white">nunca são vendidos</strong>. São compartilhados apenas com:</p>
            <ul className="space-y-1 pl-4">
              {[
                'Supabase (banco de dados e autenticação — servidores na região sa-east-1, Brasil)',
                'Sentry (monitoramento de erros — sem dados pessoais identificáveis)',
                'Vercel (hospedagem do app)',
                'Plausible (medição de audiência — sem cookies e sem identificar você)',
                'Cloudflare (verificação anti-robôs Turnstile no cadastro e no login)',
                'Mercado Pago (se você comprar Draft Points: o pagamento é feito no ambiente do Mercado Pago e não recebemos nem guardamos os dados do seu cartão)',
                'Outros membros do seu grupo (apenas nome, foto e estatísticas de jogo)',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="4. Publicidade e cookies">
            <p>
              O Draft Play exibe anúncios através do Google AdSense em algumas áreas
              do app. O Google e seus parceiros de publicidade podem usar cookies e
              identificadores semelhantes para veicular anúncios com base em suas
              visitas anteriores a este ou a outros sites.
            </p>
            <ul className="space-y-1 pl-4 mt-2">
              {[
                'Cookies de terceiros (Google AdSense) usados para exibir anúncios relevantes',
                'Esses cookies também ajudam a medir o desempenho dos anúncios e evitar repetição excessiva',
                'Não compartilhamos seus dados pessoais (nome, email, dados financeiros) com anunciantes',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2">
              Os anúncios aparecem apenas em páginas públicas (como a página inicial, "Sobre", guias e perfis
              públicos). As telas internas do app — grupos, partidas e financeiro — não exibem anúncios.
              Medimos o uso do site com o Plausible, que não utiliza cookies.
            </p>
            <p className="mt-2">
              Você pode desativar a personalização de anúncios do Google a qualquer
              momento em{' '}
              <a
                href="https://adssettings.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-electric underline"
              >adssettings.google.com</a>. Saiba mais sobre como o Google usa dados
              de sites parceiros em{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-electric underline"
              >policies.google.com/technologies/partner-sites</a>.
            </p>
          </Section>

          <Section title="5. Por quanto tempo guardamos">
            <p>
              Seus dados ficam armazenados enquanto sua conta estiver ativa.
              Histórico de partidas é mantido mesmo após exclusão da conta
              (anonimizado — sem vínculo ao seu perfil) por obrigação de
              rastreabilidade do grupo.
            </p>
          </Section>

          <Section title="6. Seus direitos (LGPD)">
            <p>Você tem direito a:</p>
            <ul className="space-y-1 pl-4">
              {[
                'Acessar seus dados — disponível no seu perfil',
                'Corrigir dados incorretos — edite no perfil',
                'Exportar seus dados em formato JSON — em Perfil → Exportar dados',
                'Excluir sua conta e dados — em Perfil → Excluir conta',
                'Revogar consentimento — exclua sua conta',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="7. Segurança">
            <p>
              Utilizamos criptografia em trânsito (HTTPS), controle de acesso
              por linha (Row Level Security) no banco de dados, e autenticação
              segura via Supabase Auth. Senhas nunca são armazenadas em texto
              simples.
            </p>
          </Section>

          <Section title="8. Encarregado de Dados (DPO)">
            <p>
              Nos termos do Art. 41 da LGPD, o responsável pelo tratamento de dados pessoais
              no Draft Play é o próprio desenvolvedor da plataforma.
            </p>
            <p className="mt-2">
              <strong>Canal oficial de privacidade / DPO:</strong>{' '}
              <a href="mailto:draftplayapp@gmail.com" className="text-cyan-electric underline">
                draftplayapp@gmail.com
              </a>
            </p>
            <p className="mt-2 text-[11px] text-text-low">
              Você pode exercer seus direitos previstos na LGPD (acesso, correção,
              exclusão, portabilidade, revogação de consentimento) por este canal.
              O prazo de resposta é de até 15 dias úteis.
            </p>
          </Section>

          <Section title="9. Exercício de direitos" id="excluir-conta">
            <p>
              Para exercer seus direitos como titular de dados, você pode:
            </p>
            <ul className="mt-2 space-y-1 text-[12px]">
              <li>• <strong>Acessar seus dados:</strong> Perfil → Exportar dados</li>
              <li>• <strong>Corrigir dados:</strong> Perfil → Editar</li>
              <li>• <strong>Excluir conta:</strong> Perfil → Excluir conta</li>
              <li>• <strong>Revogar consentimento:</strong> Perfil → Privacidade</li>
              <li>• <strong>Portabilidade:</strong> Exportar dados em formato JSON</li>
            </ul>
            <p className="mt-3">
              <strong>Sem acesso ao app?</strong> Peça a exclusão da conta e dos dados associados enviando um
              e-mail para{' '}
              <a href="mailto:draftplayapp@gmail.com?subject=Exclus%C3%A3o%20de%20conta" className="text-cyan-electric underline">
                draftplayapp@gmail.com
              </a>{' '}
              com o assunto "Exclusão de conta", a partir do e-mail cadastrado. Respondemos no prazo informado na seção 8.
            </p>
          </Section>

          <Section title="10. Draft Play Replay (vídeo gravado no aparelho)">
            <p>
              Disponível apenas no aplicativo Android, nas versões que incluem o recurso. Ele usa a câmera do
              aparelho para gravar a partida e permite salvar os últimos lances.
            </p>
            <ul className="space-y-1 pl-4">
              {[
                'Os vídeos ficam guardados somente no aparelho que os gravou. Não são enviados aos nossos servidores nem a terceiros.',
                'A gravação mantém temporariamente apenas os últimos segundos e descarta o resto automaticamente; ficam salvos somente os replays que você acionar.',
                'Um vídeo só sai do aparelho se você escolher compartilhá-lo ou exportá-lo para a galeria.',
                'Você pode excluir qualquer replay a qualquer momento. Desinstalar o app apaga os replays salvos nele.',
                'Enquanto a câmera grava, o app mostra uma notificação permanente indicando que a gravação está ativa.',
              ].map(item => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-cyan-electric mt-1 shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2">
              Quem aciona a gravação é responsável por avisar os participantes de que a partida está sendo filmada
              e por obter a autorização dos responsáveis quando houver menores de idade.
            </p>
          </Section>

          <Section title="11. Contato">
            <p>
              Dúvidas gerais sobre privacidade:{' '}
              <a href="mailto:draftplayapp@gmail.com" className="text-cyan-electric underline">
                draftplayapp@gmail.com
              </a>
            </p>
            <p className="mt-1 text-[11px] text-text-low">
              Para denúncias à autoridade nacional: <a
                href="https://www.gov.br/anpd"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-electric underline"
              >www.gov.br/anpd</a>
            </p>
          </Section>
        </div>

        <PublicPagesFooter current="privacidade" className="pb-2" />

        <p className="text-center text-[10px] text-text-muted font-bold uppercase tracking-widest pb-4">
          Draft Play · LGPD v1.2 · Dez/2026
        </p>
      </main>
    </div>
  );
};

export default PrivacyPage;
