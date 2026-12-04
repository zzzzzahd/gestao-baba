package br.app.draftplay.replay.core;

/**
 * Um segmento de vídeo (arquivo MP4 de ~5 s) do buffer circular.
 * Classe imutável e sem dependência do Android, para poder ser testada na JVM.
 */
public final class SegmentInfo {
    public final long id;
    public final String sessionId;
    public final String cameraId;
    public final int index;
    /** Instante em que o segmento começou (relógio monotônico do aparelho, ms). */
    public final long startMs;
    /** Instante em que foi fechado; 0 enquanto o segmento ainda está sendo gravado. */
    public final long endMs;
    public final String path;
    public final long sizeBytes;
    /** Quantos processos (clipes de replay) estão usando este segmento. Com pinCount &gt; 0 ele NUNCA é apagado. */
    public final int pinCount;

    public SegmentInfo(long id, String sessionId, String cameraId, int index, long startMs,
                       long endMs, String path, long sizeBytes, int pinCount) {
        this.id = id;
        this.sessionId = sessionId;
        this.cameraId = cameraId;
        this.index = index;
        this.startMs = startMs;
        this.endMs = endMs;
        this.path = path;
        this.sizeBytes = sizeBytes;
        this.pinCount = pinCount;
    }

    public boolean isClosed() {
        return endMs > 0;
    }

    public boolean isPinned() {
        return pinCount > 0;
    }

    public SegmentInfo closed(long newEndMs, long newSizeBytes, String newPath) {
        return new SegmentInfo(id, sessionId, cameraId, index, startMs, newEndMs, newPath, newSizeBytes, pinCount);
    }

    public SegmentInfo withPinCount(int newPinCount) {
        return new SegmentInfo(id, sessionId, cameraId, index, startMs, endMs, path, sizeBytes, newPinCount);
    }
}
