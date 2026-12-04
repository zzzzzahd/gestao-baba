package br.app.draftplay.replay;

import android.content.Context;
import android.content.Intent;
import android.media.MediaMetadataRetriever;
import android.os.SystemClock;
import android.util.Log;
import android.view.Surface;

import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import br.app.draftplay.replay.core.ClipPlanner;
import br.app.draftplay.replay.core.ClipStatus;
import br.app.draftplay.replay.core.RecoveryPlanner;
import br.app.draftplay.replay.core.RetryPolicy;
import br.app.draftplay.replay.core.RingPolicy;
import br.app.draftplay.replay.core.SegmentInfo;
import br.app.draftplay.replay.core.SegmentStore;
import br.app.draftplay.replay.core.StoragePolicy;

/**
 * Orquestra uma sessão de gravação: câmera -> codificador -> segmentos -> índice -> poda do buffer.
 * Um único objeto por processo; o serviço em primeiro plano e o plugin falam com ele.
 *
 * DIRETRIZ: todo vídeo fica em armazenamento interno privado do app. Nada aqui usa rede.
 */
public final class ReplayEngine {
    private static final String TAG = "ReplayEngine";

    public enum State { IDLE, STARTING, RECORDING, STOPPING, ERROR }

    /** Erro de regra do Replay com um código que o app web traduz (ex.: STORAGE_LIMIT). */
    public static final class ReplayException extends RuntimeException {
        public final String code;

        ReplayException(String code, String message) {
            super(message);
            this.code = code;
        }
    }

    /** Foto do estado atual, para o app mostrar e para os testes de bancada (teste 1 e 2 da diretriz). */
    public static final class Status {
        public State state;
        public String sessionId;
        public String lastError;
        public long elapsedMs;
        public int segmentsInIndex;
        public int segmentsClosed;
        public long bufferedMs;
        public long oldestAgeMs;
        public long newestAgeMs;
        public int filesOnDisk;
        public long bytesOnDisk;
        public int totalWritten;
        public int totalDeleted;
        public int width;
        public int height;
        public int fps;
        public int segmentSeconds;
        public int windowSeconds;
        public String logPath;
        // ── armazenamento (Sprint 3)
        public long clipsBytes;
        public long reservedBytes;
        public long clipsLimitBytes;
        public int clipsLimitGb;
        public int clipsCount;
        public int pendingClips;
        public int failedClips;
        public String storageLevel;
        public long deviceFreeBytes;
        public boolean lowSpace;
        /** Arquivos/bytes de vídeo TEMPORÁRIO em buffer/ (deve ser 0 com a gravação parada e sem clipes pendentes). */
        public int bufferFilesTotal;
        public long bufferBytesTotal;
        public String recoveryNote;
    }

    private static ReplayEngine instance;

    public static synchronized ReplayEngine get(Context context) {
        if (instance == null) instance = new ReplayEngine(context.getApplicationContext());
        return instance;
    }

    private final Context app;
    private final File rootDir;
    private final ReplayDatabase database;
    private final SqliteSegmentStore store;
    private final ClipStore clips;
    private final File clipsDir;
    private final AtomicInteger inFlightClips = new AtomicInteger();
    private final ReplaySettings settings;
    private final Object recoveryLock = new Object();
    private volatile boolean lowSpace = false;
    private volatile String recoveryNote;
    private final ScheduledExecutorService clipExec = Executors.newScheduledThreadPool(2, r -> new Thread(r, "replay-clip"));
    private final AtomicInteger written = new AtomicInteger();
    private final AtomicInteger deleted = new AtomicInteger();

    private volatile State state = State.IDLE;
    private volatile String lastError;

    private ReplayConfig pending;
    private ReplayConfig config;
    private String sessionId;
    private String cameraId = "cam";
    private long sessionStartMs;
    private int chosenWidth;
    private int chosenHeight;
    private int orientationHint;
    private RingPolicy policy;
    private File sessionDir;
    private File logFile;
    private SegmentWriter writer;
    private CameraSource camera;
    private ScheduledExecutorService exec;

