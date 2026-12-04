package br.app.draftplay.replay.core;

import java.util.ArrayList;
import java.util.List;

/**
 * Regra do buffer circular: quais segmentos já podem ser descartados.
 *
 * Um segmento só expira quando:
 *  - já foi fechado (o que está sendo gravado nunca expira);
 *  - não está protegido por nenhum replay (pinCount == 0);
 *  - terminou antes de (agora - janela - folga).
 *
 * A "folga" cobre o atraso entre o toque no botão e a chegada do comando na câmera:
 * um acionamento que chega 2 s atrasado ainda encontra os 60 s completos.
 */
public final class RingPolicy {
    public static final long DEFAULT_WINDOW_MS = 60_000L;
    public static final long MIN_ALLOWANCE_MS = 5_000L;

    private final long windowMs;
    private final long allowanceMs;

    public RingPolicy(long windowMs, long allowanceMs) {
        if (windowMs <= 0) throw new IllegalArgumentException("windowMs deve ser > 0");
        if (allowanceMs < 0) throw new IllegalArgumentException("allowanceMs deve ser >= 0");
        this.windowMs = windowMs;
        this.allowanceMs = allowanceMs;
    }

    public long windowMs() {
        return windowMs;
    }

    public long allowanceMs() {
        return allowanceMs;
    }

    /** Segmentos que podem ser descartados agora. Não altera nada. */
    public List<SegmentInfo> expired(List<SegmentInfo> segments, long nowMs) {
        long limit = nowMs - windowMs - allowanceMs;
        List<SegmentInfo> out = new ArrayList<>();
        for (SegmentInfo s : segments) {
            if (s.isClosed() && !s.isPinned() && s.endMs <= limit) {
                out.add(s);
            }
        }
        return out;
    }

    /** Quanto de vídeo contínuo (em ms) os segmentos fechados cobrem: do começo do mais antigo ao fim do mais novo. */
    public static long bufferedMs(List<SegmentInfo> segments) {
        long minStart = Long.MAX_VALUE;
        long maxEnd = 0;
        for (SegmentInfo s : segments) {
            if (!s.isClosed()) continue;
            if (s.startMs < minStart) minStart = s.startMs;
            if (s.endMs > maxEnd) maxEnd = s.endMs;
        }
        return maxEnd > 0 && minStart != Long.MAX_VALUE ? maxEnd - minStart : 0;
    }

    /** Teto esperado de segmentos no buffer (janela + folga + 1 em gravação + margem de arredondamento). */
    public int maxExpectedSegments(long segmentMs) {
        long covering = (windowMs + allowanceMs + segmentMs - 1) / segmentMs;
        return (int) covering + 3;
    }
}
