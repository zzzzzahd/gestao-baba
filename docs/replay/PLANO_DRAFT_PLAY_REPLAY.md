# PLANO DE IMPLEMENTAÇÃO — DRAFT PLAY REPLAY

Status: **planejamento (nenhum código de produção escrito)**. Aguardando sua aprovação e as decisões da seção 14.
Base: diretriz "Armazenamento Local e Descarte Automático de Vídeos" + auditoria do repositório `zzzzzahd/gestao-baba` (branch `main`).

## Índice
1. Resumo executivo
2. Auditoria do repositório
3. Decisão de arquitetura
4. Pipeline de vídeo (buffer, replay, clipe)
5. Máquina de estados
6. Protocolo entre dispositivos
7. Fontes de vídeo
8. Armazenamento e limites
9. Concorrência e falhas
10. Privacidade e segurança
11. Modelo de dados (Supabase) e integração com o app
12. Build e distribuição Android
13. Sprints e rastreabilidade dos 13 testes
14. Riscos, perguntas pendentes e decisões suas

---

## 1. Resumo executivo

- O Replay **não cabe em PWA puro**. Gravação contínua com a tela apagada, segmentos MP4 independentes, RTSP, USB/UVC e rede local sem internet exigem código nativo.
- Arquitetura recomendada: **Capacitor (Android) + plugin nativo em Kotlin** (`ReplayEngine`). O React atual vira a interface; **o app web na Vercel continua igual** e não mostra o módulo.
- O vídeo nunca passa pelo JavaScript. Captura, buffer, clipes, rede local e índice (SQLite) ficam 100% no plugin. O Supabase recebe **só metadados**.
- Cada câmera tem seu buffer circular de 60 s (segmentos de ~5 s, configurável), com contagem de proteção por segmento para que o descarte jamais apague o que um clipe está usando.
- Três pontos exigem **spike em aparelho real** antes de prometer: RTSP, USB/UVC e botão Bluetooth em segundo plano. Por isso proponho uma **Sprint 0** curta de validação.
- Estimativa de espaço (aproximada, depende do aparelho): 1080p ≈ 60–70 MB por clipe de 60 s; 720p ≈ 30–35 MB. Os limites de 2/5/10 GB equivalem a cerca de 30/75/150 clipes em 1080p, ou o dobro em 720p.

## 2. Auditoria do repositório

**O que existe**
- React 18 + Vite + Tailwind + Supabase; PWA com `vite-plugin-pwa` (SW registrado em `src/main.jsx`, linha ~105).
- Rotas lazy em `src/App.jsx`; fluxo de partida em `src/pages/draw/StepMatch.jsx` (**2.431 linhas**), `StepConfig.jsx`, `StepTeams.jsx`; `WatchPage.jsx` para acompanhar ao vivo.
- Estado da partida já persistido no banco (cronômetro, banco, goleiro, empréstimo) e `draw_results` como sessão do dia.
- `useOfflineQueue.js` (fila em `localStorage` + RPC `process_offline_queue`), `OfflineBanner.jsx`, `useRealtimeMatch.js`.
- `MatchGallery.jsx` usa **Supabase Storage** (bucket `match-photos`) para fotos. É um módulo **separado e permitido**; o Replay não pode reaproveitá-lo.
- Migrations em `supabase/migrations`; testes Vitest (1096 casos) e e2e Playwright.

**O que não existe**
- Nenhum Capacitor, pasta `android/`, `capacitor.config`, código de câmera, `MediaRecorder`, RTSP ou rede local. O "replay" que aparece no código é o Session Replay do Sentry.
- Nenhum helper `isNative`/detecção de plataforma.