    private ReplayEngine(Context app) {
        this.app = app;
        this.rootDir = new File(app.getNoBackupFilesDir(), "replay");
        //noinspection ResultOfMethodCallIgnored
        rootDir.mkdirs();
        this.database = new ReplayDatabase(app);
        this.store = new SqliteSegmentStore(database);
        this.clips = new ClipStore(database);
        this.settings = new ReplaySettings(app);
        this.clipsDir = new File(rootDir, "clips");
        //noinspection ResultOfMethodCallIgnored
        clipsDir.mkdirs();
    }

    // ───────────────────────────────── API usada pelo plugin/serviço ─────────────────────────────────

    /** Pede o início de uma sessão: sobe o serviço em primeiro plano, que chama {@link #beginRecording()}. */
    public synchronized boolean requestStart(ReplayConfig cfg) {
        if (state == State.STARTING || state == State.RECORDING || state == State.STOPPING) return false;
        lastError = null;
        pending = cfg.sanitized();
        state = State.STARTING;
        Intent i = new Intent(app, ReplayRecorderService.class).setAction(ReplayRecorderService.ACTION_START);
        try {
            app.startForegroundService(i);
        } catch (RuntimeException e) {
            fail("Não foi possível iniciar o serviço de gravação: " + e.getMessage(), e);
            return false;
        }
        return true;
    }

    /** Pede o fim da sessão (o serviço chama {@link #endSession()} ao parar). */
    public void requestStop() {
        Intent i = new Intent(app, ReplayRecorderService.class).setAction(ReplayRecorderService.ACTION_STOP);
        app.startService(i);
    }

    public State getState() {
        return state;
    }

    // ─────────────────────────────────────── ciclo da sessão ───────────────────────────────────────

    /** Chamado pelo serviço, já em primeiro plano. */
    synchronized void beginRecording() {
        if (state != State.STARTING || pending == null) return;
        try {
            config = pending;
            sessionId = config.sessionId;

            long segmentMs = config.segmentSeconds * 1000L;
            long windowMs = config.windowSeconds * 1000L;
            policy = new RingPolicy(windowMs, Math.max(RingPolicy.MIN_ALLOWANCE_MS, segmentMs));

            // Sobras de sessões anteriores (queda do app, etc.): recuperação completa, que respeita clipes
            // salvos e segmentos ainda protegidos.
            runRecovery();
            deleteOldLogs();

            long needed = (long) config.bitrateKbps * 1000L / 8L * (windowMs / 1000L + 30L) * 2L
                    + StoragePolicy.DEVICE_RESERVE_BYTES;
            long free = rootDir.getUsableSpace();
            if (free < needed) {
                throw new IllegalStateException("Pouco espaço livre no aparelho (" + fmtBytes(free)
                        + " livres; preciso de ao menos " + fmtBytes(needed) + " para gravar o buffer). Libere espaço e tente de novo.");
            }

            CameraSource.Choice choice = CameraSource.choose(app, config);
            chosenWidth = choice.width;
            chosenHeight = choice.height;
            cameraId = "cam" + choice.cameraId;
            orientationHint = CameraSource.orientationHint(choice, config);

            sessionDir = new File(new File(new File(rootDir, "buffer"), sessionId), cameraId);
            if (!sessionDir.mkdirs() && !sessionDir.isDirectory()) throw new IOException("Não foi possível criar a pasta do buffer.");
            File logs = new File(rootDir, "logs");
            //noinspection ResultOfMethodCallIgnored
            logs.mkdirs();
            logFile = new File(logs, sessionId + ".csv");

            writer = new SegmentWriter(sessionDir, choice.width, choice.height, config.fps,
                    config.bitrateKbps * 1000, segmentMs, orientationHint, writerListener);
            Surface input = writer.start();

            camera = new CameraSource(app);
            camera.open(choice, input, (msg, cause) -> fail(msg, cause));

            sessionStartMs = SystemClock.elapsedRealtime();
            written.set(0);
            deleted.set(0);
            state = State.RECORDING;

            exec = Executors.newSingleThreadScheduledExecutor(r -> new Thread(r, "replay-maint"));
            exec.scheduleWithFixedDelay(this::safePrune, 5, 5, TimeUnit.SECONDS);
            exec.scheduleWithFixedDelay(this::appendLog, 0, 60, TimeUnit.SECONDS);
            Log.i(TAG, "Sessão " + sessionId + " iniciada: " + choice.width + "x" + choice.height + " @" + config.fps);
        } catch (Throwable t) {
            fail(t.getMessage() != null ? t.getMessage() : t.toString(), t);
        }
    }

