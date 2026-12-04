package br.app.draftplay.replay.core;

import java.util.List;

/**
 * Testes do núcleo (sem Android e sem JUnit): rode com
 *   javac -d out $(find native/replay-engine/android/src -path '*core*' -name '*.java')
 *   java -cp out br.app.draftplay.replay.core.CoreSelfTest
 * Sai com código 1 se qualquer verificação falhar.
 */
public final class CoreSelfTest {
    private static int failures = 0;
    private static int checks = 0;

    private static void check(boolean cond, String msg) {
        checks++;
        if (!cond) {
            failures++;
            System.out.println("FALHOU: " + msg);
        }
    }

    public static void main(String[] args) {
        expiraSoDepoisDaJanelaMaisFolga();
        segmentoEmGravacaoNuncaExpira();
        segmentoProtegidoNuncaEApagado();
        pinEmSegmentoInexistente();
        simulacaoDeDuasHoras();
        simulacaoComReplayProtegendoSegmentos();
        bufferedMsCalculaCobertura();
        planoDeClipeCobreAJanela();
        planoIncluiSegmentoEmGravacao();
        planoComBufferCurto();
        planoIgnoraSegmentosPosterioresAoAcionamento();
        doisAcionamentosCompartilhandoSegmentos();
        retryPolicy();
        storagePolicy();
        recuperacaoSegmentoNaoFechadoERetomada();
        recuperacaoClipeSemNadaAproveitavel();
        recuperacaoClipeJaConcluidoAntesDaQueda();
        recuperacaoCorrigePinsVazados();
        recuperacaoNuncaTocaEmClipeSalvo();
        recuperacaoArquivoSumido();
        arquivosOrfaos();
        System.out.println(checks + " verificações, " + failures + " falhas");
        if (failures > 0) System.exit(1);
    }

    private static void fechar(SegmentStore st, long id, long start, long end) {
        st.markClosed(id, end, 1000, "/x/seg.mp4");
    }

    private static void expiraSoDepoisDaJanelaMaisFolga() {
        SegmentStore st = new InMemorySegmentStore();
        RingPolicy p = new RingPolicy(60_000, 5_000);
        long a = st.insertWriting("s", "c", 1, 0, "/a");
        fechar(st, a, 0, 5_000);
        long b = st.insertWriting("s", "c", 2, 5_000, "/b");
        fechar(st, b, 5_000, 10_000);
        // agora = 70 s: limite = 70 - 60 - 5 = 5 s -> só 'a' (terminou em 5 s) expira
        List<SegmentInfo> exp = p.expired(st.listBySession("s"), 70_000);
        check(exp.size() == 1 && exp.get(0).id == a, "expira apenas o segmento que terminou antes do limite");
        // agora = 69,999 s: nada expira
        check(p.expired(st.listBySession("s"), 69_999).isEmpty(), "nada expira antes de janela+folga");
    }

    private static void segmentoEmGravacaoNuncaExpira() {
        SegmentStore st = new InMemorySegmentStore();
        RingPolicy p = new RingPolicy(60_000, 5_000);
        st.insertWriting("s", "c", 1, 0, "/a.part");
        check(p.expired(st.listBySession("s"), 10_000_000).isEmpty(), "segmento em gravação (endMs=0) nunca expira");
    }

    private static void segmentoProtegidoNuncaEApagado() {
        SegmentStore st = new InMemorySegmentStore();
        RingPolicy p = new RingPolicy(60_000, 5_000);
        long a = st.insertWriting("s", "c", 1, 0, "/a");
        fechar(st, a, 0, 5_000);
        check(st.pin(a), "pin em segmento existente retorna true");
        check(p.expired(st.listBySession("s"), 1_000_000).isEmpty(), "protegido não aparece como expirado");
        check(!st.deleteIfUnpinned(a), "deleteIfUnpinned recusa segmento protegido");
        check(st.listAll().size() == 1, "segmento protegido continua no índice");
        st.pin(a); // dois replays usando o mesmo segmento
        st.unpin(a);
        check(!st.deleteIfUnpinned(a), "com 2 pins e 1 unpin ainda está protegido");
        st.unpin(a);
        check(p.expired(st.listBySession("s"), 1_000_000).size() == 1, "sem pins volta a expirar");
        check(st.deleteIfUnpinned(a), "sem pins pode ser apagado");
        st.unpin(a); // unpin extra em segmento inexistente não pode quebrar
        check(st.listAll().isEmpty(), "índice vazio após apagar");
    }

