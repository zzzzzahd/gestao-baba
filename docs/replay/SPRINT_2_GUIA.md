# Sprint 2 — Replay de 1 câmera (guia de instalação e teste)

Requer as Sprints 0 e 1 já aplicadas. **Recomendo validar a Sprint 1 no aparelho antes** (esta sprint se apoia nela).

## O que muda
- Plugin Android: acionamento do replay, proteção dos segmentos, geração do clipe sem recodificar, banco v2 (a migração do v1 é automática), player, compartilhar e exportar.
- App: botão **REPLAY** na tela da partida (só no app, com a gravação ligada) e galeria em **Perfil → Draft Play Replay (beta)**.

## Instalação
1. Extraia o zip por cima do projeto (mesmas pastas).
2. `npm run build:native` e `npx cap sync android`, depois rode pelo Android Studio (build **debug**).
   O manifesto do plugin agora declara uma Activity (player) e um FileProvider (compartilhar); o `cap sync` já os inclui.

## Testes no aparelho (itens 3, 4, 5 e 6 da diretriz)
Use um **cronômetro na tela de outro celular/computador** apontado para a câmera: assim dá para ver exatamente o que entrou no clipe.

| Teste | Como fazer | Esperado |
|---|---|---|
| 3. Replay com os 60 s anteriores | Grave 80 s e toque em REPLAY. Assista o clipe. | Clipe de ~60–61 s; o cronômetro termina no instante do toque (±1 s) e começa ~60 s antes. |
| 4. Gravação contínua durante a geração | Toque REPLAY e, sem parar, toque de novo 20 s depois. Compare os dois clipes. | Sem buraco: o cronômetro do 2º clipe continua de onde o 1º terminou; "Segmentos gravados" não para de subir. |
| 5. Vários replays seguidos | Toque REPLAY 5 vezes seguidas, e depois a cada 2 s por 20 s. | Todos viram "Pronto"; nenhum toque é recusado. |
| 6. Segmentos preservados durante a geração | Em 1080p, 10 toques rápidos. | Todos os clipes completos e tocando; nenhum "Falhou". |
| Extra: parar com clipe em andamento | Toque REPLAY e logo em seguida **Parar**. | O clipe termina de ser gerado; depois o buffer é apagado (pasta `buffer` vazia). |
| Extra: ações | Assistir / Enviar / Galeria / Excluir. | Player abre; folha de compartilhar abre; arquivo aparece em Galeria → Movies/DraftPlay (Android 10+); excluir pede confirmação. |

Logs úteis: `adb logcat -s ReplayEngine ReplaySegmentWriter ReplayCameraSource`.
Clipes ficam em `no_backup/replay/clips/` (privado do app).

## Limitações conhecidas (propositais, entram na Sprint 3)
- Sem limite de espaço para clipes ainda (2/5/10 GB) e sem aviso de espaço.
- Se o app for fechado à força com clipes em geração, eles ficam parados em "Na fila" e os segmentos continuam protegidos até você excluí-los.
- Clipe que falha 3 vezes mantém seus segmentos protegidos (nada é apagado sozinho); "Excluir" libera.
- **Desinstalar o app apaga os clipes.** Use **Galeria** para guardar os importantes.
- Exportar para a galeria exige Android 10+ (em versões antigas use Enviar).

## Verificado e NÃO verificado
- ✔ Lógica pura (JVM): 1.544 verificações, incluindo escolha dos segmentos do clipe, buffer curto, dois replays compartilhando segmentos e política de nova tentativa.
- ✔ Código Android compila contra o `android.jar` (API 34); a classe do plugin não tem erros contra as fontes do Capacitor 9 (o `FileProvider` do androidx foi checado só por stub).
- ✔ Web: 1252 testes passando; build web idêntico ao anterior.
- ✘ **Nada rodou em aparelho nem no Gradle.** Pontos de maior risco: junção dos segmentos (`ClipMuxer`) em aparelhos que ignoram o quadro-chave de 1 s; imagem fora de orientação; `request-sync-frame` não honrado (o clipe então termina até 1 s depois do toque).
