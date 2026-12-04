package br.app.draftplay.replay.core;

import java.util.List;

/**
 * Índice dos segmentos (quem existe, em que estado, quem está protegido).
 * Implementações: {@link InMemorySegmentStore} (testes) e SqliteSegmentStore (aparelho).
 * Todas as operações devem ser atômicas e seguras entre threads.
 */
public interface SegmentStore {

    /** Registra um segmento que acabou de começar a ser gravado. Retorna o id. */
    long insertWriting(String sessionId, String cameraId, int index, long startMs, String path);

    /** Marca o segmento como fechado (arquivo final pronto e tocável). */
    void markClosed(long id, long endMs, long sizeBytes, String finalPath);

    /** Segmentos da sessão, em ordem de índice. */
    List<SegmentInfo> listBySession(String sessionId);

    /** Um segmento pelo id, ou null se já foi descartado. */
    SegmentInfo get(long id);

    /** Todos os segmentos de todas as sessões. */
    List<SegmentInfo> listAll();

    /**
     * Protege o segmento contra exclusão (pinCount + 1).
     * Retorna false se o segmento não existe mais (já foi descartado).
     */
    boolean pin(long id);

    /** Libera uma proteção (pinCount - 1, nunca abaixo de 0). */
    void unpin(long id);

    /**
     * Remove o registro SOMENTE se pinCount == 0 (atômico: não existe janela entre
     * "conferir" e "apagar"). Retorna true se removeu. É a única porta de saída do buffer.
     */
    boolean deleteIfUnpinned(long id);

    /**
     * SÓ para a recuperação após queda: remove um segmento inutilizável (nunca fechado ou sem arquivo)
     * mesmo que esteja protegido, pois não há mais o que proteger nele.
     */
    void forceDelete(long id);

    /** SÓ para a recuperação após queda: corrige a contagem de proteção. */
    void setPinCount(long id, int count);
}
