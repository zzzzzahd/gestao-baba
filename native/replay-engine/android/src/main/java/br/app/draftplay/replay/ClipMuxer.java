package br.app.draftplay.replay;

import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.List;

/**
 * Junta os segmentos num único MP4 SEM recodificar: só copia as amostras já codificadas.
 * Por isso é rápido e não pesa na gravação que continua rodando.
 */
final class ClipMuxer {
    private static final int BUFFER_BYTES = 4 * 1024 * 1024;

    private ClipMuxer() {
    }

    /**
     * @param segments        arquivos .mp4 em ordem cronológica
     * @param startOffsetUs   quanto pular dentro do 1º segmento (começa no quadro-chave anterior a esse ponto,
     *                        para nunca perder o início da janela pedida)
     * @return duração do clipe em microssegundos
     */
    static long concat(List<File> segments, long startOffsetUs, File out, int orientationHint, int fps)
            throws IOException {
        if (segments.isEmpty()) throw new IOException("Nenhum segmento para montar o clipe.");
        long frameUs = 1_000_000L / Math.max(1, fps);
        ByteBuffer buf = ByteBuffer.allocate(BUFFER_BYTES);
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();

        MediaMuxer muxer = null;
        int outTrack = -1;
        long timelineEndUs = 0; // fim do que já foi escrito, na linha do tempo do clipe
        boolean started = false;

        try {
            for (int i = 0; i < segments.size(); i++) {
                MediaExtractor ex = new MediaExtractor();
                try {
                    ex.setDataSource(segments.get(i).getAbsolutePath());
                    int track = findVideoTrack(ex);
                    if (track < 0) throw new IOException("Segmento sem vídeo: " + segments.get(i).getName());
                    ex.selectTrack(track);

                    if (muxer == null) {
                        MediaFormat fmt = ex.getTrackFormat(track);
                        muxer = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
                        muxer.setOrientationHint(orientationHint);
                        outTrack = muxer.addTrack(fmt);
                        muxer.start();
                        started = true;
                    }

                    long baseUs = 0;
                    if (i == 0 && startOffsetUs > 0) {
                        ex.seekTo(startOffsetUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
                    }
                    boolean firstSample = true;
                    long segFirstPts = 0;
                    long lastOut = timelineEndUs;
                    while (true) {
                        buf.clear();
                        int size = ex.readSampleData(buf, 0);
                        if (size < 0) break;
                        long pts = ex.getSampleTime();
                        if (firstSample) {
                            segFirstPts = pts;
                            firstSample = false;
                        }
                        // cada segmento começa em ~0; o 1º também é normalizado para começar em 0 no clipe
                        long outPts = timelineEndUs + (pts - segFirstPts);
                        info.set(0, size, outPts, ex.getSampleFlags());
                        muxer.writeSampleData(outTrack, buf, info);
                        lastOut = outPts;
                        ex.advance();
                    }
                    if (!firstSample) timelineEndUs = lastOut + frameUs;
                } finally {
                    ex.release();
                }
            }
            if (!started) throw new IOException("Clipe vazio.");
            muxer.stop();
            return timelineEndUs;
        } finally {
            if (muxer != null) {
                try {
                    muxer.release();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private static int findVideoTrack(MediaExtractor ex) {
        for (int t = 0; t < ex.getTrackCount(); t++) {
            String mime = ex.getTrackFormat(t).getString(MediaFormat.KEY_MIME);
            if (mime != null && mime.startsWith("video/")) return t;
        }
        return -1;
    }
}
