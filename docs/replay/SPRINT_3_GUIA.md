# Sprint 3 — Ciclo de vida e espaço (guia de teste)

Requer as Sprints 0, 1 e 2 aplicadas. O banco local migra sozinho da versão 2 para a 3 (coluna de estimativa de tamanho).

## O que muda
- Painel **"Espaço dos replays"** em Perfil → Draft Play Replay (beta): uso x limite (2, 5 ou 10 GB), avisos, espaço do aparelho e **contador de arquivos temporários de vídeo**.
- Recusa de novo replay quando o limite ou o aparelho não comportam, com mensagem clara. **Nada salvo é apagado sozinho.**
- "Tentar de novo" para replays que falharam.
- Recuperação automática após encerramento inesperado.

## Instalação
Extraia o zip por cima do projeto, rode `npm run build:native`, `npx cap sync android` e instale pelo Android Studio (build debug).

## Testes no aparelho (itens 7, 8, 9, 11 e 12 da diretriz)
| Teste | Como fazer | Esperado |
|---|---|---|
| 7. Descarte durante a partida | Grave 3 min e olhe "Arquivos no disco" e "Segmentos apagados". | Arquivos estáveis (≤ 17); "apagados" sobe. |
| 8. Limpeza ao encerrar | Toque **Parar** com 1 ou 2 replays prontos. | Painel: "Arquivos temporários: 0 · buffer limpo ✔". Confira: `adb exec-out run-as br.app.draftplay ls -R no_backup/replay/buffer` vazio. |
| 9. Clipes preservados | Depois de parar, feche e abra o app. | Os replays seguem na lista e tocam. |
| 11a. Limite | Troque para 2 GB e gere replays até ~1,8 GB (use 1080p para encher mais rápido). | Faixa amarela "quase cheio" a 90%; a 100% o botão REPLAY recusa com a mensagem do limite; nenhum replay some. |
| 11b. Baixar o limite | Com replays acima do novo limite, mude de 5 GB para 2 GB. | Nada é apagado; novos replays ficam bloqueados até você liberar espaço. |
| 11c. Aparelho sem espaço | Encha o armazenamento: `adb shell "dd if=/dev/zero of=/sdcard/Download/enche.bin bs=1M count=<MB>"` até sobrar < 500 MB. | Alerta "Pouco espaço no aparelho". Com < 100 MB livres durante a gravação: gravação parada com aviso. Depois apague o arquivo (`adb shell rm /sdcard/Download/enche.bin`). |
| 11d. Tentar de novo | Gere uma falha por limite, libere espaço/suba o limite e toque **Tentar de novo**. | O replay vira "Pronto". |
| 12a. Queda durante a gravação | Gravando, `adb shell am force-stop br.app.draftplay`. Abra o app. | Painel mostra a nota de recuperação; buffer vazio; replays prontos intactos. |
| 12b. Queda durante um replay | Toque REPLAY e **em seguida** `force-stop` (faça rápido). Abra o app. | O replay reaparece "Na fila", é retomado e fica "Pronto" (talvez "mais curto"); ou "Falhou" se nada sobrou. |

Logs: `adb logcat -s ReplayEngine`.

## Limitações conhecidas
- O limite conta só os **clipes**; o buffer temporário (~35–90 MB por câmera) é separado.
- Replays que falham mantêm os segmentos protegidos até você usar **Tentar de novo** ou **Excluir** (decisão 14.6 ainda aberta: hoje não há prazo automático).
- Desinstalar o app apaga os clipes.
- Sem controle de horário: a recuperação roda ao abrir o app, não em segundo plano.

## Verificado e NÃO verificado
- ✔ Lógica pura (JVM): 1.577 verificações, incluindo os planos de recuperação (7 cenários) e as regras de espaço.
- ✔ Código Android compila contra o `android.jar` (API 34); plugin sem erros contra o Capacitor 9.
- ✔ Web: 1.265 testes passando; build web idêntico.
- ✘ **Nada rodou em aparelho nem no Gradle.** Pontos de risco: leitura de espaço livre (`getUsableSpace`) em aparelhos com cotas; migração do banco em aparelho que já tinha a Sprint 2; o `force-stop` durante um replay depende de timing.
