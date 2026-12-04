# Sprint 0 — Guia para rodar o Draft Play como app Android (Windows / PowerShell)

Esta branch (`feat/replay-sprint-0`) só prepara o app para o Capacitor. **Nada de vídeo ainda.**
O site da Vercel não muda (confirmado: o build web continua gerando `sw.js`, manifest e a meta do AdSense).

## O que já está nesta branch
- `src/utils/platform.js` — `isNativePlatform()` / `getPlatform()` (sem depender do pacote do Capacitor).
- `src/main.jsx` — Service Worker do PWA **não** registra dentro do app nativo.
- `src/utils/adEligibility.js` — no app nativo **nenhuma** rota recebe anúncio/script do AdSense (AdSense não é permitido em WebView de app).
- `vite.config.js` — modo `native` (`npm run build:native`): sem PWA e sem meta do AdSense.
- `capacitor.config.json` — JSON de propósito (regra: nada de TypeScript no projeto). `appId` provisório: `br.app.draftplay`.
- Testes: `src/__tests__/utils/platform.test.js`. Suíte completa: 69 arquivos / 1219 testes passando.

## Antes de instalar o Capacitor (decisões)
1. **Node 24.** O `@capacitor/cli` 9.x exige Node >= 24. Confira `node -v` no seu PC.
   Confira também a versão do Node no projeto da Vercel (Settings → Build and Deployment → Node.js Version).
   Se a Vercel estiver em 22, ou suba para 24, ou use o Capacitor 8.x. Não instale antes de decidir, para não arriscar o deploy.
2. **`appId`** (`br.app.draftplay`) não pode mudar depois de publicar na Play Store. Confirme ou troque.

## Passo a passo (depois das decisões)
```powershell
cd F:\Documentos\Desktop\Zharick\APLICATIVO\draft-play-app
git checkout -b feat/replay-sprint-0
git am .\0001-*.patch        # ou aplique os arquivos manualmente

npm install @capacitor/core@9 @capacitor/android@9
npm install -D @capacitor/cli@9

# variáveis do app nativo (arquivo NÃO versionado; já coberto pelo .gitignore *.local)
# crie .env.native.local com:
#   VITE_SUPABASE_URL=...
#   VITE_SUPABASE_PUBLISHABLE_KEY=...
#   VITE_TURNSTILE_SITE_KEY=...

npm run build:native
npx cap add android
npx cap sync android
npx cap open android         # abre no Android Studio
```
No Android Studio: ative a depuração USB no celular, selecione o aparelho e clique em Run.

## Pendências da Sprint 0 que precisam de aparelho (próximas etapas)
- Login no WebView: liberar `localhost` (origem do app) no Turnstile e tratar deep link de magic link / redefinição de senha.
- Spikes descartáveis (go/no-go): segmentação em keyframe, RTSP, USB/UVC e botão Bluetooth em segundo plano.
- Relatório de viabilidade e decisões 14.1–14.9 do plano.
