package br.app.draftplay.replay;

import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.Surface;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.Locale;

/**
 * Codifica o vídeo da câmera (H.264) e o grava em segmentos MP4 independentes.
 *
 * Por que MediaCodec + MediaMuxer (e não o gravador pronto do CameraX/MediaRecorder):
 * o codificador roda SEM PARAR e só o arquivo de saída é trocado, sempre num quadro-chave.
 * Resultado: cada segmento começa num quadro-chave (toca sozinho) e não existe lacuna
 * entre um segmento e o próximo.
 *
 * Enquanto grava, o arquivo se chama "seg_000001.mp4.part"; só ao fechar com sucesso ele é
 * renomeado para ".mp4". Assim, após uma queda, qualquer ".part" é sabidamente incompleto.
 */
final class SegmentWriter {
    private static final String TAG = "ReplaySegmentWriter";
    private static final String MIME = "video/avc";
    private static final long DEQUEUE_TIMEOUT_US = 10_000L;

    interface Listener {
        /** Um novo arquivo começou. Retorna o id do registro no índice. */
        long onSegmentOpened(int index, long startMs, String partPath);

        /** O arquivo foi finalizado e renomeado. */
        void onSegmentClosed(long id, long endMs, long sizeBytes, String finalPath);

        /** O arquivo não pôde ser finalizado (vazio/corrompido) e foi apagado. */
        void onSegmentDiscarded(long id, String partPath);

        /** Erro fatal: a gravação precisa parar. */
        void onFatalError(String message, Throwable cause);
    }

    private final File dir;
    private final int width;
    private final int height;
    private final int fps;
    private final int bitrateBps;
    private final long segmentUs;
    private final int orientationHint;
    private final Listener listener;

    private MediaCodec codec;
    private Thread thread;
    private volatile boolean forceStop = false;
    /** Se > 0: o próximo quadro-chave tratado depois deste instante (ms, relógio monotônico) fecha o segmento. */
    private volatile long boundaryNotBeforeMs = 0;
    private MediaFormat outFormat;

    private MediaMuxer muxer;
    private int trackIndex = -1;
    private long segId;
    private int segIndex = 0;
    private long segBasePtsUs;
    private long segStartMs;
    private File segPartFile;
    private File segFinalFile;

    SegmentWriter(File dir, int width, int height, int fps, int bitrateBps, long segmentMs,
                  int orientationHint, Listener listener) {
        this.dir = dir;
        this.width = width;
        this.height = height;
        this.fps = fps;
        this.bitrateBps = bitrateBps;
        this.segmentUs = segmentMs * 1000L;
        this.orientationHint = orientationHint;
        this.listener = listener;
    }

    /** Cria o codificador e devolve a Surface onde a câmera deve desenhar. */
    Surface start() throws IOException {
        MediaFormat f = MediaFormat.createVideoFormat(MIME, width, height);
        f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
        f.setInteger(MediaFormat.KEY_BIT_RATE, bitrateBps);
        f.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
        // Quadro-chave a cada 1 s: é nele que os segmentos podem ser cortados.
        f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);

        codec = MediaCodec.createEncoderByType(MIME);
        codec.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        Surface input = codec.createInputSurface();
        codec.start();

