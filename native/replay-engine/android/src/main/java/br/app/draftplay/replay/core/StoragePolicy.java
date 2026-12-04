package br.app.draftplay.replay.core;

/**
 * Regras de espaço para os CLIPES salvos (diretriz, seção 5):
 *  - limite configurável (2, 5 ou 10 GB);
 *  - aviso quando estiver perto do limite;
 *  - impede salvar novo clipe quando não houver espaço, com motivo claro;
 *  - NUNCA exclui clipe salvo para liberar espaço (nenhuma função aqui apaga nada).
 */
public final class StoragePolicy {
    public static final long GB = 1024L * 1024L * 1024L;
    public static final long MB = 1024L * 1024L;
    /** Opções de limite oferecidas ao usuário (em GB). */
    public static final int[] LIMIT_OPTIONS_GB = {2, 5, 10};
    public static final int DEFAULT_LIMIT_GB = 2;
    /** A partir de 90% do limite o app avisa. */
    public static final double NEAR_FRACTION = 0.90;
    /** Folga que o aparelho precisa manter livre além do clipe (o buffer continua gravando). */
    public static final long DEVICE_RESERVE_BYTES = 200 * MB;
    /** Abaixo disso o aparelho está em situação crítica: a gravação é parada com aviso. */
    public static final long DEVICE_CRITICAL_BYTES = 100 * MB;
    /** Abaixo disso o app avisa que o espaço do aparelho está acabando. */
    public static final long DEVICE_WARNING_BYTES = 500 * MB;

    public enum Level { OK, NEAR, FULL }

    public enum Reason { NONE, LIMIT, DEVICE }

    public static final class Decision {
        public final boolean allowed;
        public final Reason reason;

        Decision(boolean allowed, Reason reason) {
            this.allowed = allowed;
            this.reason = reason;
        }
    }

    private StoragePolicy() {
    }

    public static boolean isValidLimitGb(int gb) {
        for (int o : LIMIT_OPTIONS_GB) if (o == gb) return true;
        return false;
    }

    /** Estado de ocupação. usedBytes = clipes prontos + reserva dos que ainda estão sendo gerados. */
    public static Level level(long usedBytes, long limitBytes) {
        if (limitBytes <= 0) return Level.FULL;
        if (usedBytes >= limitBytes) return Level.FULL;
        if (usedBytes >= (long) (limitBytes * NEAR_FRACTION)) return Level.NEAR;
        return Level.OK;
    }

    /** Dá para salvar um clipe estimado em estBytes? */
    public static Decision canSave(long usedBytes, long estBytes, long limitBytes, long deviceFreeBytes) {
        if (usedBytes + estBytes > limitBytes) return new Decision(false, Reason.LIMIT);
        long needFree = estBytes + estBytes / 5 + DEVICE_RESERVE_BYTES;
        if (deviceFreeBytes < needFree) return new Decision(false, Reason.DEVICE);
        return new Decision(true, Reason.NONE);
    }

    public static boolean deviceCritical(long deviceFreeBytes) {
        return deviceFreeBytes < DEVICE_CRITICAL_BYTES;
    }

    public static boolean deviceLow(long deviceFreeBytes) {
        return deviceFreeBytes < DEVICE_WARNING_BYTES;
    }
}
