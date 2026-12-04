package br.app.draftplay.replay;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import java.util.ArrayList;
import java.util.List;

import br.app.draftplay.replay.core.SegmentInfo;
import br.app.draftplay.replay.core.SegmentStore;

/**
 * Índice dos segmentos do buffer (tabela "segments" do banco local do módulo).
 */
final class SqliteSegmentStore implements SegmentStore {
    private static final String TABLE = "segments";
    private final ReplayDatabase helper;

    SqliteSegmentStore(ReplayDatabase helper) {
        this.helper = helper;
    }

    private SQLiteDatabase getWritableDatabase() {
        return helper.getWritableDatabase();
    }

    private SQLiteDatabase getReadableDatabase() {
        return helper.getReadableDatabase();
    }

    @Override
    public synchronized long insertWriting(String sessionId, String cameraId, int index, long startMs, String path) {
        ContentValues v = new ContentValues();
        v.put("session_id", sessionId);
        v.put("camera_id", cameraId);
        v.put("idx", index);
        v.put("start_ms", startMs);
        v.put("end_ms", 0);
        v.put("path", path);
        v.put("size_bytes", 0);
        v.put("pin_count", 0);
        return getWritableDatabase().insertOrThrow(TABLE, null, v);
    }

    @Override
    public synchronized void markClosed(long id, long endMs, long sizeBytes, String finalPath) {
        ContentValues v = new ContentValues();
        v.put("end_ms", endMs);
        v.put("size_bytes", sizeBytes);
        v.put("path", finalPath);
        getWritableDatabase().update(TABLE, v, "id = ?", new String[]{String.valueOf(id)});
    }

    @Override
    public synchronized List<SegmentInfo> listBySession(String sessionId) {
        return query("session_id = ?", new String[]{sessionId});
    }

    @Override
    public synchronized SegmentInfo get(long id) {
        List<SegmentInfo> r = query("id = ?", new String[]{String.valueOf(id)});
        return r.isEmpty() ? null : r.get(0);
    }

    @Override
    public synchronized List<SegmentInfo> listAll() {
        return query(null, null);
    }

    @Override
    public synchronized boolean pin(long id) {
        getWritableDatabase().execSQL("UPDATE " + TABLE + " SET pin_count = pin_count + 1 WHERE id = ?",
                new Object[]{id});
        return exists(id);
    }

    @Override
    public synchronized void unpin(long id) {
        getWritableDatabase().execSQL(
                "UPDATE " + TABLE + " SET pin_count = MAX(pin_count - 1, 0) WHERE id = ?", new Object[]{id});
    }

    @Override
    public synchronized boolean deleteIfUnpinned(long id) {
        // Uma única instrução SQL: não há intervalo entre "conferir o pin" e "apagar".
        return getWritableDatabase().delete(TABLE, "id = ? AND pin_count = 0", new String[]{String.valueOf(id)}) > 0;
    }

    @Override
    public synchronized void forceDelete(long id) {
        getWritableDatabase().delete(TABLE, "id = ?", new String[]{String.valueOf(id)});
    }

    @Override
    public synchronized void setPinCount(long id, int count) {
        getWritableDatabase().execSQL("UPDATE " + TABLE + " SET pin_count = ? WHERE id = ?",
                new Object[]{Math.max(0, count), id});
    }

    private boolean exists(long id) {
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT 1 FROM " + TABLE + " WHERE id = ?", new String[]{String.valueOf(id)})) {
            return c.moveToFirst();
        }
    }

    private List<SegmentInfo> query(String where, String[] args) {
        List<SegmentInfo> out = new ArrayList<>();
        try (Cursor c = getReadableDatabase().query(TABLE,
                new String[]{"id", "session_id", "camera_id", "idx", "start_ms", "end_ms", "path", "size_bytes", "pin_count"},
                where, args, null, null, "session_id ASC, idx ASC")) {
            while (c.moveToNext()) {
                out.add(new SegmentInfo(c.getLong(0), c.getString(1), c.getString(2), c.getInt(3),
                        c.getLong(4), c.getLong(5), c.getString(6), c.getLong(7), c.getInt(8)));
            }
        }
        return out;
    }
}