    /** Encerra a sessão: para câmera e codificador e apaga o buffer não protegido (diretriz, seção 4). */
    synchronized void endSession() {
        if (state == State.IDLE) return;
        boolean wasError = state == State.ERROR;
        state = State.STOPPING;
        try {
            if (camera != null) camera.close();
        } catch (Throwable t) {
            Log.w(TAG, "fechar câmera", t);
        }
        try {
            if (writer != null) writer.stop();
        } catch (Throwable t) {
            Log.w(TAG, "parar codificador", t);
        }
        if (exec != null) exec.shutdownNow();
        awaitClipJobs(120_000);
        try {
            appendLogFinal();
            deleteSessionBuffer();
        } catch (Throwable t) {
            Log.w(TAG, "limpeza final", t);
        }
        camera = null;
        writer = null;
        exec = null;
        state = wasError ? State.ERROR : State.IDLE;
        Log.i(TAG, "Sessão " + sessionId + " encerrada");
    }

    private synchronized void fail(String message, Throwable cause) {
        Log.e(TAG, "Falha: " + message, cause);
        lastError = message;
        if (state == State.IDLE) {
            state = State.ERROR;
            return;
        }
        state = State.ERROR;
        // O serviço percebe o estado de erro e se encerra.
        try {
            app.startService(new Intent(app, ReplayRecorderService.class).setAction(ReplayRecorderService.ACTION_STOP));
        } catch (RuntimeException ignored) {
        }
    }

    // ───────────────────────────────────────── eventos do writer ─────────────────────────────────────────

    private final SegmentWriter.Listener writerListener = new SegmentWriter.Listener() {
        @Override
        public long onSegmentOpened(int index, long startMs, String partPath) {
            return store.insertWriting(sessionId, cameraId, index, startMs, partPath);
        }

        @Override
        public void onSegmentClosed(long id, long endMs, long sizeBytes, String finalPath) {
            store.markClosed(id, endMs, sizeBytes, finalPath);
            written.incrementAndGet();
            ScheduledExecutorService e = exec;
            if (e != null && !e.isShutdown()) e.execute(ReplayEngine.this::safePrune);
        }

        @Override
        public void onSegmentDiscarded(long id, String partPath) {
            store.deleteIfUnpinned(id);
        }

        @Override
        public void onFatalError(String message, Throwable cause) {
            fail(message, cause);
        }
    };

    // ─────────────────────────────────────────── replay (clipes) ───────────────────────────────────────────

    /** Resultado de um acionamento. */
    public static final class Ticket {
        public long clipId;
        public int segments;
        /** false se o buffer ainda não tinha a janela inteira (clipe mais curto que o pedido). */
        public boolean complete;
        /** true se, com este clipe, o armazenamento passa de 90% do limite. */
        public boolean nearLimit;
    }