    private static void pinEmSegmentoInexistente() {
        SegmentStore st = new InMemorySegmentStore();
        check(!st.pin(999), "pin em segmento inexistente retorna false");
    }

    /** Teste 1 e 2 da diretriz em simulação: 2 h de gravação, segmentos de 5 s, poda a cada segmento fechado. */
    private static void simulacaoDeDuasHoras() {
        SegmentStore st = new InMemorySegmentStore();
        RingPolicy p = new RingPolicy(60_000, 5_000);
        long segMs = 5_000;
        int max = p.maxExpectedSegments(segMs);
        int pico = 0;
        long totalSegs = 2 * 60 * 60 / 5; // 1440
        for (int i = 1; i <= totalSegs; i++) {
            long start = (i - 1) * segMs;
            long end = i * segMs;
            long id = st.insertWriting("s", "c", i, start, "/seg" + i + ".part");
            fechar(st, id, start, end);
            for (SegmentInfo s : p.expired(st.listBySession("s"), end)) st.deleteIfUnpinned(s.id);
            int n = st.listBySession("s").size();
            if (n > pico) pico = n;
            if (end >= 65_000) {
                check(RingPolicy.bufferedMs(st.listBySession("s")) >= 60_000,
                        "buffer cobre ao menos 60 s depois do aquecimento (i=" + i + ")");
            }
        }
        check(pico <= max, "pico de segmentos (" + pico + ") dentro do teto esperado (" + max + ")");
        int fim = st.listBySession("s").size();
        check(fim >= 12 && fim <= max, "ao final restam ~13 segmentos, restaram " + fim);
    }

    /** Teste 6 da diretriz em simulação: segmentos de um replay ficam protegidos mesmo com a poda rodando. */
    private static void simulacaoComReplayProtegendoSegmentos() {
        SegmentStore st = new InMemorySegmentStore();
        RingPolicy p = new RingPolicy(60_000, 5_000);
        long segMs = 5_000;
        long[] protegidos = new long[12];
        int k = 0;
        for (int i = 1; i <= 200; i++) {
            long start = (i - 1) * segMs;
            long end = i * segMs;
            long id = st.insertWriting("s", "c", i, start, "/seg" + i);
            fechar(st, id, start, end);
            if (i == 100) {
                // replay acionado em t = 500 s: protege os 12 segmentos mais recentes (últimos 60 s)
                List<SegmentInfo> all = st.listBySession("s");
                for (int j = all.size() - 12; j < all.size(); j++) {
                    check(st.pin(all.get(j).id), "pin do segmento " + all.get(j).index);
                    protegidos[k++] = all.get(j).id;
                }
            }
            for (SegmentInfo s : p.expired(st.listBySession("s"), end)) st.deleteIfUnpinned(s.id);
        }
        int presentes = 0;
        for (long id : protegidos) {
            for (SegmentInfo s : st.listAll()) if (s.id == id) presentes++;
        }
        check(presentes == 12, "os 12 segmentos protegidos continuam depois de 100 podas (" + presentes + ")");
        for (long id : protegidos) st.unpin(id);
        for (SegmentInfo s : p.expired(st.listBySession("s"), 200 * segMs)) st.deleteIfUnpinned(s.id);
        check(st.listAll().size() <= p.maxExpectedSegments(segMs), "após liberar os pins o buffer volta ao tamanho normal");
    }

