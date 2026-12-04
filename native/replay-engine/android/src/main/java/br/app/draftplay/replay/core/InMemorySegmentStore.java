package br.app.draftplay.replay.core;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Implementação em memória do índice. Usada nos testes na JVM (sem Android). */
public final class InMemorySegmentStore implements SegmentStore {
    private final Map<Long, SegmentInfo> rows = new LinkedHashMap<>();
    private long nextId = 1;

    @Override
    public synchronized long insertWriting(String sessionId, String cameraId, int index, long startMs, String path) {
        long id = nextId++;
        rows.put(id, new SegmentInfo(id, sessionId, cameraId, index, startMs, 0, path, 0, 0));
        return id;
    }

    @Override
    public synchronized void markClosed(long id, long endMs, long sizeBytes, String finalPath) {
        SegmentInfo s = rows.get(id);
        if (s != null) rows.put(id, s.closed(endMs, sizeBytes, finalPath));
    }

    @Override
    public synchronized List<SegmentInfo> listBySession(String sessionId) {
        List<SegmentInfo> out = new ArrayList<>();
        for (SegmentInfo s : rows.values()) {
            if (s.sessionId.equals(sessionId)) out.add(s);
        }
        return out;
    }

    @Override
    public synchronized SegmentInfo get(long id) {
        return rows.get(id);
    }

    @Override
    public synchronized List<SegmentInfo> listAll() {
        return new ArrayList<>(rows.values());
    }

    @Override
    public synchronized boolean pin(long id) {
        SegmentInfo s = rows.get(id);
        if (s == null) return false;
        rows.put(id, s.withPinCount(s.pinCount + 1));
        return true;
    }

    @Override
    public synchronized void unpin(long id) {
        SegmentInfo s = rows.get(id);
        if (s != null && s.pinCount > 0) rows.put(id, s.withPinCount(s.pinCount - 1));
    }

    @Override
    public synchronized boolean deleteIfUnpinned(long id) {
        SegmentInfo s = rows.get(id);
        if (s == null || s.pinCount > 0) return false;
        rows.remove(id);
        return true;
    }

    @Override
    public synchronized void forceDelete(long id) {
        rows.remove(id);
    }

    @Override
    public synchronized void setPinCount(long id, int count) {
        SegmentInfo s = rows.get(id);
        if (s != null) rows.put(id, s.withPinCount(Math.max(0, count)));
    }
}