    /**
     * Aciona um replay AGORA: protege os segmentos dos últimos N s, fecha o segmento em andamento e
     * enfileira a geração do clipe. A gravação continua sem parar e novos acionamentos são aceitos
     * imediatamente (diretriz, seção 3).
     */
    public Ticket trigger(String triggerId, String matchId, String label) {
        if (state != State.RECORDING || sessionId == null || writer == null || policy == null) {
            throw new ReplayException("NOT_RECORDING", "Não há gravação em andamento.");
        }
        final long t = SystemClock.elapsedRealtime();            // 1. instante exato do acionamento

        List<SegmentInfo> all = store.listBySession(sessionId);
        ClipPlanner.Plan plan = ClipPlanner.select(all, t, policy.windowMs());
        if (plan.segments.isEmpty()) {
            throw new ReplayException("NOT_RECORDING", "O buffer ainda está vazio. Aguarde alguns segundos de gravação.");
        }

        // Espaço: se não cabe, recusa com mensagem clara ANTES de proteger qualquer coisa.
        long est = estimateClipBytes(plan.segments);
        long used = clips.sumDoneBytes() + clips.sumPendingEstimate();
        long limit = settings.limitBytes();
        StoragePolicy.Decision decision = StoragePolicy.canSave(used, est, limit, clipsDir.getUsableSpace());
        if (!decision.allowed) {
            if (decision.reason == StoragePolicy.Reason.LIMIT) {
                throw new ReplayException("STORAGE_LIMIT", "Limite de armazenamento de replays atingido ("
                        + fmtBytes(used) + " de " + fmtBytes(limit) + "). Exclua replays ou aumente o limite para salvar novos. "
                        + "Nenhum replay salvo foi apagado.");
            }
            throw new ReplayException("STORAGE_DEVICE", "Pouco espaço livre no aparelho ("
                    + fmtBytes(clipsDir.getUsableSpace()) + " livres). Libere espaço para salvar novos replays.");
        }
        final boolean nearLimit = StoragePolicy.level(used + est, limit) != StoragePolicy.Level.OK;

        writer.requestBoundary(t);                                // 2. clipe termina aqui

        // 3. protege os segmentos contra descarte (contagem de proteção, atômico por segmento)
        List<Long> pinned = new ArrayList<>();
        boolean complete = plan.complete;
        for (SegmentInfo s : plan.segments) {
            if (store.pin(s.id)) pinned.add(s.id);
            else complete = false; // já tinha sido descartado
        }
        if (pinned.isEmpty()) throw new ReplayException("NOT_RECORDING", "Os segmentos do buffer não estão mais disponíveis.");

        ClipRecord rec = new ClipRecord();
        rec.sessionId = sessionId;
        rec.cameraId = cameraId;
        rec.triggerId = triggerId;
        rec.matchId = matchId;
        rec.label = label;
        rec.triggerMs = t;
        rec.createdWallMs = System.currentTimeMillis();
        rec.status = ClipStatus.QUEUED;
        rec.orientationHint = orientationHint;
        rec.startOffsetMs = plan.startOffsetMs;
        rec.complete = complete;
        rec.fps = config.fps;
        rec.estBytes = est;
        long clipId = clips.insert(rec, pinned);
        submitClip(clipId, 0);

        Ticket tk = new Ticket();
        tk.clipId = clipId;
        tk.segments = pinned.size();
        tk.complete = complete;
        tk.nearLimit = nearLimit;
        return tk;
    }

    private void submitClip(final long clipId, long delayMs) {
        inFlightClips.incrementAndGet();
        clipExec.schedule(new Runnable() {
            @Override
            public void run() {
                try {
                    runClip(clipId);
                } finally {
                    inFlightClips.decrementAndGet();
                }
            }
        }, delayMs, TimeUnit.MILLISECONDS);
    }

    private void runClip(long clipId) {
        ClipRecord rec = clips.get(clipId);
        if (rec == null || rec.status == ClipStatus.DONE) return;
        int attempt = rec.attempts + 1;
        clips.setRunning(clipId, attempt);
        File part = new File(clipsDir, "clip_" + clipId + ".mp4.part");
        File fin = new File(clipsDir, "clip_" + clipId + ".mp4");
        List<Long> ids = clips.segmentIds(clipId);
        try {
            List<SegmentInfo> segs = waitForClosed(ids, 15_000);
            List<File> files = new ArrayList<>();
            long total = 0;
            for (SegmentInfo s : segs) {
                files.add(new File(s.path));
                total += s.sizeBytes;
            }
            if (clips.sumDoneBytes() + total > settings.limitBytes()) {
                // Não é falha passageira: não adianta tentar de novo até o usuário liberar espaço ou subir o limite.
                clips.setStatus(clipId, ClipStatus.FAILED,
                        "Limite de armazenamento de replays atingido. Libere espaço ou aumente o limite e toque em \"Tentar de novo\".");
                return;
            }
            if (clipsDir.getUsableSpace() < total + total / 5 + 20L * 1024 * 1024) {
                throw new IOException("Espaço livre insuficiente para salvar o clipe.");
            }
            long durationUs = ClipMuxer.concat(files, rec.startOffsetMs * 1000L, part, rec.orientationHint, rec.fps);
            if (!part.renameTo(fin)) throw new IOException("Não foi possível finalizar o arquivo do clipe.");
            clips.markDone(clipId, durationUs / 1000L, fin.length(), fin.getAbsolutePath());
            releaseSegments(ids);
            Log.i(TAG, "Clipe " + clipId + " pronto: " + (durationUs / 1000) + " ms, " + fin.length() + " bytes");
        } catch (Throwable t) {
            //noinspection ResultOfMethodCallIgnored
            part.delete();
            Log.w(TAG, "Falha ao gerar o clipe " + clipId + " (tentativa " + attempt + ")", t);
            String msg = t.getMessage() != null ? t.getMessage() : t.toString();
            if (RetryPolicy.shouldRetry(attempt)) {
                clips.setStatus(clipId, ClipStatus.QUEUED, msg);
                submitClip(clipId, RetryPolicy.backoffMs(attempt));
            } else {
                // Falha definitiva: os segmentos continuam PROTEGIDOS (não apagamos o que pode recuperar o lance).
                clips.setStatus(clipId, ClipStatus.FAILED, msg);
            }
        }
    }

