package br.app.draftplay.replay;

import android.content.Context;
import android.content.SharedPreferences;

import br.app.draftplay.replay.core.StoragePolicy;

/** Configurações do módulo guardadas no próprio aparelho. */
final class ReplaySettings {
    private static final String PREFS = "draftplay_replay";
    private static final String KEY_LIMIT_GB = "clips_limit_gb";

    private final SharedPreferences prefs;

    ReplaySettings(Context context) {
        this.prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    int limitGb() {
        int gb = prefs.getInt(KEY_LIMIT_GB, StoragePolicy.DEFAULT_LIMIT_GB);
        return StoragePolicy.isValidLimitGb(gb) ? gb : StoragePolicy.DEFAULT_LIMIT_GB;
    }

    long limitBytes() {
        return limitGb() * StoragePolicy.GB;
    }

    /** @return false se o valor não é uma das opções permitidas (2, 5 ou 10 GB). */
    boolean setLimitGb(int gb) {
        if (!StoragePolicy.isValidLimitGb(gb)) return false;
        prefs.edit().putInt(KEY_LIMIT_GB, gb).apply();
        return true;
    }
}
