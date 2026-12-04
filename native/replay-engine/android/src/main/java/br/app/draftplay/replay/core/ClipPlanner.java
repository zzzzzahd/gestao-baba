package br.app.draftplay.replay.core;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * Escolhe quais segmentos formam o clipe de um acionamento: os que se sobrepõem a [t - janela, t].
 * Inclui o segmento que ainda está sendo gravado no instante do acionamento (ele fecha logo em seguida).
 */
public final class ClipPlanner {

    public static final class Plan {
        /** Segmentos em ordem cronológica. */
        public final List<SegmentInfo> segments;
        /** Quanto pular (ms) dentro do 1º segmento para começar perto de t - janela. */
        public final long startOffsetMs;
        /** true se o buffer cobre a janela inteira (o 1º segmento começa em ou antes de t - janela). */
        public final boolean complete;

        Plan(List<SegmentInfo> segments, long startOffsetMs, boolean complete) {
            this.segments = segments;
            this.startOffsetMs = startOffsetMs;
            this.complete = complete;
        }
    }

    private ClipPlanner() {
    }

    public static Plan select(List<SegmentInfo> all, long triggerMs, long windowMs) {
        long wantedStart = triggerMs - windowMs;
        List<SegmentInfo> picked = new ArrayList<>();
        for (SegmentInfo s : all) {
            boolean startsBeforeTrigger = s.startMs < triggerMs;
            boolean endsAfterWindowStart = !s.isClosed() || s.endMs > wantedStart;
            if (startsBeforeTrigger && endsAfterWindowStart) picked.add(s);
        }
        Collections.sort(picked, new Comparator<SegmentInfo>() {
            @Override
            public int compare(SegmentInfo a, SegmentInfo b) {
                return Integer.compare(a.index, b.index);
            }
        });
        if (picked.isEmpty()) return new Plan(picked, 0, false);
        long first = picked.get(0).startMs;
        long offset = Math.max(0, wantedStart - first);
        return new Plan(picked, offset, first <= wantedStart);
    }
}