    /** Espera os segmentos do clipe terem sido fechados (o que estava em gravação fecha no limite do acionamento). */
    private List<SegmentInfo> waitForClosed(List<Long> ids, long timeoutMs) throws IOException, InterruptedException {
        long deadline = SystemClock.elapsedRealtime() + timeoutMs;
        while (true) {
            List<SegmentInfo> out = new ArrayList<>();
            boolean allClosed = true;
            for (long id : ids) {
                SegmentInfo s = store.get(id);
                if (s == null) continue; // não deveria acontecer: está protegido
                if (!s.isClosed()) allClosed = false;
                out.add(s);
            }
            if (out.isEmpty()) throw new IOException("Os segmentos do clipe não existem mais.");
            if (allClosed) return out;
            if (SystemClock.elapsedRealtime() > deadline) {
                throw new IOException("O segmento final não foi fechado a tempo.");
            }
            Thread.sleep(100);
        }
    }

    /** Libera a proteção dos segmentos do clipe. Se a sessão já acabou, apaga os que ficaram sem uso. */
    private void releaseSegments(List<Long> ids) {
        boolean sessionOver = state != State.RECORDING;
        for (long id : ids) {
            SegmentInfo s = store.get(id);
            store.unpin(id);
            if (s != null && (sessionOver || !s.sessionId.equals(sessionId))) {
                if (store.deleteIfUnpinned(id)) {
                    //noinspection ResultOfMethodCallIgnored
                    new File(s.path).delete();
                }
            }
        }
    }

