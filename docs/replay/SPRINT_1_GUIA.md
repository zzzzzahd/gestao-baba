# Sprint 1 — Buffer circular de 1 câmera (guia de instalação e teste)

## O que esta sprint entrega
- Plugin Android `native/replay-engine` (Java): câmera (Camera2) → codificador H.264 → segmentos MP4 de 5 s → buffer circular de 60 s em disco → índice SQLite com proteção por `pin_count`.
- Serviço em primeiro plano (tipo câmera) com notificação permanente "GRAVANDO" e botão Parar.
- Ao parar a sessão, **todo o buffer é apagado** (diretriz, seção 4).
- Tela de teste `/replay` (Perfil → **Draft Play Replay (beta)**, só aparece no app Android) com os números ao vivo.
- Registro por minuto em CSV (evidência do teste de 2 h).
- **Ainda não existe:** acionar replay, gerar clipes, galeria, várias câmeras. Isso é a Sprint 2 em diante.

## Padrões adotados (mude se quiser)
Segmentos de 5 s · só vídeo, sem áudio · 720p30 a 4 Mbps (1080p opcional) · câmera traseira.

## Instalação (Windows / PowerShell)
Pré-requisitos já descritos em `SPRINT_0_GUIA_ANDROID.md`: **Node 24**, decisão sobre o Node da Vercel e o `appId`.

```powershell
cd F:\Documentos\Desktop\Zharick\APLICATIVO\draft-play-app

npm install @capacitor/core@9 @capacitor/android@9 ./native/replay-engine
npm install -D @capacitor/cli@9

npm run build:native
npx cap add android          # só na primeira vez
npx cap sync android         # confira se aparece "draftplay-replay-engine" na lista de plugins
npx cap open android         # abre no Android Studio; conecte o celular e clique em Run (build DEBUG)
```
Crie antes o arquivo `.env.native.local` (não versionado) com as mesmas variáveis `VITE_...` do app web.

## Como testar no aparelho
1. Abra o app → **Perfil → Draft Play Replay (beta)** → **Iniciar gravação** (aceite câmera e notificações).
2. Confira: notificação "GRAVANDO"; contadores subindo; depois de ~70 s o **buffer coberto** fica em ~60–65 s e **arquivos no disco** estabiliza (≤ 17).
3. Bloqueie a tela por alguns minutos e volte: a gravação deve continuar.
4. **Teste 1 e 2 (2 h):** deixe gravando na tomada por 2 h. Ao final, pegue o registro:
```powershell
adb exec-out run-as br.app.draftplay cat no_backup/replay/logs/<ID-DA-SESSAO>.csv > log-replay.csv
```
   (o caminho completo aparece na própria tela). Critério: `files_on_disk` e `bytes_on_disk` **não crescem** ao longo das 2 h e `buffered_s` fica ≥ 60.
5. Para ver um segmento (confere se toca sozinho e se a imagem está em pé), **durante a gravação**:
```powershell
adb exec-out run-as br.app.draftplay ls no_backup/replay/buffer
adb exec-out run-as br.app.draftplay cat no_backup/replay/buffer/<sessao>/cam0/seg_000010.mp4 > seg.mp4
```
6. Toque em **Parar**: a pasta `no_backup/replay/buffer` deve ficar vazia.
7. Teste também: matar o app pelo multitarefa durante a gravação e abrir de novo (a limpeza de sobras roda ao iniciar a próxima sessão).

## O que me mandar depois do teste
Modelo e versão do Android do celular, se a imagem saiu na orientação certa, o CSV, e qualquer erro que aparecer (o `logcat` com filtro `Replay` ajuda).

## Verificado e NÃO verificado
- ✔ Núcleo do buffer: `CoreSelfTest` (1.458 verificações: poda por janela, segmento protegido nunca apagado, simulação de 2 h, 12 segmentos protegidos durante 100 podas).
- ✔ Código Android compila contra o `android.jar` (API 34) e a classe do plugin não tem erros contra as fontes do Capacitor 9.
- ✔ Camada web: 1237 testes passando; build web idêntico ao anterior.
- ✘ **Não rodei em aparelho nem no Gradle** (sem Android SDK neste ambiente). Podem surgir ajustes de Gradle/AGP 9 e de comportamento: orientação do vídeo (`setOrientationHint`), encoders que ignoram o intervalo de quadro-chave de 1 s (segmentos mais longos que 5 s), calor e bateria.
