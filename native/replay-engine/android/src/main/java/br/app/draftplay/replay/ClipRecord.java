package br.app.draftplay.replay;

import br.app.draftplay.replay.core.ClipStatus;

/** Um clipe de replay (linha da tabela "clips"). */
final class ClipRecord {
    long id;
    String sessionId;
    String cameraId;
    String triggerId;
    String matchId;
    String label;
    /** Instante do acionamento no relógio monotônico do aparelho (ms). */
    long triggerMs;
    /** Quando foi acionado, em hora de parede (ms desde 1970) — para mostrar ao usuário. */
    long createdWallMs;
    ClipStatus status = ClipStatus.QUEUED;
    long durationMs;
    long sizeBytes;
    String path;
    int attempts;
    String error;
    int orientationHint;
    long startOffsetMs;
    boolean complete = true;
    int fps = 30;
    /** Tamanho estimado na hora do acionamento (reserva de espaço enquanto o clipe é gerado). */
    long estBytes;
}