    private void awaitClipJobs(long timeoutMs) {
        long deadline = SystemClock.elapsedRealtime() + timeoutMs;
        while (inFlightClips.get() > 0 && SystemClock.elapsedRealtime() < deadline) {
            try {
                Thread.sleep(200);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
        }
    }

    /** Estimativa do tamanho do clipe: segmentos já fechados + média para o que ainda está em gravação. */
    private long estimateClipBytes(List<SegmentInfo> segs) {
        long closedSum = 0;
        int closed = 0;
        int writing = 0;
        for (SegmentInfo s : segs) {
            if (s.isClosed()) {
                closedSum += s.sizeBytes;
                closed++;
            } else {
                writing++;
            }
        }
        long avg = closed > 0
                ? closedSum / closed
                : (long) config.bitrateKbps * 125L * config.segmentSeconds;
        return closedSum + writing * avg;
    }

    /** "Tentar de novo" para um clipe que falhou (depois de liberar espaço, por exemplo). */
    public void retryClip(long clipId) {
        ClipRecord rec = clips.get(clipId);
        if (rec == null) return;
        if (rec.status != ClipStatus.FAILED) throw new ReplayException("CLIP_BUSY", "Só dá para tentar de novo um replay que falhou.");
        clips.resetForRetry(clipId);
        submitClip(clipId, 0);
    }

    /** Muda o limite de armazenamento dos clipes (2, 5 ou 10 GB). Nunca apaga clipe se o novo limite for menor. */
    public boolean setClipsLimitGb(int gb) {
        return settings.setLimitGb(gb);
    }

    // ─────────────────────────────────────── recuperação após queda ───────────────────────────────────────

    /**
     * Roda ao abrir o app e antes de cada sessão. Conserta o que uma queda deixou para trás, sem tocar em
     * clipes salvos: retoma clipes interrompidos, descarta segmentos inutilizáveis, corrige proteções e
     * apaga arquivos temporários abandonados (diretriz, seção 4).
     */
    void runRecovery() {
        synchronized (recoveryLock) {
            if (state != State.IDLE && state != State.STARTING) return;
            try {
                List<SegmentInfo> segs = store.listAll();
                List<ClipRecord> all = clips.listAll();
                Set<String> onDisk = new HashSet<>();
                listFilesRecursive(new File(rootDir, "buffer"), onDisk);

                List<RecoveryPlanner.ClipView> views = new ArrayList<>();
                for (ClipRecord c : all) {
                    views.add(new RecoveryPlanner.ClipView(c.id, c.status, clips.segmentIds(c.id),
                            new File(clipsDir, "clip_" + c.id + ".mp4").exists()));
                }
                RecoveryPlanner.Plan plan = RecoveryPlanner.plan(segs, views, onDisk);

                // clipes parciais abandonados no meio da escrita
                File[] cf = clipsDir.listFiles();
                if (cf != null) {
                    for (File f : cf) {
                        if (f.getName().endsWith(".part")) {
                            //noinspection ResultOfMethodCallIgnored
                            f.delete();
                        }
                    }
                }
                for (long id : plan.segmentsToForceDelete) {
                    SegmentInfo s = store.get(id);
                    store.forceDelete(id);
                    if (s != null) {
                        //noinspection ResultOfMethodCallIgnored
                        new File(s.path).delete();
                    }
                }
                for (Map.Entry<Long, List<Long>> e : plan.clipSegmentDrops.entrySet()) {
                    for (long sid : e.getValue()) clips.dropSegment(e.getKey(), sid);
                    clips.setComplete(e.getKey(), false);
                }
                for (long id : plan.clipsToMarkDone) {
                    File fin = new File(clipsDir, "clip_" + id + ".mp4");
                    clips.markDone(id, readDurationMs(fin), fin.length(), fin.getAbsolutePath());
                }
                for (long id : plan.clipsToFail) {
                    clips.setStatus(id, ClipStatus.FAILED, "O replay foi interrompido e os trechos gravados se perderam.");
                }
                for (Map.Entry<Long, Integer> e : plan.pinFixes.entrySet()) store.setPinCount(e.getKey(), e.getValue());
                for (long id : plan.clipsToResume) {
                    clips.setStatus(id, ClipStatus.QUEUED, "Retomado após encerramento inesperado.");
                    submitClip(id, 0);
                }

                cleanupStale(); // segmentos sem proteção de qualquer sessão antiga

                Set<String> after = new HashSet<>();
                listFilesRecursive(new File(rootDir, "buffer"), after);
                int orphans = 0;
                for (String f : RecoveryPlanner.orphanFiles(after, store.listAll())) {
                    //noinspection ResultOfMethodCallIgnored
                    new File(f).delete();
                    orphans++;
                }
                deleteEmptyDirs(new File(rootDir, "buffer"));

                if (!plan.isEmpty() || orphans > 0) {
                    recoveryNote = "Recuperação após encerramento inesperado: "
                            + plan.clipsToResume.size() + " replay(s) retomado(s), "
                            + (plan.clipsToFail.size()) + " perdido(s), "
                            + plan.segmentsToForceDelete.size() + " trecho(s) inutilizável(is), "
                            + orphans + " arquivo(s) temporário(s) removido(s).";
                    Log.i(TAG, recoveryNote);
                }
            } catch (Throwable t) {
                Log.w(TAG, "recuperação falhou", t);
            }
        }
    }

    private static void listFilesRecursive(File dir, Set<String> out) {
        File[] kids = dir.listFiles();
        if (kids == null) return;
        for (File k : kids) {
            if (k.isDirectory()) listFilesRecursive(k, out);
            else out.add(k.getAbsolutePath());
        }
    }

    private static long readDurationMs(File f) {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(f.getAbsolutePath());
            String d = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            return d != null ? Long.parseLong(d) : 0;
        } catch (Exception e) {
            return 0;
        } finally {
            try {
                r.release();
            } catch (Exception ignored) {
            }
        }
    }

    static String fmtBytes(long b) {
        if (b >= StoragePolicy.GB) return String.format(Locale.US, "%.1f GB", b / (double) StoragePolicy.GB);
        return String.format(Locale.US, "%d MB", b / StoragePolicy.MB);
    }

    public List<ClipRecord> listClips() {
        return clips.listAll();
    }