        thread = new Thread(this::drainLoop, "replay-drain");
        thread.start();
        return input;
    }

    /**
     * Pede que o segmento em andamento seja fechado o quanto antes (no próximo quadro-chave depois de
     * {@code notBeforeMs}). Usado no replay: o clipe termina no instante do acionamento.
     * Também pede ao codificador um quadro-chave imediato, para o fechamento não esperar até 1 s.
     */
    void requestBoundary(long notBeforeMs) {
        if (notBeforeMs > boundaryNotBeforeMs) boundaryNotBeforeMs = notBeforeMs;
        try {
            Bundle b = new Bundle();
            b.putInt(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0);
            if (codec != null) codec.setParameters(b);
        } catch (Exception e) {
            Log.w(TAG, "request-sync-frame falhou (o fechamento espera o próximo quadro-chave normal)", e);
        }
    }

    /** Encerra a codificação, fecha o segmento em andamento e libera o codificador. Bloqueia até ~4 s. */
    void stop() {
        try {
            if (codec != null) codec.signalEndOfInputStream();
        } catch (Exception e) {
            Log.w(TAG, "signalEndOfInputStream falhou", e);
        }
        if (thread != null) {
            try {
                thread.join(4000);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            if (thread.isAlive()) {
                forceStop = true;
                thread.interrupt();
                try {
                    thread.join(1000);
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }
        }
    }

    // ───────────────────────────── laço de consumo do codificador ─────────────────────────────

    private void drainLoop() {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        try {
            boolean done = false;
            while (!done && !forceStop) {
                int idx = codec.dequeueOutputBuffer(info, DEQUEUE_TIMEOUT_US);
                if (idx == MediaCodec.INFO_TRY_AGAIN_LATER) {
                    continue;
                } else if (idx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    outFormat = codec.getOutputFormat();
                } else if (idx >= 0) {
                    ByteBuffer buf = codec.getOutputBuffer(idx);
                    if (buf != null) handleSample(buf, info);
                    codec.releaseOutputBuffer(idx, false);
                    if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) done = true;
                }
            }
        } catch (Throwable t) {
            Log.e(TAG, "Falha no laço do codificador", t);
            listener.onFatalError("Falha no codificador de vídeo: " + t.getMessage(), t);
        } finally {
            closeSegment(SystemClock.elapsedRealtime());
            try {
                codec.stop();
            } catch (Exception ignored) {
            }
            try {
                codec.release();
            } catch (Exception ignored) {
            }
        }
    }

    private void handleSample(ByteBuffer buf, MediaCodec.BufferInfo info) throws IOException {
        if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) return; // já vai no MediaFormat
        if (info.size <= 0) return;
        boolean key = (info.flags & MediaCodec.BUFFER_FLAG_KEY_FRAME) != 0;

        if (muxer == null) {
            // Só começa um arquivo num quadro-chave e depois de conhecer o formato de saída.
            if (!key || outFormat == null) return;
            openSegment(info.presentationTimeUs, SystemClock.elapsedRealtime());
        } else if (key && shouldRotate(info.presentationTimeUs)) {
            // Troca de arquivo sem parar o codificador: fim e início usam o MESMO instante (sem lacuna).
            long now = SystemClock.elapsedRealtime();
            boundaryNotBeforeMs = 0;
            closeSegment(now);
            openSegment(info.presentationTimeUs, now);
        }

        MediaCodec.BufferInfo rel = new MediaCodec.BufferInfo();
        rel.set(info.offset, info.size, info.presentationTimeUs - segBasePtsUs, info.flags);
        buf.position(info.offset);
        buf.limit(info.offset + info.size);
        muxer.writeSampleData(trackIndex, buf, rel);
    }

    private boolean shouldRotate(long ptsUs) {
        long b = boundaryNotBeforeMs;
        if (b > 0 && SystemClock.elapsedRealtime() >= b) return true;
        return (ptsUs - segBasePtsUs) >= segmentUs;
    }

    private void openSegment(long basePtsUs, long nowMs) throws IOException {
        segIndex++;
        segBasePtsUs = basePtsUs;
        segStartMs = nowMs;
        String name = String.format(Locale.US, "seg_%06d.mp4", segIndex);
        segFinalFile = new File(dir, name);
        segPartFile = new File(dir, name + ".part");

        muxer = new MediaMuxer(segPartFile.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        muxer.setOrientationHint(orientationHint);
        trackIndex = muxer.addTrack(outFormat);
        muxer.start();
        segId = listener.onSegmentOpened(segIndex, segStartMs, segPartFile.getAbsolutePath());
    }

    private void closeSegment(long nowMs) {
        if (muxer == null) return;
        MediaMuxer m = muxer;
        muxer = null;
        boolean ok = true;
        try {
            m.stop();
        } catch (Exception e) {
            ok = false;
            Log.w(TAG, "muxer.stop falhou (segmento vazio?)", e);
        }
        try {
            m.release();
        } catch (Exception ignored) {
        }

        if (ok && segPartFile.exists() && segPartFile.renameTo(segFinalFile)) {
            listener.onSegmentClosed(segId, nowMs, segFinalFile.length(), segFinalFile.getAbsolutePath());
        } else {
            //noinspection ResultOfMethodCallIgnored
            segPartFile.delete();
            listener.onSegmentDiscarded(segId, segPartFile.getAbsolutePath());
        }
    }
}