**Conflitos e pontos de atenção**
| Item | Situação | Ação |
|---|---|---|
| `Permissions-Policy: camera=()` no `vercel.json` | Só afeta o navegador. Com câmera nativa, **não precisa mudar**. (Corrijo minha mensagem anterior: só seria necessário num protótipo web.) | Manter como está |
| SW (`/sw.js`) em `main.jsx` | Dentro do Capacitor o app roda local; SW é desnecessário e pode causar cache obsoleto | Não registrar quando `Capacitor.isNativePlatform()` |
| Anúncios (AdSense: `AdBanner`, `adsensePlugin`) | **AdSense não é permitido em WebView de app.** | Desativar no nativo; AdMob já estava nos seus planos (decisão 14.7) |
| Login com Turnstile/captcha | Origem do WebView (`https://localhost`) precisa estar liberada no Turnstile; senhas/magic link exigem deep link | Item de Sprint 0; ver 12 |
| `StepMatch.jsx` gigante | Risco de regressão ao editar | Integrar por **um botão e um hook** (`useReplaySession`), sem refatorar |
| `capacitor.config.ts` | Regra "nada de TypeScript em .js/.jsx" | Usar `capacitor.config.json` |
| Vercel build / prerender | Não deve ser afetado | `android/` e `native/` ficam fora do build web; build nativo usa `vite build` próprio (sem prerender) |
| Modo Visitante | Intocado | Módulo só aparece em partidas de baba logado e no nativo |
| Papéis | Schema base não mostra helpers de membership (os papéis `owner`, coordenador etc. aparecem no código/banco) | Confirmar o padrão de RLS nas migrations antes da Sprint 6 |

## 3. Decisão de arquitetura

**Hipótese confirmada, com ajustes.** Comparação:

| | A. Capacitor + plugin Kotlin (recomendada) | B. PWA (WebCodecs + OPFS) | C. App nativo separado |
|---|---|---|---|
| Gravação em segundo plano / tela apagada | Sim (foreground service) | Não | Sim |
| RTSP / USB UVC | Viável (a validar) | Não | Viável |
| Rede local sem internet | Sim (servidor nativo) | Não (sem descoberta, mixed content) | Sim |
| Reuso do React e do backend | Total | Total | Nenhum |
| Esforço | Alto | Médio | Muito alto |
| Atende a diretriz | **Sim** | Não (só protótipo) | Sim |

Decisão: **A**. B serve no máximo como protótipo descartável e não deve virar produto (diretriz, seção 11).

Estrutura proposta no repositório:
```
android/                      projeto Android gerado pelo Capacitor
native/replay-engine/         plugin Capacitor (Kotlin) — lógica de vídeo, rede e índice
  core/   (Kotlin puro, testável sem Android: SegmentRing, SegmentIndex, ClipPlanner)
  android/ (CameraX, MediaCodec, Service, NSD, WebSocket)
src/replay/                   UI e hooks (React), importado só no nativo
  useReplaySession.js, ReplayControlPage.jsx, ReplayCameraPage.jsx, ReplayGallery.jsx
capacitor.config.json
.github/workflows/android.yml (Sprint 1+, opcional)
```

Regra de ouro técnica: **todo WebSocket/HTTP de rede local roda dentro do plugin**, não no JavaScript. O WebView carrega o app em `https://localhost`, e `ws://` para IP da rede seria bloqueado como conteúdo misto.

## 4. Pipeline de vídeo

**Captura (câmera do celular)**: Camera2 (surface do encoder; a pré-visualização entra como segunda surface na Sprint 2/4) → **MediaCodec** (H.264, bitrate/resolução configuráveis; padrão sugerido 720p30) → **MediaMuxer**, trocando de arquivo **em quadros-chave**. Cada segmento começa num keyframe, logo é um MP4 tocável sozinho e **sem falhas entre segmentos** (o `Recorder` do CameraX reiniciaria a gravação e deixaria lacunas).
- Segmentos em `noBackupFilesDir/replay/<sessao>/<camera>/seg_<n>.mp4`, nunca em RAM nem em pasta pública.
- Anel: mantém os segmentos que cobrem os últimos 60 s **mais uma margem** (≈ 14–15 de 5 s). O que sai da janela e tem `pin_count = 0` é apagado.