    /** Apaga um clipe (e libera os segmentos de um clipe que falhou). Recusa se ele está sendo gerado. */
    public void deleteClip(long clipId) {
        ClipRecord rec = clips.get(clipId);
        if (rec == null) return;
        if (rec.status == ClipStatus.RUNNING) throw new ReplayException("CLIP_BUSY", "O clipe está sendo gerado agora.");
        if (rec.status != ClipStatus.DONE) releaseSegments(clips.segmentIds(clipId));
        if (rec.path != null) {
            //noinspection ResultOfMethodCallIgnored
            new File(rec.path).delete();
        }
        clips.delete(clipId);
    }

    File clipFile(long clipId) {
        ClipRecord rec = clips.get(clipId);
        if (rec == null || rec.status != ClipStatus.DONE || rec.path == null) return null;
        File f = new File(rec.path);
        return f.exists() ? f : null;
    }

    ClipRecord getClip(long clipId) {
        return clips.get(clipId);
    }

    // ─────────────────────────────────────────── poda do buffer ───────────────────────────────────────────

    private void safePrune() {
        try {
            checkDeviceSpace();
            prune();
        } catch (Throwable t) {
            Log.w(TAG, "poda do buffer falhou", t);
        }
    }

    /** Aviso em 500 MB livres; abaixo de 100 MB a gravação é parada para não travar o celular. */
    private void checkDeviceSpace() {
        long free = rootDir.getUsableSpace();
        lowSpace = StoragePolicy.deviceLow(free);
        if (StoragePolicy.deviceCritical(free) && state == State.RECORDING) {
            fail("O espaço do aparelho acabou (" + fmtBytes(free) + " livres). A gravação foi parada para não travar o celular.", null);
        }
    }

    /** Apaga os segmentos fora da janela. NUNCA apaga segmento protegido (deleteIfUnpinned é atômico). */
    void prune() {
        if (sessionId == null || policy == null) return;
        long now = SystemClock.elapsedRealtime();
        List<SegmentInfo> all = store.listBySession(sessionId);
        for (SegmentInfo s : policy.expired(all, now)) {
            if (store.deleteIfUnpinned(s.id)) {
                //noinspection ResultOfMethodCallIgnored
                new File(s.path).delete();
                deleted.incrementAndGet();
            }
        }
    }

    // ──────────────────────────────────────────── limpeza ────────────────────────────────────────────

    private void cleanupStale() {
        for (SegmentInfo s : store.listAll()) {
            if (store.deleteIfUnpinned(s.id)) {
                //noinspection ResultOfMethodCallIgnored
                new File(s.path).delete();
            }
        }
        deleteEmptyDirs(new File(rootDir, "buffer"));
    }

