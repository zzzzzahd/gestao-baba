package br.app.draftplay.replay;

import android.content.Context;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

/**
 * Banco local do módulo (segmentos do buffer + clipes). Fica no armazenamento interno do app,
 * em modo WAL (sobrevive a encerramentos bruscos). Nada aqui sai do aparelho.
 */
final class ReplayDatabase extends SQLiteOpenHelper {
    private static final String DB_NAME = "replay_index.db";
    private static final int DB_VERSION = 3;

    ReplayDatabase(Context context) {
        super(context, DB_NAME, null, DB_VERSION);
        setWriteAheadLoggingEnabled(true);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        createSegments(db);
        createClips(db);
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        if (oldVersion < 2) {
            createClips(db); // v1 (Sprint 1) só tinha os segmentos; createClips já traz est_bytes
        } else if (oldVersion < 3) {
            db.execSQL("ALTER TABLE clips ADD COLUMN est_bytes INTEGER NOT NULL DEFAULT 0");
        }
    }

    private static void createSegments(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE segments ("
                + "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + "session_id TEXT NOT NULL,"
                + "camera_id TEXT NOT NULL,"
                + "idx INTEGER NOT NULL,"
                + "start_ms INTEGER NOT NULL,"
                + "end_ms INTEGER NOT NULL DEFAULT 0,"
                + "path TEXT NOT NULL,"
                + "size_bytes INTEGER NOT NULL DEFAULT 0,"
                + "pin_count INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE INDEX idx_segments_session ON segments (session_id, idx)");
    }

    private static void createClips(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE clips ("
                + "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + "session_id TEXT NOT NULL,"
                + "camera_id TEXT NOT NULL,"
                + "trigger_id TEXT,"
                + "match_id TEXT,"
                + "label TEXT,"
                + "trigger_ms INTEGER NOT NULL,"
                + "created_wall_ms INTEGER NOT NULL,"
                + "status TEXT NOT NULL,"
                + "duration_ms INTEGER NOT NULL DEFAULT 0,"
                + "size_bytes INTEGER NOT NULL DEFAULT 0,"
                + "path TEXT,"
                + "attempts INTEGER NOT NULL DEFAULT 0,"
                + "error TEXT,"
                + "orientation_hint INTEGER NOT NULL DEFAULT 0,"
                + "start_offset_ms INTEGER NOT NULL DEFAULT 0,"
                + "complete INTEGER NOT NULL DEFAULT 1,"
                + "fps INTEGER NOT NULL DEFAULT 30,"
                + "est_bytes INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE TABLE clip_segments ("
                + "clip_id INTEGER NOT NULL,"
                + "segment_id INTEGER NOT NULL,"
                + "position INTEGER NOT NULL,"
                + "PRIMARY KEY (clip_id, position))");
    }
}
