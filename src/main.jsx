// src/main.jsx
// Fase 5 — Sentry com sourcemaps + release tracking + integração com Vite PWA.

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { isNativePlatform } from './utils/platform';
// Fontes locais (subset latin: cobre ã, ç, é). Sem Google Fonts = sem CSS bloqueante.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-900.css';
import '@fontsource/rajdhani/latin-400.css';
import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import './styles/global.css';

// ─── Sentry: inicialização única, limpa e com release tracking ────────────────
// Carregado depois do evento `load` (import dinâmico) para sair do caminho crítico.
// Limitação: erros ocorridos antes do `load` não são capturados pelo Sentry.
const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? 'dev';

// Session Replay: só 5% das sessões gravam (buffer enviado apenas se der erro). Em vez de
// baixar e executar ~42 KiB do Replay em 100% das sessões para depois descartar 95%, o
// sorteio é feito ANTES: só as sessões sorteadas carregam o Replay (chunk separado), já com
// taxa de 100% de envio em caso de erro. Estatisticamente é o mesmo 5% de antes.
const REPLAY_ON_ERROR_RATE = import.meta.env.PROD ? 0.05 : 0;

function initSentry() {
  if (!SENTRY_DSN) return;
  const sampledForReplay = REPLAY_ON_ERROR_RATE > 0 && Math.random() < REPLAY_ON_ERROR_RATE;
  // Desestruturar só o que é usado preserva o tree-shaking do chunk (o namespace inteiro não).
  import('@sentry/react').then(({ init, browserTracingIntegration, addIntegration }) => {
    init({
      dsn:         SENTRY_DSN,
      environment: import.meta.env.MODE,
      release:     `gestao-baba@${APP_VERSION}`,   // rastreamento de releases

      integrations: [browserTracingIntegration()],

      tracesSampleRate:     import.meta.env.PROD ? 0.1  : 0,
      replaysSessionSampleRate:  0,
      replaysOnErrorSampleRate:  sampledForReplay ? 1 : 0, // o sorteio de 5% já foi feito acima

      ignoreErrors: [
        'ResizeObserver loop limit exceeded',
        'ResizeObserver loop completed with undelivered notifications',
        'Non-Error promise rejection captured',
        /^chrome-extension/,
        /^moz-extension/,
        /safari-extension/,
        'NetworkError',
        'AbortError',
      ],

      beforeSend(event) {
        if (event.user) {
          delete event.user.email;
          delete event.user.ip_address;
          delete event.user.username;
        }
        return event;
      },

      tracePropagationTargets: [
        /^https:\/\/www\.draftplay\.app\.br/,
        /^https:\/\/itvfnargszozygcdhlrq\.supabase\.co/,
      ],
    });

    if (sampledForReplay) {
      import('@sentry/replay').then(({ replayIntegration }) => {
        addIntegration(
          replayIntegration({
            maskAllText:   true,     // LGPD: mascarar textos
            blockAllMedia: true,
          })
        );
      });
    }
  });
}

if (document.readyState === 'complete') {
  initSentry();
} else {
  window.addEventListener('load', () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(initSentry, { timeout: 4000 });
    } else {
      setTimeout(initSentry, 1);
    }
  });
}

// ─── Google AdSense ───────────────────────────────────────────────────────
// O script/meta tag do AdSense agora é injetado direto no HTML no build
// (ver adsensePlugin em vite.config.js), não mais aqui via JS em runtime.

// ─── PWA: Service Worker via Vite PWA plugin ─────────────────────────────────
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000; // 1h — checagem periódica em segundo plano

// No app nativo (Capacitor) os arquivos já vêm empacotados no aparelho: o Service
// Worker do PWA é desnecessário e só arriscaria servir cache desatualizado.
if ('serviceWorker' in navigator && !import.meta.env.DEV && !isNativePlatform()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(reg => {
        // ── Caso 1: já existe uma atualização esperando quando o app abre ──
        // Cobre o cenário em que o SW atualizou com o app fechado/em segundo
        // plano e o usuário só reabriu depois — sem isso, o banner nunca
        // aparecia nesse caso.
        if (reg.waiting) {
          window.dispatchEvent(new CustomEvent('pwa-update-available'));
        }

        // ── Caso 2: atualização é encontrada com o app já aberto ──
        reg.onupdatefound = () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.onstatechange = () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent('pwa-update-available'));
            }
          };
        };

        // ── Caso 3: forçar checagem quando o app volta do segundo plano ──
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update();
        });

        // ── Caso 4: checagem periódica de segurança ──
        setInterval(() => reg.update(), UPDATE_CHECK_INTERVAL);
      })
      .catch(err => console.warn('[PWA] Service Worker falhou:', err));

    // Sem isso, o SW novo fica "esperando" pra sempre num PWA instalado —
    // quando o usuário confirma no UpdatePrompt (SKIP_WAITING), esse
    // listener recarrega a página já com o código novo.
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  });
}

const rootEl = document.getElementById('root');

const mountApp = () =>
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

// Página pré-renderizada: o React monta com createRoot (troca o DOM), e renderizar a landing
// inteira é trabalho pesado. Se isso rodar antes do primeiro frame, o FCP/LCP só acontecem
// depois dele. rAF + setTimeout(0) garante que o navegador pinta o HTML estático primeiro.
// O timer de 500 ms cobre abas em segundo plano, onde o rAF fica pausado.
if (rootEl.hasChildNodes() && typeof window.requestAnimationFrame === 'function') {
  let mounted = false;
  const mountOnce = () => {
    if (mounted) return;
    mounted = true;
    mountApp();
  };
  window.requestAnimationFrame(() => setTimeout(mountOnce, 0));
  setTimeout(mountOnce, 500);
} else {
  mountApp();
}