**Acionamento do replay (fluxo)**
1. O controle envia `TRIGGER{id, t_controle}`; cada câmera converte para seu relógio (seção 6).
2. A câmera **fecha o segmento em andamento** forçando um keyframe, para que o clipe termine no instante do acionamento.
3. Numa transação SQLite: seleciona os segmentos que cobrem `[t−60 s, t]`, incrementa `pin_count`, cria o job `queued`.
4. A gravação continua; o job roda numa fila separada.
5. **Geração do clipe sem recodificar**: `MediaExtractor` + `MediaMuxer` concatenam os segmentos (mesmos parâmetros de codec) num novo arquivo `clip_<id>.mp4` em `files/replay/clips/`. Arquivo independente do buffer.
6. Ao concluir com sucesso: `pin_count--` e o job vira `done`. Em falha: política de retry (seção 9).

**Ponto de atenção honesto:** como cada segmento começa em keyframe, o clipe dura **60 a 65 s** (cortar no meio de um GOP exigiria recodificar). Alternativas: segmentos de 2 s (clipe 60–62 s, mais arquivos) ou aceitar 60–65 s. Decisão 14.3.

**Áudio:** a diretriz não menciona. Gravar áudio tem implicações de privacidade. Decisão 14.4.

## 5. Máquina de estados

Segmento: `WRITING → TEMP → (PINNED ⇄ TEMP) → DELETED`
- `TEMP`: pode ser apagado quando sair da janela e `pin_count = 0`.
- `PINNED`: `pin_count > 0`. **Única** barreira ao descarte; qualquer limpeza consulta a mesma tabela em transação.

Clipe/job: `QUEUED → RUNNING → DONE | RETRY(n) → FAILED_RETAINED`
- `FAILED_RETAINED`: falha definitiva registrada. Os segmentos continuam protegidos por um prazo/limite definido (decisão 14.6) e o usuário vê o aviso.
- Jobs são persistidos: após crash, os `RUNNING` voltam a `QUEUED` na inicialização.

Sessão: `ACTIVE → ENDING → CLEANED`
- `ENDING`: para a captura, espera jobs em andamento, depois apaga o que não está protegido por job nem é clipe. Se o app encerrar durante `ENDING`, o `RecoveryJob` conclui na próxima abertura.

## 6. Protocolo entre dispositivos

- **Topologia:** um aparelho é o **Controle** (hub, roda o servidor WebSocket nativo); as **Câmeras** conectam a ele. Um mesmo aparelho pode ser controle e câmera.
- **Descoberta:** NSD/mDNS; fallback manual por IP:porta presente no QR (alguns roteadores têm isolamento de clientes, o que bloqueia a descoberta e precisa ser avisado na tela).
- **Pareamento:** o controle exibe um QR com endereço, porta, segredo de uso único e a **impressão digital do certificado TLS**. A câmera confirma o segredo por desafio-resposta (HMAC) e recebe um token de sessão de curta duração (renovável). Conexão **TLS com certificado autoassinado fixado pelo QR** (o Android bloqueia tráfego não criptografado por padrão em apps modernos).
- **Mensagens:** `HELLO`, `CLOCK_PING/PONG`, `TRIGGER`, `CLIP_STATUS`, `CAMERA_STATUS` (espaço, temperatura, gravando), `SESSION_END`.
- **Relógio:** estimativa de offset estilo NTP (várias trocas, usa a de menor RTT) usando relógio monotônico; o `TRIGGER` leva o instante do controle. Precisão esperada de dezenas de milissegundos, **a medir em aparelho**.
- **Perda de conexão:** câmeras seguem gravando; acionamentos feitos sem conexão ficam na fila do controle e são reenviados com o timestamp original, **desde que a janela de 60 s ainda esteja no buffer**. Se já saiu, o aviso é explícito.
- **Sem internet:** nada na rede local depende do Supabase.
- **Acionamento por botão:** (a) botão grande na tela do controle; (b) **botão Bluetooth**: a maioria dos "controles de selfie" age como teclado/volume e só entrega a tecla ao app em primeiro plano; em segundo plano é preciso `MediaSession`. **Requer validação em aparelho** (Sprint 0/4) e lista de modelos homologados.

## 7. Fontes de vídeo

