package br.app.draftplay.replay.core;

/** Quantas vezes tentar gerar um clipe e quanto esperar entre as tentativas. */
public final class RetryPolicy {
    public static final int MAX_ATTEMPTS = 3;

    private RetryPolicy() {
    }

    /** attempts = quantas tentativas JÁ foram feitas (incluindo a que acabou de falhar). */
    public static boolean shouldRetry(int attempts) {
        return attempts < MAX_ATTEMPTS;
    }

    /** Espera antes da próxima tentativa: 2 s, 4 s... */
    public static long backoffMs(int attempts) {
        return 2000L * (1L << Math.max(0, attempts - 1));
    }
}
