package br.app.draftplay.replay;

/** Configuração de uma sessão de gravação. Todos os valores são validados/limitados em {@link #sanitized()}. */
public final class ReplayConfig {
    public String sessionId;
    public boolean frontCamera = false;
    public int width = 1280;
    public int height = 720;
    public int fps = 30;
    public int bitrateKbps = 4000;
    /** Duração alvo de cada segmento (a troca acontece no próximo quadro-chave). */
    public int segmentSeconds = 5;
    /** Janela do buffer circular. */
    public int windowSeconds = 60;
    /** Rotação do aparelho em graus (0, 90, 180, 270). 90 = celular deitado (paisagem). */
    public int rotation = 90;

    public ReplayConfig sanitized() {
        ReplayConfig c = new ReplayConfig();
        c.sessionId = (sessionId == null || sessionId.trim().isEmpty())
                ? "s" + System.currentTimeMillis()
                : sessionId.replaceAll("[^A-Za-z0-9_-]", "_");
        c.frontCamera = frontCamera;
        c.width = clamp(width, 320, 3840);
        c.height = clamp(height, 240, 2160);
        c.fps = clamp(fps, 15, 60);
        c.bitrateKbps = clamp(bitrateKbps, 500, 30000);
        c.segmentSeconds = clamp(segmentSeconds, 2, 10);
        c.windowSeconds = clamp(windowSeconds, 30, 180);
        int r = ((rotation % 360) + 360) % 360;
        c.rotation = (r / 90) * 90;
        return c;
    }

    private static int clamp(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }
}