    private static void bufferedMsCalculaCobertura() {
        SegmentStore st = new InMemorySegmentStore();
        check(RingPolicy.bufferedMs(st.listBySession("s")) == 0, "sem segmentos: 0 ms");
        long a = st.insertWriting("s", "c", 1, 1_000, "/a");
        fechar(st, a, 1_000, 6_000);
        long b = st.insertWriting("s", "c", 2, 6_000, "/b");
        fechar(st, b, 6_000, 11_000);
        st.insertWriting("s", "c", 3, 11_000, "/c.part");
        check(RingPolicy.bufferedMs(st.listBySession("s")) == 10_000, "cobertura ignora o segmento em gravação");
    }

    private static SegmentStore bufferDe5s(int n) {
        SegmentStore st = new InMemorySegmentStore();
        for (int i = 1; i <= n; i++) {
            long start = (i - 1) * 5_000L;
            long id = st.insertWriting("s", "c", i, start, "/seg" + i);
            st.markClosed(id, i * 5_000L, 1000, "/seg" + i + ".mp4");
        }
        return st;
    }

    /** Teste 3 da diretriz (lógica): clipe com os 60 s anteriores ao acionamento. */
    private static void planoDeClipeCobreAJanela() {
        SegmentStore st = bufferDe5s(40); // 0..200 s
        long t = 197_000; // acionamento em 197 s (dentro do último segmento)
        ClipPlanner.Plan p = ClipPlanner.select(st.listBySession("s"), t, 60_000);
        check(p.complete, "buffer cheio cobre a janela");
        // janela = [137 s, 197 s]; segmentos 28 (135-140) ... 40 (195-200)
        check(p.segments.get(0).index == 28, "primeiro segmento é o que contém 137 s (idx 28), veio " + p.segments.get(0).index);
        check(p.segments.get(p.segments.size() - 1).index == 40, "último segmento é o que contém o acionamento");
        check(p.startOffsetMs == 2_000, "pula 2 s dentro do 1º segmento, veio " + p.startOffsetMs);
        // soma de duração - offset - cauda depois de t = ~60 s
        long total = p.segments.size() * 5_000L - p.startOffsetMs;
        check(total >= 60_000 && total <= 66_000, "duração total entre 60 e 66 s, veio " + total);
    }

    private static void planoIncluiSegmentoEmGravacao() {
        SegmentStore st = bufferDe5s(20); // 0..100 s fechados
        st.insertWriting("s", "c", 21, 100_000, "/seg21.part"); // em gravação
        ClipPlanner.Plan p = ClipPlanner.select(st.listBySession("s"), 103_000, 60_000);
        SegmentInfo last = p.segments.get(p.segments.size() - 1);
        check(last.index == 21 && !last.isClosed(), "o segmento em gravação que contém o acionamento entra no plano");
    }

    private static void planoComBufferCurto() {
        SegmentStore st = bufferDe5s(4); // só 20 s de vídeo
        ClipPlanner.Plan p = ClipPlanner.select(st.listBySession("s"), 20_000, 60_000);
        check(!p.complete, "buffer curto: janela incompleta");
        check(p.segments.size() == 4 && p.startOffsetMs == 0, "usa tudo que existe, sem pular nada");
        check(ClipPlanner.select(new InMemorySegmentStore().listBySession("s"), 1000, 60_000).segments.isEmpty(),
                "sem segmentos: plano vazio");
    }

    private static void planoIgnoraSegmentosPosterioresAoAcionamento() {
        SegmentStore st = bufferDe5s(30); // 0..150 s
        ClipPlanner.Plan p = ClipPlanner.select(st.listBySession("s"), 100_000, 60_000);
        for (SegmentInfo s : p.segments) check(s.startMs < 100_000, "nenhum segmento começa depois do acionamento");
        check(p.segments.get(p.segments.size() - 1).index == 20, "termina no segmento que fecha em 100 s");
    }

