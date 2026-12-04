package br.app.draftplay.replay;

import android.Manifest;

import java.io.File;
import java.util.List;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Ponte entre o app React e o motor de replay. O vídeo NUNCA passa por aqui: o JavaScript só manda
 * comandos (iniciar/parar) e lê números de status.
 */
@CapacitorPlugin(
    name = "ReplayEngine",
    permissions = {
        @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera"),
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class ReplayEnginePlugin extends Plugin {

    /** Ao abrir o app: limpa/retoma o que um encerramento inesperado deixou para trás (fora da thread principal). */
    @Override
    public void load() {
        final ReplayEngine engine = ReplayEngine.get(getContext());
        new Thread(new Runnable() {
            @Override
            public void run() {
                engine.runRecovery();
            }
        }, "replay-recovery").start();
    }

    @PluginMethod
    public void startSession(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAliases(new String[] { "camera", "notifications" }, call, "permissionsCallback");
            return;
        }
        doStart(call);
    }

    @PermissionCallback
    private void permissionsCallback(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            call.reject("Permissão de câmera negada.", "PERMISSION_DENIED");
            return;
        }
        // A permissão de notificação é opcional: sem ela a gravação funciona, só some a notificação visível.
        doStart(call);
    }

    private void doStart(PluginCall call) {
        ReplayConfig cfg = new ReplayConfig();
        cfg.sessionId = call.getString("sessionId");
        cfg.frontCamera = "front".equals(call.getString("camera", "back"));
        cfg.width = call.getInt("width", cfg.width);
        cfg.height = call.getInt("height", cfg.height);
        cfg.fps = call.getInt("fps", cfg.fps);
        cfg.bitrateKbps = call.getInt("bitrateKbps", cfg.bitrateKbps);
        cfg.segmentSeconds = call.getInt("segmentSeconds", cfg.segmentSeconds);
        cfg.windowSeconds = call.getInt("windowSeconds", cfg.windowSeconds);
        cfg.rotation = call.getInt("rotation", cfg.rotation);

        boolean accepted = ReplayEngine.get(getContext()).requestStart(cfg);
        if (!accepted) {
            call.reject("Já existe uma sessão de gravação em andamento.", "ALREADY_RUNNING");
            return;
        }
        // O início é assíncrono: o app acompanha por getStatus() até virar RECORDING (ou ERROR).
        JSObject res = new JSObject();
        res.put("accepted", true);
        call.resolve(res);
    }

    @PluginMethod
    public void stopSession(PluginCall call) {
        ReplayEngine.get(getContext()).requestStop();
        call.resolve();
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        ReplayEngine.Status s = ReplayEngine.get(getContext()).snapshot();
        JSObject o = new JSObject();
        o.put("state", s.state.name());
        o.put("sessionId", s.sessionId);
        o.put("lastError", s.lastError);
        o.put("elapsedMs", s.elapsedMs);
        o.put("segmentsInIndex", s.segmentsInIndex);
        o.put("segmentsClosed", s.segmentsClosed);
        o.put("bufferedMs", s.bufferedMs);
        o.put("oldestAgeMs", s.oldestAgeMs);
        o.put("newestAgeMs", s.newestAgeMs);
        o.put("filesOnDisk", s.filesOnDisk);
        o.put("bytesOnDisk", s.bytesOnDisk);
        o.put("totalWritten", s.totalWritten);
        o.put("totalDeleted", s.totalDeleted);
        o.put("width", s.width);
        o.put("height", s.height);
        o.put("fps", s.fps);
        o.put("segmentSeconds", s.segmentSeconds);
        o.put("windowSeconds", s.windowSeconds);
        o.put("logPath", s.logPath);
        o.put("clipsBytes", s.clipsBytes);
        o.put("reservedBytes", s.reservedBytes);
        o.put("clipsLimitBytes", s.clipsLimitBytes);
        o.put("clipsLimitGb", s.clipsLimitGb);
        o.put("clipsCount", s.clipsCount);
        o.put("pendingClips", s.pendingClips);
        o.put("failedClips", s.failedClips);
        o.put("storageLevel", s.storageLevel);
        o.put("deviceFreeBytes", s.deviceFreeBytes);
        o.put("lowSpace", s.lowSpace);
        o.put("bufferFilesTotal", s.bufferFilesTotal);
        o.put("bufferBytesTotal", s.bufferBytesTotal);
        o.put("recoveryNote", s.recoveryNote);
        call.resolve(o);
    }

    // ───────────────────────────────────────────── replay ─────────────────────────────────────────────

    /** Aciona o replay agora: protege os últimos N s do buffer e gera o clipe em segundo plano. */
    @PluginMethod
    public void triggerReplay(PluginCall call) {
        try {
            ReplayEngine.Ticket t = ReplayEngine.get(getContext())
                .trigger(call.getString("triggerId"), call.getString("matchId"), call.getString("label"));
            JSObject res = new JSObject();
            res.put("clipId", t.clipId);
            res.put("segments", t.segments);
            res.put("complete", t.complete);
            res.put("nearLimit", t.nearLimit);
            call.resolve(res);
        } catch (ReplayEngine.ReplayException e) {
            call.reject(e.getMessage(), e.code);
        } catch (Exception e) {
            call.reject("Não foi possível acionar o replay: " + e.getMessage(), "TRIGGER_FAILED");
        }
    }

    @PluginMethod
    public void listClips(PluginCall call) {
        JSArray arr = new JSArray();
        List<ClipRecord> list = ReplayEngine.get(getContext()).listClips();
        for (ClipRecord r : list) {
            JSObject o = new JSObject();
            o.put("id", r.id);
            o.put("status", r.status.name());
            o.put("createdAtMs", r.createdWallMs);
            o.put("durationMs", r.durationMs);
            o.put("sizeBytes", r.sizeBytes);
            o.put("sessionId", r.sessionId);
            o.put("cameraId", r.cameraId);
            o.put("matchId", r.matchId);
            o.put("label", r.label);
            o.put("attempts", r.attempts);
            o.put("error", r.error);
            o.put("complete", r.complete);
            arr.put(o);
        }
        JSObject res = new JSObject();
        res.put("clips", arr);
        call.resolve(res);
    }

    @PluginMethod
    public void deleteClip(PluginCall call) {
        Long id = call.getLong("id");
        if (id == null) {
            call.reject("Informe o id do clipe.");
            return;
        }
        try {
            ReplayEngine.get(getContext()).deleteClip(id);
            call.resolve();
        } catch (ReplayEngine.ReplayException e) {
            call.reject(e.getMessage(), e.code);
        }
    }

    @PluginMethod
    public void playClip(PluginCall call) {
        File f = clipFileOrReject(call);
        if (f == null) return;
        ClipActions.play(getContext(), f);
        call.resolve();
    }

    @PluginMethod
    public void shareClip(PluginCall call) {
        File f = clipFileOrReject(call);
        if (f == null) return;
        try {
            ClipActions.share(getContext(), f, call.getString("title"));
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível compartilhar: " + e.getMessage());
        }
    }

    @PluginMethod
    public void exportClip(PluginCall call) {
        File f = clipFileOrReject(call);
        if (f == null) return;
        try {
            Long id = call.getLong("id");
            String uri = ClipActions.exportToGallery(getContext(), f, "DraftPlay_replay_" + id + ".mp4");
            JSObject res = new JSObject();
            res.put("uri", uri);
            call.resolve(res);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "Não foi possível exportar.", "EXPORT_FAILED");
        }
    }

    private File clipFileOrReject(PluginCall call) {
        Long id = call.getLong("id");
        if (id == null) {
            call.reject("Informe o id do clipe.");
            return null;
        }
        File f = ReplayEngine.get(getContext()).clipFile(id);
        if (f == null) call.reject("O clipe não está pronto ou não existe mais.", "CLIP_NOT_READY");
        return f;
    }

    // ───────────────────────────────────────── armazenamento ─────────────────────────────────────────

    /** Limite de armazenamento dos clipes: 2, 5 ou 10 GB. Mudar o limite nunca apaga clipe. */
    @PluginMethod
    public void setClipsLimit(PluginCall call) {
        Integer gb = call.getInt("gb");
        if (gb == null || !ReplayEngine.get(getContext()).setClipsLimitGb(gb)) {
            call.reject("Escolha 2, 5 ou 10 GB.", "INVALID_LIMIT");
            return;
        }
        call.resolve();
    }

    /** "Tentar de novo" para um replay que falhou (depois de liberar espaço, por exemplo). */
    @PluginMethod
    public void retryClip(PluginCall call) {
        Long id = call.getLong("id");
        if (id == null) {
            call.reject("Informe o id do clipe.");
            return;
        }
        try {
            ReplayEngine.get(getContext()).retryClip(id);
            call.resolve();
        } catch (ReplayEngine.ReplayException e) {
            call.reject(e.getMessage(), e.code);
        }
    }
}