| Fonte | Viabilidade | Observações |
|---|---|---|
| Câmera do Android | Alta | Camera2 + MediaCodec. Só **uma** câmera por aparelho na prática (câmeras simultâneas são raras; o encoder de hardware também limita sessões). |
| RTSP | Média, **requer spike** | A fonte envia H.264/H.265 já codificado; o ideal é **copiar os quadros** para MP4 sem recodificar. Candidatos: Media3 RTSP com acesso às amostras, libVLC, cliente RTSP próprio. A biblioteca ffmpeg-kit foi descontinuada, então não conto com ela (verificar status). |
| USB UVC (OTG) | Média, **requer spike** | Muitas webcams entregam MJPEG/YUV, então o aparelho precisa **codificar** (carga e calor maiores). Depende de OTG, energia e do modelo do celular. |

Todas implementam a mesma interface `CameraSource` → `SegmentWriter`, para que anel, índice e clipes sejam idênticos independentemente da origem. O aparelho conectado a RTSP/USB faz buffer e clipes (diretriz, seção 6).

## 8. Armazenamento e limites

- Buffer e clipes em diretórios **privados do app**; exportar para a galeria usa MediaStore **só por ação do usuário**. Aviso obrigatório: **desinstalar o app apaga os clipes** (decisão 14.5).
- Limite de clipes configurável (2/5/10 GB), medido por soma real dos arquivos. Estados da UI: usado/disponível, aviso a ~85–90%, e **bloqueio de novo clipe** quando não couber, com mensagem clara. **Jamais** exclusão automática de clipe salvo.
- Antes de iniciar a sessão: checagem de espaço livre do aparelho (buffer + folga) e do limite de clipes.
- Buffer: com 720p ≈ 30–40 MB por câmera; 1080p ≈ 70–90 MB. O teste de 2 h confirma que o uso fica estável.

## 9. Concorrência e falhas (diretriz, seção 8)

| Situação | Estratégia |
|---|---|
| Replays em sequência | Cada acionamento é um job independente; `pin_count` permite sobreposição de segmentos |
| Vários clipes simultâneos | Fila com N workers (padrão 2) para não competir com a gravação; prioridade à captura |
| Fim da partida durante geração | Sessão em `ENDING` aguarda os jobs; limpeza só do que não está protegido |
| Pouco espaço | Pré-checagem; se falhar no meio, o arquivo parcial é removido e o job vai a retry/`FAILED_RETAINED` |
| Desligamento inesperado | Índice SQLite (WAL) + `RecoveryJob` na abertura: reenfileira jobs, apaga segmentos órfãos (`pin_count=0` e fora da janela), nunca toca clipe `DONE` |
| Perda de conexão | Seção 6 |
| Falha ao gerar clipe | Até 3 tentativas; depois `FAILED_RETAINED` com segmentos protegidos por prazo definido |
| Temp. não excluídos | Varredura por inconsistência arquivo × índice na inicialização e a cada N minutos |
| Superaquecimento / bateria | Monitorar temperatura e carga; avisar no controle; wake lock parcial e foreground service tipo câmera |

## 10. Privacidade e segurança

- Clipes só em armazenamento privado; acesso via UI do app; sem URLs públicas.
- **Indicador visual de gravação**: faixa/ícone fixo na UI da câmera e notificação persistente do serviço.
- Compartilhamento e exportação **só por ação explícita**.
- Permissão de acionar/ver/excluir por papel (decisão 14.8); toda ação relevante gera linha de metadados (quem acionou).
- LGPD: gravam-se pessoas (inclusive menores) em área privada. Atualizar **Política de Privacidade e Termos** (`PrivacyPage`, `TermsPage`) e o formulário de segurança de dados da Play Store ("vídeo coletado, processado no aparelho, não enviado").
- Segurança da rede local: seção 6 (TLS fixado, tokens curtos, segredo de pareamento de uso único).
- **Regra de código:** nenhum módulo do Replay pode importar `supabase.storage` nem endpoints de upload; regra de lint/CI e verificação no teste 13.

## 11. Modelo de dados e integração com o app

**Supabase (apenas metadados)** — migrations novas, com RLS por baba:
- `replay_sessions` (id, baba_id, draw_result_id, started_at, ended_at, status)
- `replay_devices` (id, session_id, device_name, role `control|camera`, last_seen_at)
- `replay_cameras` (id, session_id, device_id, label, source `phone|rtsp|usb`)
- `replay_triggers` (id, session_id, match_id, triggered_at, triggered_by)
- `replay_clips` (id, trigger_id, camera_id, duration_ms, size_bytes, status `queued|running|done|failed`, created_at)

