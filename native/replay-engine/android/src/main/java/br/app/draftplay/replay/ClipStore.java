package br.app.draftplay.replay;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import java.util.ArrayList;
import java.util.List;

import br.app.draftplay.replay.core.ClipStatus;

/** Tabela "clips" + "clip_segments" do banco local. */
final class ClipStore {
    private static final String[] COLS = {
            "id", "session_id", "camera_id", "trigger_id", "match_id", "label", "trigger_ms", "created_wall_ms",
            "status", "duration_ms", "size_bytes", "path", "attempts", "error", "orientation_hint",
            "start_offset_ms", "complete", "fps", "est_bytes"};

    private final ReplayDatabase helper;

    ClipStore(ReplayDatabase helper) {
        this.helper = helper;
    }

    /** Cria o clipe e a lista ordenada de segmentos que ele usa, numa única transação. */
    long insert(ClipRecord r, List<Long> segmentIds) {
        SQLiteDatabase db = helper.getWritableDatabase();
        db.beginTransaction();
        try {
            ContentValues v = new ContentValues();
            v.put("session_id", r.sessionId);
            v.put("camera_id", r.cameraId);
            v.put("trigger_id", r.triggerId);
            v.put("match_id", r.matchId);
            v.put("label", r.label);
            v.put("trigger_ms", r.triggerMs);
            v.put("created_wall_ms", r.createdWallMs);
            v.put("status", r.status.name());
            v.put("attempts", 0);
            v.put("orientation_hint", r.orientationHint);
            v.put("start_offset_ms", r.startOffsetMs);
            v.put("complete", r.complete ? 1 : 0);
            v.put("fps", r.fps);
            v.put("est_bytes", r.estBytes);
            long id = db.insertOrThrow("clips", null, v);
            for (int i = 0; i < segmentIds.size(); i++) {
                ContentValues cs = new ContentValues();
                cs.put("clip_id", id);
                cs.put("segment_id", segmentIds.get(i));
                cs.put("position", i);
                db.insertOrThrow("clip_segments", null, cs);
            }
            db.setTransactionSuccessful();
            return id;
        } finally {
            db.endTransaction();
        }
    }

    ClipRecord get(long id) {
        List<ClipRecord> l = query("id = ?", new String[]{String.valueOf(id)}, null);
        return l.isEmpty() ? null : l.get(0);
    }

    List<ClipRecord> listAll() {
        return query(null, null, "id DESC");
    }

    List<Long> segmentIds(long clipId) {
        List<Long> out = new ArrayList<>();
        try (Cursor c = helper.getReadableDatabase().query("clip_segments", new String[]{"segment_id"},
                "clip_id = ?", new String[]{String.valueOf(clipId)}, null, null, "position ASC")) {
            while (c.moveToNext()) out.add(c.getLong(0));
        }
        return out;
    }

    void setRunning(long id, int attempts) {
        ContentValues v = new ContentValues();
        v.put("status", ClipStatus.RUNNING.name());
        v.put("attempts", attempts);
        v.putNull("error");
        update(id, v);
    }

    void setStatus(long id, ClipStatus status, String error) {
        ContentValues v = new ContentValues();
        v.put("status", status.name());
        if (error == null) v.putNull("error");
        else v.put("error", error);
        update(id, v);
    }

    void markDone(long id, long durationMs, long sizeBytes, String path) {
        ContentValues v = new ContentValues();
        v.put("status", ClipStatus.DONE.name());
        v.put("duration_ms", durationMs);
        v.put("size_bytes", sizeBytes);
        v.put("path", path);
        v.putNull("error");
        update(id, v);
    }

    void delete(long id) {
        SQLiteDatabase db = helper.getWritableDatabase();
        db.beginTransaction();
        try {
            db.delete("clip_segments", "clip_id = ?", new String[]{String.valueOf(id)});
            db.delete("clips", "id = ?", new String[]{String.valueOf(id)});
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    /** Soma do tamanho dos clipes prontos (o que já ocupa o limite de armazenamento). */
    long sumDoneBytes() {
        return scalar("SELECT COALESCE(SUM(size_bytes),0) FROM clips WHERE status = 'DONE'");
    }

    /** Reserva de espaço dos clipes ainda em geração (estimativa do acionamento). */
    long sumPendingEstimate() {
        return scalar("SELECT COALESCE(SUM(est_bytes),0) FROM clips WHERE status IN ('QUEUED','RUNNING')");
    }

    int count(ClipStatus status) {
        return (int) scalar("SELECT COUNT(*) FROM clips WHERE status = '" + status.name() + "'");
    }

    private long scalar(String sql) {
        try (Cursor c = helper.getReadableDatabase().rawQuery(sql, null)) {
            return c.moveToFirst() ? c.getLong(0) : 0;
        }
    }

    /** Tira um segmento perdido da lista do clipe (recuperação após queda). */
    void dropSegment(long clipId, long segmentId) {
        helper.getWritableDatabase().delete("clip_segments", "clip_id = ? AND segment_id = ?",
                new String[]{String.valueOf(clipId), String.valueOf(segmentId)});
    }

    void setComplete(long id, boolean complete) {
        ContentValues v = new ContentValues();
        v.put("complete", complete ? 1 : 0);
        update(id, v);
    }

    /** Volta um clipe para a fila com as tentativas zeradas ("tentar de novo"). */
    void resetForRetry(long id) {
        ContentValues v = new ContentValues();
        v.put("status", ClipStatus.QUEUED.name());
        v.put("attempts", 0);
        v.putNull("error");
        update(id, v);
    }

    private void update(long id, ContentValues v) {
        helper.getWritableDatabase().update("clips", v, "id = ?", new String[]{String.valueOf(id)});
    }

    private List<ClipRecord> query(String where, String[] args, String order) {
        List<ClipRecord> out = new ArrayList<>();
        try (Cursor c = helper.getReadableDatabase().query("clips", COLS, where, args, null, null, order)) {
            while (c.moveToNext()) {
                ClipRecord r = new ClipRecord();
                r.id = c.getLong(0);
                r.sessionId = c.getString(1);
                r.cameraId = c.getString(2);
                r.triggerId = c.getString(3);
                r.matchId = c.getString(4);
                r.label = c.getString(5);
                r.triggerMs = c.getLong(6);
                r.createdWallMs = c.getLong(7);
                r.status = ClipStatus.valueOf(c.getString(8));
                r.durationMs = c.getLong(9);
                r.sizeBytes = c.getLong(10);
                r.path = c.getString(11);
                r.attempts = c.getInt(12);
                r.error = c.getString(13);
                r.orientationHint = c.getInt(14);
                r.startOffsetMs = c.getLong(15);
                r.complete = c.getInt(16) != 0;
                r.fps = c.getInt(17);
                r.estBytes = c.getLong(18);
                out.add(r);
            }
        }
        return out;
    }
}