    private void deleteSessionBuffer() {
        if (sessionId == null) return;
        for (SegmentInfo s : store.listBySession(sessionId)) {
            if (store.deleteIfUnpinned(s.id)) {
                //noinspection ResultOfMethodCallIgnored
                new File(s.path).delete();
                // também o ".part" que tenha sobrado
                //noinspection ResultOfMethodCallIgnored
                new File(s.path + ".part").delete();
            }
        }
        // arquivos soltos na pasta da sessão que não estejam protegidos (restos de ".part")
        if (sessionDir != null && sessionDir.isDirectory()) {
            File[] left = sessionDir.listFiles();
            if (left != null) {
                for (File f : left) {
                    if (f.getName().endsWith(".part")) {
                        //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    }
                }
            }
        }
        deleteEmptyDirs(new File(rootDir, "buffer"));
    }

    /** Remove, de baixo para cima, as pastas que ficaram vazias. */
    private static void deleteEmptyDirs(File dir) {
        if (dir == null || !dir.isDirectory()) return;
        File[] kids = dir.listFiles();
        if (kids != null) {
            for (File k : kids) if (k.isDirectory()) deleteEmptyDirs(k);
        }
        String[] left = dir.list();
        if (left != null && left.length == 0 && !dir.getName().equals("buffer")) {
            //noinspection ResultOfMethodCallIgnored
            dir.delete();
        }
    }

    private void deleteOldLogs() {
        File logs = new File(rootDir, "logs");
        File[] files = logs.listFiles();
        if (files == null) return;
        long limit = System.currentTimeMillis() - 7L * 24 * 3600 * 1000;
        for (File f : files) {
            if (f.lastModified() < limit) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        }
    }

    // ───────────────────────────────────────── status e log ─────────────────────────────────────────

    public Status snapshot() {
        Status st = new Status();
        st.state = state;
        st.sessionId = sessionId;
        st.lastError = lastError;
        ReplayConfig c = config;
        if (c != null) {
            st.width = chosenWidth;
            st.height = chosenHeight;
            st.fps = c.fps;
            st.segmentSeconds = c.segmentSeconds;
            st.windowSeconds = c.windowSeconds;
        }
        st.logPath = logFile != null ? logFile.getAbsolutePath() : null;
        st.totalWritten = written.get();
        st.totalDeleted = deleted.get();
        fillStorage(st);
        if (sessionId != null && (state == State.RECORDING || state == State.STARTING)) {
            long now = SystemClock.elapsedRealtime();
            st.elapsedMs = sessionStartMs > 0 ? now - sessionStartMs : 0;
            List<SegmentInfo> segs = store.listBySession(sessionId);
            st.segmentsInIndex = segs.size();
            long oldestStart = Long.MAX_VALUE;
            long newestEnd = 0;
            for (SegmentInfo s : segs) {
                if (!s.isClosed()) continue;
                st.segmentsClosed++;
                if (s.startMs < oldestStart) oldestStart = s.startMs;
                if (s.endMs > newestEnd) newestEnd = s.endMs;
            }
            st.bufferedMs = RingPolicy.bufferedMs(segs);
            st.oldestAgeMs = oldestStart == Long.MAX_VALUE ? 0 : now - oldestStart;
            st.newestAgeMs = newestEnd == 0 ? 0 : now - newestEnd;
            File[] files = sessionDir != null ? sessionDir.listFiles() : null;
            if (files != null) {
                for (File f : files) {
                    st.filesOnDisk++;
                    st.bytesOnDisk += f.length();
                }
            }
        }
        return st;
    }

    private void fillStorage(Status st) {
        st.clipsBytes = clips.sumDoneBytes();
        st.reservedBytes = clips.sumPendingEstimate();
        st.clipsLimitGb = settings.limitGb();
        st.clipsLimitBytes = settings.limitBytes();
        st.clipsCount = clips.count(ClipStatus.DONE);
        st.pendingClips = clips.count(ClipStatus.QUEUED) + clips.count(ClipStatus.RUNNING);
        st.failedClips = clips.count(ClipStatus.FAILED);
        st.storageLevel = StoragePolicy.level(st.clipsBytes + st.reservedBytes, st.clipsLimitBytes).name();
        st.deviceFreeBytes = rootDir.getUsableSpace();
        st.lowSpace = lowSpace || StoragePolicy.deviceLow(st.deviceFreeBytes);
        Set<String> buf = new HashSet<>();
        listFilesRecursive(new File(rootDir, "buffer"), buf);
        st.bufferFilesTotal = buf.size();
        for (String f : buf) st.bufferBytesTotal += new File(f).length();
        st.recoveryNote = recoveryNote;
    }

    private void appendLog() {
        try {
            appendLogLine(false);
        } catch (Throwable t) {
            Log.w(TAG, "log", t);
        }
    }

    private void appendLogFinal() {
        try {
            appendLogLine(true);
        } catch (Throwable t) {
            Log.w(TAG, "log final", t);
        }
    }

    /** Uma linha por minuto: é a evidência do teste 1 da diretriz (2 h sem acúmulo de arquivos). */
    private void appendLogLine(boolean fin) throws IOException {
        if (logFile == null) return;
        boolean header = !logFile.exists();
        Status st = snapshot();
        try (FileWriter w = new FileWriter(logFile, true)) {
            if (header) w.write("elapsed_s,segments_in_index,files_on_disk,bytes_on_disk,buffered_s,written,deleted,state\n");
            w.write(String.format(Locale.US, "%d,%d,%d,%d,%.1f,%d,%d,%s\n",
                    st.elapsedMs / 1000, st.segmentsInIndex, st.filesOnDisk, st.bytesOnDisk,
                    st.bufferedMs / 1000.0, st.totalWritten, st.totalDeleted, fin ? "FIM" : st.state.name()));
        }
    }
}