Sem colunas com caminho público, URL ou conteúdo de vídeo. Os nomes de arquivo ficam só no SQLite do aparelho.

**Sincronização:** o plugin grava os eventos numa **caixa de saída local (SQLite)**; o JS sincroniza com o Supabase quando o app está aberto e há internet, via RPC nova (ou estendendo o padrão do `process_offline_queue`). O app funciona integralmente sem essa sincronização.

**Integração na UI**
- Nova rota protegida `/replay` (controle, câmeras, galeria, configurações). No navegador mostra apenas "disponível no app Android".
- `StepMatch.jsx` ganha **somente** um botão "Replay" e um `useReplaySession` (informa `matchId` ao plugin). Nenhuma refatoração.
- `src/replay/**` é carregado por import dinâmico só quando `isNative`. Plugin mockado em `src/__tests__/setup.js` para manter a suíte atual (1096 testes) passando.

## 12. Build e distribuição Android

| | Android Studio no PC (Windows) | GitHub Actions |
|---|---|---|
| Papel | Desenvolvimento e depuração do Kotlin (logcat, profiler, emulador/USB) | Geração de APK/AAB em CI |
| Esforço inicial | Instalação de SDK/JDK (vários GB); caminho do projeto em `F:\...` funciona | Workflow YAML + segredos do keystore |
| Risco | Configuração local | Ciclo mais lento para depurar; não substitui teste em aparelho |

**Recomendação:** Android Studio para a Sprint 0–2 (depurar plugin de câmera sem ele é muito penoso); Actions entra depois para APK de teste e release. **A escolha é sua (14.1).**

Outros pontos de build: assinatura (keystore fora do repositório), `minSdk` ≈ 26, `targetSdk` conforme exigência atual do Play (verificar), permissões `CAMERA`, `FOREGROUND_SERVICE_CAMERA`, `POST_NOTIFICATIONS`, rede local. Testes em **aparelhos reais** (pelo menos 2 modelos Android). Deep links para magic link/reset de senha e origem do WebView no Turnstile são trabalho da Sprint 0. O deploy atual da Vercel não muda.

## 13. Sprints e rastreabilidade

**Sprint 0 — Pré-requisitos e spikes de risco** (curta)
Ambiente Android, Capacitor mínimo abrindo o app atual, login funcionando no WebView, spikes descartáveis de: segmentação em keyframe, RTSP, UVC, botão BT em segundo plano. *Saída: relatório de viabilidade com go/no-go por item.*

**Sprint 1 — Buffer circular de 1 câmera**
Camera2 → MediaCodec → segmentos, anel de 60 s, índice SQLite, serviço em primeiro plano, indicador de gravação. *Testes: 1, 2, 7 (parcial).*

**Sprint 2 — Replay de 1 câmera**
`TRIGGER`, `pin_count`, fila de clipes, concatenação sem recodificar, galeria (assistir, identificar partida/câmera, compartilhar, exportar, excluir). *Testes: 3, 4, 5, 6.*

**Sprint 3 — Ciclo de vida e espaço**
Encerrar sessão com limpeza, `RecoveryJob`, limites 2/5/10 GB, avisos e bloqueio. *Testes: 7, 8, 9, 11, 12.*

**Sprint 4 — Multi-dispositivo**
Servidor TLS nativo, QR, NSD, sincronização de relógio, controle remoto, botão Bluetooth, operação com roteador sem internet. *Teste: 10; repetir 3–5 em rede.*

**Sprint 5 — RTSP e USB** (conforme go/no-go da Sprint 0)
*Repetir 1, 2, 3 para cada fonte.*

**Sprint 6 — Metadados no Supabase**
Migrations, RLS, RPC, caixa de saída local, atualização de Privacidade/Termos. *Teste: 13 (parte código).*

**Sprint 7 — Testes finais e liberação**
Bateria dos 13 testes em aparelho, protocolo documentado, ajuste de calor/bateria, preparação Play Store.

