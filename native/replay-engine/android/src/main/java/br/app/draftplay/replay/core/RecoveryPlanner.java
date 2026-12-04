package br.app.draftplay.replay.core;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Decide o que fazer ao abrir o app depois de um encerramento inesperado (queda, bateria, force-stop).
 * Lógica pura: o Android só executa o plano. Regras (diretriz, seções 4 e 8):
 *  - segmento que não chegou a ser fechado (".part") é inutilizável: sai do índice e do clipe;
 *  - clipe interrompido é RETOMADO com os segmentos que sobraram (marcado como mais curto);
 *  - clipe sem nada aproveitável vira FALHA (não há mais o que proteger);
 *  - clipe cujo arquivo final já existe foi concluído antes da queda: vira PRONTO;
 *  - proteções (pin_count) são recalculadas a partir dos clipes que ainda precisam dos segmentos;
 *  - clipes salvos (DONE) nunca são tocados.
 */
public final class RecoveryPlanner {

    /** Visão mínima de um clipe para o plano. */
    public static final class ClipView {
        public final long id;
        public final ClipStatus status;
        public final List<Long> segmentIds;
        /** O arquivo final (clip_N.mp4) já existe em disco. */
        public final boolean finalFileExists;

        public ClipView(long id, ClipStatus status, List<Long> segmentIds, boolean finalFileExists) {
            this.id = id;
            this.status = status;
            this.segmentIds = segmentIds;
            this.finalFileExists = finalFileExists;
        }
    }

    public static final class Plan {
        /** Segmentos inutilizáveis: removidos do índice mesmo se protegidos (e seus arquivos apagados). */
        public final List<Long> segmentsToForceDelete = new ArrayList<>();
        /** clipe -> segmentos perdidos que saem da lista dele (o clipe passa a ser "mais curto"). */
        public final Map<Long, List<Long>> clipSegmentDrops = new LinkedHashMap<>();
        /** Clipes a retomar (voltam para a fila). */
        public final List<Long> clipsToResume = new ArrayList<>();
        /** Clipes sem nenhum segmento aproveitável. */
        public final List<Long> clipsToFail = new ArrayList<>();
        /** Clipes cujo arquivo final já existia: concluir. */
        public final List<Long> clipsToMarkDone = new ArrayList<>();
        /** segmento -> pin_count correto (só os que mudam). */
        public final Map<Long, Integer> pinFixes = new LinkedHashMap<>();

        public boolean isEmpty() {
            return segmentsToForceDelete.isEmpty() && clipSegmentDrops.isEmpty() && clipsToResume.isEmpty()
                    && clipsToFail.isEmpty() && clipsToMarkDone.isEmpty() && pinFixes.isEmpty();
        }
    }

    private RecoveryPlanner() {
    }

    /**
     * @param segments    todos os segmentos do índice (nenhuma sessão está ativa)
     * @param clips       todos os clipes
     * @param filesOnDisk caminhos absolutos dos arquivos que existem em buffer/
     */
    public static Plan plan(List<SegmentInfo> segments, List<ClipView> clips, Set<String> filesOnDisk) {
        Plan plan = new Plan();

        // 1) segmentos inutilizáveis: sem fechamento ou com o arquivo sumido
        Set<Long> lost = new HashSet<>();
        for (SegmentInfo s : segments) {
            if (!s.isClosed() || !filesOnDisk.contains(s.path)) {
                lost.add(s.id);
                plan.segmentsToForceDelete.add(s.id);
            }
        }

        // 2) cada clipe ainda não concluído
        Map<Long, Integer> wanted = new HashMap<>(); // segmento -> pins que os clipes vivos exigem
        for (ClipView c : clips) {
            if (c.status == ClipStatus.DONE) continue;

            if (c.status != ClipStatus.FAILED && c.finalFileExists) {
                plan.clipsToMarkDone.add(c.id); // terminou antes da queda: não protege mais nada
                continue;
            }

            List<Long> remaining = new ArrayList<>();
            List<Long> dropped = new ArrayList<>();
            for (long sid : c.segmentIds) {
                if (lost.contains(sid)) dropped.add(sid);
                else remaining.add(sid);
            }
            if (!dropped.isEmpty()) plan.clipSegmentDrops.put(c.id, dropped);

            if (c.status == ClipStatus.FAILED) {
                // já era falha definitiva: continua protegendo o que ainda existe (decisão é do usuário)
                for (long sid : remaining) wanted.merge(sid, 1, Integer::sum);
                continue;
            }
            if (remaining.isEmpty()) {
                plan.clipsToFail.add(c.id);
            } else {
                plan.clipsToResume.add(c.id);
                for (long sid : remaining) wanted.merge(sid, 1, Integer::sum);
            }
        }

        // 3) proteções corretas para o que sobra no índice
        for (SegmentInfo s : segments) {
            if (lost.contains(s.id)) continue;
            int want = wanted.containsKey(s.id) ? wanted.get(s.id) : 0;
            if (s.pinCount != want) plan.pinFixes.put(s.id, want);
        }
        return plan;
    }

    /** Arquivos em buffer/ que nenhum segmento do índice conhece (restos de queda). */
    public static List<String> orphanFiles(Set<String> filesOnDisk, Collection<SegmentInfo> keep) {
        Set<String> known = new HashSet<>();
        for (SegmentInfo s : keep) known.add(s.path);
        List<String> out = new ArrayList<>();
        for (String f : filesOnDisk) if (!known.contains(f)) out.add(f);
        return out;
    }
}
