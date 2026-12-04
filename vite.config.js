import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { sentryVitePlugin } from '@sentry/vite-plugin';

// Fase 5 — Sentry sourcemaps + release tracking + Vitest.

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // AdSense precisa da tag de VERIFICAÇÃO presente no HTML já entregue na
  // primeira resposta — o crawler de verificação de propriedade do site não
  // executa JS de forma confiável. Mas a verificação usa só a meta tag
  // (documentado pelo próprio Google como alternativa ao snippet completo,
  // justamente pra sites que não querem servir anúncio em toda página).
  //
  // O <script> do adsbygoogle.js é outra história: diferente da meta tag,
  // ele ATIVA de fato o carregamento de anúncio (incluindo Auto ads, se
  // habilitado na conta). Numa SPA, se ele for injetado estaticamente aqui
  // (presente em toda página), ele fica carregado e ativo durante TODA a
  // sessão do usuário — inclusive quando ele navega (client-side, sem
  // recarregar a página) pras telas protegidas por login (Dashboard,
  // Financeiro, Ranking etc.), mesmo que nenhum <AdBanner> seja renderizado
  // lá. Foi exatamente isso que causou o Google sinalizar "anúncios em telas
  // sem conteúdo do editor" mesmo depois de tirar o AdBanner dessas telas.
  //
  // Por isso o script NÃO é mais injetado aqui — só a meta tag. O script em
  // si é carregado/removido dinamicamente pelo AdsenseScriptGate
  // (src/components/AdsenseScriptGate.jsx), que só o ativa quando a rota
  // atual é uma das páginas públicas com AdBanner (Landing, Sobre, Perfil
  // Público) e o remove em qualquer outra rota.
  // O ID do AdSense é público (aparece no HTML de qualquer site com anúncio),
  // então tem fallback fixo aqui e é normalizado: se a variável da Vercel vier
  // sem o prefixo "ca-" (ex.: "pub-123..."), ele é adicionado. Só aplicado no
  // build de produção, pra não interferir nos testes (vitest).
  const ADSENSE_FALLBACK_ID = 'ca-pub-4134218291304726';
  const rawAdsenseId = (env.VITE_ADSENSE_CLIENT_ID || ADSENSE_FALLBACK_ID).trim();
  // Build do app Android (Capacitor): `vite build --mode native`. Sem AdSense e sem PWA.
  const isNativeBuild = mode === 'native';
  const adsenseClientId = isNativeBuild
    ? undefined
    : mode === 'production'
    ? (rawAdsenseId.startsWith('ca-') ? rawAdsenseId : `ca-${rawAdsenseId}`)
    : env.VITE_ADSENSE_CLIENT_ID;
  const adsensePlugin = {
    name: 'inject-adsense-verification-meta',
    transformIndexHtml(html) {
      if (!adsenseClientId) return html;
      return html.replace(
        '</head>',
        `    <meta name="google-adsense-account" content="${adsenseClientId}" />\n` +
          `  </head>`
      );
    },
  };