**Matriz dos 13 testes**
| # | Teste | Sprint | Método |
|---|---|---|---|
| 1 | 2 h contínuas sem acúmulo | 1 (e 5) | Aparelho real; log de nº de arquivos e bytes a cada minuto |
| 2 | Buffer de 60 s | 1 | Inspeção do índice e dos arquivos |
| 3 | Replay com 60 s anteriores | 2 | Acionar com cronômetro à vista na câmera; conferir o clipe |
| 4 | Gravação contínua durante geração | 2 | Verificar ausência de lacuna na sequência de segmentos |
| 5 | Replays consecutivos | 2 | Teste automatizado + manual |
| 6 | Segmentos preservados durante geração | 2 | Teste unitário do `SegmentIndex` + forçar limpeza durante job |
| 7 | Descarte dos não selecionados | 1/3 | Contagem de arquivos após ciclos |
| 8 | Limpeza ao encerrar | 3 | Diretório vazio exceto clipes |
| 9 | Clipes preservados após encerrar | 3 | Reabrir app e reproduzir |
| 10 | Sem internet (só roteador) | 4 | WAN desconectada; fluxo completo |
| 11 | Pouco espaço | 3 | Encher o armazenamento de teste |
| 12 | Recuperação após encerramento brusco | 3 | `kill` do processo / bateria removida; reabrir |
| 13 | Nada vai ao Supabase/externo | 6–7 | Lint proibindo `storage`/upload no módulo + medição de bytes de rede do app por UID durante a sessão |

## 14. Riscos, perguntas pendentes e decisões suas

**Riscos principais**
1. RTSP/UVC podem não ser viáveis em todos os aparelhos (mitigado pela Sprint 0).
2. Calor, bateria e limites de segundo plano do Android (mitigado por foreground service, avisos e recomendação de aparelho na tomada).
3. Precisão do relógio entre aparelhos e isolamento de clientes em roteadores.
4. Botão Bluetooth em segundo plano depende do modelo.
5. Primeira vez do projeto com Kotlin/Android: curva de configuração e ciclo de teste mais lento que o web.
6. Regras da Play Store (serviço em primeiro plano, câmera, dados de segurança) e conflito do AdSense no WebView.

**Decisões que dependem de você**
1. **Build:** Android Studio no PC, GitHub Actions, ou os dois (recomendo começar com Android Studio)?
2. **Aparelhos de teste:** quais celulares Android você tem (modelo e versão do Android) e possui alguma câmera IP/USB para os spikes?
3. **Duração do clipe:** aceita 60–65 s (segmentos de 5 s) ou prefere segmentos de 2 s (clipe ≈ 60–62 s)?
4. **Áudio:** gravar áudio ou só vídeo?
5. **Clipes e desinstalação:** aceita que desinstalar o app apague os clipes (com aviso), ou quer exigir exportar para a galeria?
6. **Falha de geração:** por quanto tempo reter os segmentos de um clipe que falhou (sugestão: até o usuário decidir ou 24 h, o que vier primeiro)?
7. **Anúncios no app nativo:** desativar AdSense no WebView e planejar AdMob depois?
8. **Permissões:** quem pode acionar, ver e excluir replays (presidente, coordenadores, jogadores)? Será recurso **premium** ou livre?
9. **Qualidade padrão:** 720p30 (menor espaço e calor) ou 1080p30?

**Próximo passo recomendado:** aprovar este plano e responder 14.1 a 14.9 (as mais urgentes: 1, 2 e 3). Em seguida inicio a **Sprint 0**. Não começo nenhuma implementação sem sua aprovação.


---

## Atualização — Sprint 1 (implementação)