    /** Teste 5/6 da diretriz (lógica): replays consecutivos compartilham segmentos e a proteção é por contagem. */
    private static void doisAcionamentosCompartilhandoSegmentos() {
        SegmentStore st = bufferDe5s(40);
        RingPolicy ring = new RingPolicy(60_000, 5_000);
        ClipPlanner.Plan a = ClipPlanner.select(st.listBySession("s"), 190_000, 60_000);
        ClipPlanner.Plan b = ClipPlanner.select(st.listBySession("s"), 195_000, 60_000);
        for (SegmentInfo s : a.segments) check(st.pin(s.id), "pin A");
        for (SegmentInfo s : b.segments) check(st.pin(s.id), "pin B");
        // poda muito tempo depois: nada que esteja protegido pode sair
        for (SegmentInfo s : ring.expired(st.listBySession("s"), 10_000_000)) st.deleteIfUnpinned(s.id);
        for (SegmentInfo s : a.segments) check(st.get(s.id) != null, "segmento do clipe A sobrevive à poda");
        for (SegmentInfo s : b.segments) check(st.get(s.id) != null, "segmento do clipe B sobrevive à poda");
        // clipe A termina: libera só A; segmentos em comum continuam protegidos por B
        for (SegmentInfo s : a.segments) st.unpin(s.id);
        for (SegmentInfo s : ring.expired(st.listBySession("s"), 10_000_000)) st.deleteIfUnpinned(s.id);
        for (SegmentInfo s : b.segments) check(st.get(s.id) != null, "segmentos de B continuam (compartilhados com A)");
        for (SegmentInfo s : b.segments) st.unpin(s.id);
        for (SegmentInfo s : ring.expired(st.listBySession("s"), 10_000_000)) st.deleteIfUnpinned(s.id);
        check(st.listAll().isEmpty(), "sem nenhum pin, a poda esvazia tudo que expirou");
    }

    private static void retryPolicy() {
        check(RetryPolicy.shouldRetry(1) && RetryPolicy.shouldRetry(2), "tenta de novo após a 1ª e a 2ª falha");
        check(!RetryPolicy.shouldRetry(3), "3ª falha é definitiva");
        check(RetryPolicy.backoffMs(1) == 2000 && RetryPolicy.backoffMs(2) == 4000, "espera 2 s, depois 4 s");
    }

    private static final long GB = StoragePolicy.GB;
    private static final long MB = StoragePolicy.MB;

    /** Teste 11 da diretriz (lógica): espaço. */
    private static void storagePolicy() {
        check(StoragePolicy.isValidLimitGb(2) && StoragePolicy.isValidLimitGb(5) && StoragePolicy.isValidLimitGb(10),
                "limites 2, 5 e 10 GB são válidos");
        check(!StoragePolicy.isValidLimitGb(3) && !StoragePolicy.isValidLimitGb(0), "outros limites são recusados");
        check(StoragePolicy.level(0, 2 * GB) == StoragePolicy.Level.OK, "vazio: OK");
        check(StoragePolicy.level((long) (1.79 * GB), 2 * GB) == StoragePolicy.Level.OK, "89,5%: ainda OK");
        check(StoragePolicy.level((long) (1.8 * GB), 2 * GB) == StoragePolicy.Level.NEAR, "90%: avisa");
        check(StoragePolicy.level(2 * GB, 2 * GB) == StoragePolicy.Level.FULL, "100%: cheio");
        check(StoragePolicy.level(3 * GB, 2 * GB) == StoragePolicy.Level.FULL, "acima do limite: cheio");

        StoragePolicy.Decision ok = StoragePolicy.canSave(1 * GB, 60 * MB, 2 * GB, 10 * GB);
        check(ok.allowed && ok.reason == StoragePolicy.Reason.NONE, "cabe no limite e no aparelho");
        StoragePolicy.Decision lim = StoragePolicy.canSave(2 * GB - 30 * MB, 60 * MB, 2 * GB, 10 * GB);
        check(!lim.allowed && lim.reason == StoragePolicy.Reason.LIMIT, "estoura o limite: bloqueia por LIMITE");
        StoragePolicy.Decision dev = StoragePolicy.canSave(0, 60 * MB, 2 * GB, 150 * MB);
        check(!dev.allowed && dev.reason == StoragePolicy.Reason.DEVICE, "aparelho sem espaço: bloqueia por APARELHO");
        check(StoragePolicy.canSave(0, 60 * MB, 2 * GB, 60 * MB + 12 * MB + 200 * MB).allowed, "no limite exato da folga ainda salva");
        check(StoragePolicy.deviceCritical(99 * MB) && !StoragePolicy.deviceCritical(101 * MB), "crítico abaixo de 100 MB");
        check(StoragePolicy.deviceLow(400 * MB) && !StoragePolicy.deviceLow(600 * MB), "aviso abaixo de 500 MB");
    }

