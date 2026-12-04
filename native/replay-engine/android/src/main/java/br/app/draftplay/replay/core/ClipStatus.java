package br.app.draftplay.replay.core;

/** Estados de um clipe de replay. */
public enum ClipStatus {
    /** Acionado; segmentos protegidos; aguardando (ou em nova tentativa). */
    QUEUED,
    /** Sendo gerado agora. */
    RUNNING,
    /** Arquivo pronto e independente do buffer. */
    DONE,
    /** Falha definitiva. Os segmentos continuam PROTEGIDOS até o usuário decidir (diretriz, seção 8). */
    FAILED
}