return {
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(
      process.env.npm_package_version ?? '1.3.0'
    ),
    ...(mode === 'production' && adsenseClientId
      ? { 'import.meta.env.VITE_ADSENSE_CLIENT_ID': JSON.stringify(adsenseClientId) }
      : {}),
  },

  plugins: [
    react(),
    adsensePlugin,
    sentryVitePlugin({
  org: 'zdias',
  project: 'javascript-react',
  authToken: process.env.SENTRY_AUTH_TOKEN,
}),
    VitePWA({
      disable: isNativeBuild,
      registerType: 'autoUpdate',
      // src/main.jsx já registra /sw.js manualmente; evita o registerSW.js duplicado.
      injectRegister: false,
      includeAssets: ['icons/*.png', 'logo.png', 'offline.html'],
      manifest: {
        // id estável: preserva a identidade do PWA já instalado (vinha do manifest.json antigo).
        id:               'app.vercel.gestao_baba',
        name:             'Draft Play - Gestão de Baba',
        short_name:       'Draft Play',
        description:      'Sistema profissional de gestão de peladas e babas. Sorteio de times, rankings, presenças e financeiro.',
        start_url:        '/',
        scope:            '/',
        display:          'standalone',
        background_color: '#000000',
        theme_color:      '#00f2ff',
        orientation:      'portrait-primary',
        lang:             'pt-BR',
        dir:              'ltr',
        icons: [
          { src: '/icons/icon-72x72.png',   sizes: '72x72',   type: 'image/png' },
          { src: '/icons/icon-96x96.png',   sizes: '96x96',   type: 'image/png' },
          { src: '/icons/icon-128x128.png', sizes: '128x128', type: 'image/png' },
          { src: '/icons/icon-144x144.png', sizes: '144x144', type: 'image/png' },
          { src: '/icons/icon-152x152.png', sizes: '152x152', type: 'image/png' },
          { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icon-384x384.png', sizes: '384x384', type: 'image/png' },
          { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
        shortcuts: [
          { name: 'Confirmar Presença', short_name: 'Presença', description: 'Confirmar presença no próximo jogo',
            url: '/dashboard?tab=overview', icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
          { name: 'Rankings', short_name: 'Rankings', description: 'Ver artilharia e assistências',
            url: '/rankings', icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
          { name: 'Sorteio de Times', short_name: 'Sorteio', description: 'Sortear times para o baba',
            url: '/draw', icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
          { name: 'Torneio', short_name: 'Torneio', description: 'Modo mata-mata',
            url: '/tournament', icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
        ],
        categories:                  ['sports', 'utilities'],
        prefer_related_applications: false,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webp}'],
        // Imagens de public/marketing (landing) ficam fora do precache: eram ~1 MB baixados no
        // primeiro acesso, competindo com a página. O runtimeCaching 'local-images' (CacheFirst,
        // 30 dias) guarda cada uma na primeira vez que aparece.
        globIgnores: ['marketing/**'],
        navigateFallback: '/index.html',
        // Arquivos estáticos de raiz NÃO podem cair no fallback do SPA: sem isso o
        // service worker serve o index.html pra /ads.txt, /robots.txt etc. (o React
        // renderiza a tela de 404) em qualquer navegador que já visitou o site.
        navigateFallbackDenylist: [
          /^\/api/,
          /supabase\.co/,
          /^\/ads\.txt$/,
          /^\/robots\.txt$/,
          /^\/sitemap\.xml$/,
          /^\/google[a-z0-9]+\.html$/,
          /^\/manifest\.(json|webmanifest)$/,
        ],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdnjs\.cloudflare\.com/,
            handler:    'CacheFirst',
            options: {
              cacheName: 'cdn-assets',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\.supabase\.co\/storage/,
            handler:    'NetworkFirst',
            options: {
              cacheName: 'supabase-images',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 7 },
              networkTimeoutSeconds: 5,
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler:    'CacheFirst',
            options: {
              cacheName: 'local-images',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],

  build: {
    sourcemap: true,
    rollupOptions: isSsrBuild
      ? undefined
      : {
          output: {
            manualChunks: {
              'vendor-react':    ['react', 'react-dom', 'react-router-dom'],
              'vendor-supabase': ['@supabase/supabase-js'],
              'vendor-ui':       ['lucide-react', 'react-hot-toast'],
              'vendor-sentry':   ['@sentry/react'],
            },
          },
        },
  },

  server: {
    port: 3000,
    host: true,
  },

  test: {
    globals:     true,
    environment: 'jsdom',
    setupFiles:  ['./src/__tests__/setup.js'],
    include:     ['src/**/*.{test,spec}.{js,jsx}', 'src/__tests__/**/*.{test,spec}.{js,jsx}'],
    exclude:     ['node_modules', 'dist'],
    testTimeout: 10000,
    reporters:   process.env.CI ? ['verbose', 'junit'] : ['verbose'],
    outputFile:  process.env.CI ? 'test-results/junit.xml' : undefined,
    coverage: {
      provider:  'v8',
      reporter:  ['text', 'lcov', 'html', 'json-summary', 'json'],
      include:   ['src/utils/**', 'src/services/**', 'src/hooks/**', 'src/contexts/**', 'src/components/**'],
      thresholds: { lines: 60, functions: 60, branches: 50, statements: 60 },
    },
  },
}; });