- **CameraX trocado por Camera2.** O CameraX não permite alimentar o codificador e uma pré-visualização ao mesmo tempo sem APIs internas; o Camera2 aceita várias surfaces na mesma sessão (necessário para enquadrar a câmera nas próximas sprints).
- **Plugin escrito em Java (não Kotlin).** O template oficial do Capacitor 9 usa AGP 9.4.1 com Kotlin embutido; o Java evita qualquer configuração extra de Gradle. O núcleo (`core/`) não depende do Android e tem testes na JVM (`CoreSelfTest`).
- **Plugin local npm** em `native/replay-engine` (`package.json` com chave `capacitor.android`): o `cap sync` o registra sozinho, sem editar `MainActivity` nem arquivos gerados em `android/`.
- **Padrões adotados enquanto você não decidia (14.3, 14.4, 14.9):** segmentos de 5 s, **somente vídeo (sem áudio)**, 720p30 a 4 Mbps como padrão (1080p opcional).
- Armazenamento: `noBackupFilesDir/replay/` (privado, fora do backup do Android). Índice SQLite em modo WAL com `pin_count` por segmento e remoção atômica (`DELETE ... WHERE pin_count = 0`).

## Atualização — Sprint 2 (replay de 1 câmera)

- **Acionamento:** `trigger()` registra o instante, pede ao codificador um quadro-chave imediato e fecha o segmento em andamento; o clipe termina no acionamento (pode faltar até ~0,2 s antes do toque, pela latência do codificador).
- **Duração do clipe (decisão 14.3 resolvida na prática):** o 1º segmento é cortado no quadro-chave **anterior** ao início da janela (`SEEK_TO_PREVIOUS_SYNC`), então o clipe dura **~60–61 s**, não 60–65 s.
- **Proteção:** cada segmento do clipe recebe `pin_count + 1` antes de qualquer outra coisa; a poda usa `DELETE ... WHERE pin_count = 0`. Dois replays seguidos compartilham segmentos sem conflito (contagem).
- **Geração sem recodificar** (`ClipMuxer`: MediaExtractor + MediaMuxer) em fila de 2 trabalhadores, separada da captura. Até 3 tentativas (2 s, 4 s); falha definitiva mantém os segmentos protegidos e mostra o erro na galeria.
- **Fim da sessão com clipes em andamento:** o serviço espera até 120 s pelos clipes antes de apagar o buffer.
- **Ações do usuário:** assistir (player nativo), enviar (FileProvider próprio), exportar para `Movies/DraftPlay` (Android 10+), excluir (com confirmação). Nada sai do aparelho sozinho.
- **Integração na partida:** botão "Replay" em `StepMatch.jsx` (renderiza `null` fora do app Android ou sem gravação ligada).
- **Fora desta sprint (Sprint 3):** limites de 2/5/10 GB, recuperação após queda do app (clipes `QUEUED` de uma sessão interrompida ficam parados), retenção dos segmentos de clipes com falha.

## Atualização — Sprint 3 (ciclo de vida e espaço)

- **Limite dos clipes (2/5/10 GB, padrão 2 GB)** guardado no aparelho. Uso = clipes prontos + reserva estimada dos que estão sendo gerados. Aviso a partir de 90%; a 100% novos replays são **recusados antes de proteger qualquer segmento**, com mensagem clara. **Nenhum código apaga clipe salvo**: baixar o limite também não apaga nada.
- **Espaço do aparelho:** o acionamento exige o tamanho do clipe + 20% + 200 MB livres; abaixo de 500 MB aparece alerta e abaixo de 100 MB a gravação é parada com aviso (para não travar o celular). A sessão também só começa se couber o buffer.
- **Falha por limite não é nova tentativa automática:** o clipe fica "Falhou" com os segmentos protegidos e o botão **Tentar de novo** (depois de liberar espaço ou subir o limite).
- **Recuperação após queda** (`RecoveryPlanner`, plano puro testado; executada ao abrir o app e antes de cada sessão): descarta segmentos inutilizáveis (".part" ou sem arquivo); **retoma** clipes interrompidos com o que sobrou (marcados "mais curtos"); falha o clipe sem nada aproveitável; conclui o clipe cujo arquivo final já existia; recalcula as proteções; apaga arquivos temporários órfãos e ".part" de clipes. Clipes prontos nunca são tocados; arquivo de clipe sem registro é mantido (nunca apagado em silêncio).
- **Prova na tela:** o painel mostra os arquivos temporários de vídeo no aparelho; parado e sem pendências deve mostrar **0 · buffer limpo ✔** (testes 7 e 8).