    private static SegmentStore storeComSegmentos(int fechados, boolean ultimoAberto) {
        SegmentStore st = new InMemorySegmentStore();
        for (int i = 1; i <= fechados; i++) {
            long id = st.insertWriting("s", "c", i, (i - 1) * 5_000L, "/buf/seg" + i + ".mp4.part");
            st.markClosed(id, i * 5_000L, 1000, "/buf/seg" + i + ".mp4");
        }
        if (ultimoAberto) st.insertWriting("s", "c", fechados + 1, fechados * 5_000L, "/buf/seg" + (fechados + 1) + ".mp4.part");
        return st;
    }

    private static java.util.Set<String> arquivos(SegmentStore st) {
        java.util.Set<String> out = new java.util.HashSet<>();
        for (SegmentInfo s : st.listAll()) out.add(s.path);
        return out;
    }

    private static java.util.List<Long> ids(java.util.List<SegmentInfo> l, int from, int to) {
        java.util.List<Long> out = new java.util.ArrayList<>();
        for (int i = from; i <= to; i++) out.add(l.get(i - 1).id);
        return out;
    }

    /** Teste 12 da diretriz (lógica): queda no meio do clipe, com o segmento em gravação perdido. */
    private static void recuperacaoSegmentoNaoFechadoERetomada() {
        SegmentStore st = storeComSegmentos(12, true); // 13º segmento ficou aberto na queda
        java.util.List<SegmentInfo> segs = st.listAll();
        for (int i = 1; i <= 13; i++) st.pin(segs.get(i - 1).id); // clipe 1 protegia os 13
        java.util.List<RecoveryPlanner.ClipView> clips = new java.util.ArrayList<>();
        clips.add(new RecoveryPlanner.ClipView(1, ClipStatus.RUNNING, ids(segs, 1, 13), false));
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), clips, arquivos(st));
        check(p.segmentsToForceDelete.size() == 1 && p.segmentsToForceDelete.contains(segs.get(12).id),
                "só o segmento não fechado é descartado");
        check(p.clipsToResume.size() == 1 && p.clipsToResume.get(0) == 1, "o clipe é retomado, não perdido");
        check(p.clipSegmentDrops.get(1L).size() == 1, "o clipe perde só o segmento inutilizável");
        check(p.clipsToFail.isEmpty() && p.clipsToMarkDone.isEmpty(), "nenhum clipe falha");
        check(p.pinFixes.isEmpty(), "as 12 proteções dos segmentos bons continuam corretas");
    }

    private static void recuperacaoClipeSemNadaAproveitavel() {
        SegmentStore st = storeComSegmentos(0, true); // só o segmento aberto
        java.util.List<SegmentInfo> segs = st.listAll();
        st.pin(segs.get(0).id);
        java.util.List<RecoveryPlanner.ClipView> clips = new java.util.ArrayList<>();
        clips.add(new RecoveryPlanner.ClipView(7, ClipStatus.QUEUED, ids(segs, 1, 1), false));
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), clips, arquivos(st));
        check(p.clipsToFail.size() == 1 && p.clipsToFail.get(0) == 7, "clipe sem segmentos aproveitáveis falha");
        check(p.clipsToResume.isEmpty(), "e não é retomado");
    }

    private static void recuperacaoClipeJaConcluidoAntesDaQueda() {
        SegmentStore st = storeComSegmentos(5, false);
        java.util.List<SegmentInfo> segs = st.listAll();
        for (SegmentInfo s : segs) st.pin(s.id);
        java.util.List<RecoveryPlanner.ClipView> clips = new java.util.ArrayList<>();
        clips.add(new RecoveryPlanner.ClipView(3, ClipStatus.RUNNING, ids(segs, 1, 5), true));
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), clips, arquivos(st));
        check(p.clipsToMarkDone.size() == 1 && p.clipsToMarkDone.get(0) == 3, "arquivo final existe: clipe vira PRONTO");
        check(p.pinFixes.size() == 5, "e as 5 proteções são liberadas");
        for (int pc : p.pinFixes.values()) check(pc == 0, "pin corrigido para 0");
    }

    private static void recuperacaoCorrigePinsVazados() {
        SegmentStore st = storeComSegmentos(3, false);
        java.util.List<SegmentInfo> segs = st.listAll();
        st.pin(segs.get(0).id);
        st.pin(segs.get(0).id); // vazou: nenhum clipe usa
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), new java.util.ArrayList<RecoveryPlanner.ClipView>(), arquivos(st));
        check(p.pinFixes.size() == 1 && p.pinFixes.get(segs.get(0).id) == 0, "proteção vazada volta a 0");
    }

    /** Teste 9 da diretriz (lógica): clipes salvos jamais são tocados. */
    private static void recuperacaoNuncaTocaEmClipeSalvo() {
        SegmentStore st = storeComSegmentos(2, false);
        java.util.List<SegmentInfo> segs = st.listAll();
        java.util.List<RecoveryPlanner.ClipView> clips = new java.util.ArrayList<>();
        clips.add(new RecoveryPlanner.ClipView(1, ClipStatus.DONE, ids(segs, 1, 2), true));
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), clips, arquivos(st));
        check(p.clipsToMarkDone.isEmpty() && p.clipsToFail.isEmpty() && p.clipsToResume.isEmpty()
                && p.clipSegmentDrops.isEmpty(), "clipe DONE não gera nenhuma ação");
        // clipe FALHO continua protegendo o que existe
        SegmentStore st2 = storeComSegmentos(2, false);
        java.util.List<SegmentInfo> s2 = st2.listAll();
        java.util.List<RecoveryPlanner.ClipView> c2 = new java.util.ArrayList<>();
        c2.add(new RecoveryPlanner.ClipView(2, ClipStatus.FAILED, ids(s2, 1, 2), false));
        st2.pin(s2.get(0).id);
        st2.pin(s2.get(1).id);
        RecoveryPlanner.Plan p2 = RecoveryPlanner.plan(st2.listAll(), c2, arquivos(st2));
        check(p2.clipsToFail.isEmpty() && p2.pinFixes.isEmpty(), "clipe FALHO mantém suas proteções (decisão é do usuário)");
    }

    private static void recuperacaoArquivoSumido() {
        SegmentStore st = storeComSegmentos(3, false);
        java.util.List<SegmentInfo> segs = st.listAll();
        java.util.Set<String> disco = arquivos(st);
        disco.remove(segs.get(1).path); // o arquivo do 2º segmento sumiu
        RecoveryPlanner.Plan p = RecoveryPlanner.plan(st.listAll(), new java.util.ArrayList<RecoveryPlanner.ClipView>(), disco);
        check(p.segmentsToForceDelete.size() == 1 && p.segmentsToForceDelete.get(0) == segs.get(1).id,
                "segmento sem arquivo sai do índice");
    }

    /** Testes 7 e 8 da diretriz (lógica): sobras de buffer. */
    private static void arquivosOrfaos() {
        SegmentStore st = storeComSegmentos(2, false);
        java.util.Set<String> disco = arquivos(st);
        disco.add("/buf/seg99.mp4.part");
        disco.add("/buf/seg98.mp4");
        java.util.List<String> orfaos = RecoveryPlanner.orphanFiles(disco, st.listAll());
        check(orfaos.size() == 2 && orfaos.contains("/buf/seg99.mp4.part") && orfaos.contains("/buf/seg98.mp4"),
                "arquivos que o índice não conhece são sobras");
        check(RecoveryPlanner.orphanFiles(arquivos(st), st.listAll()).isEmpty(), "arquivos do índice não são sobras");
    }
}
