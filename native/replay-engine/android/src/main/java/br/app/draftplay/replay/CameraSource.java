package br.app.draftplay.replay;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Log;
import android.util.Range;
import android.util.Size;
import android.view.Surface;

import java.util.Collections;

/**
 * Câmera do próprio celular via Camera2, desenhando direto na Surface do codificador.
 * (Camera2 e não CameraX porque no futuro a mesma sessão precisa alimentar o codificador e uma
 * pré-visualização ao mesmo tempo; o CameraX não permite isso sem APIs internas.)
 */
final class CameraSource {
    private static final String TAG = "ReplayCameraSource";

    interface ErrorListener {
        void onCameraError(String message, Throwable cause);
    }

    /** Resultado da escolha de câmera/tamanho. */
    static final class Choice {
        String cameraId;
        int width;
        int height;
        int sensorOrientation;
        Range<Integer> fpsRange; // pode ser null
    }

    private final Context context;
    private HandlerThread thread;
    private Handler handler;
    private CameraDevice device;
    private CameraCaptureSession session;
    private volatile boolean closed = false;

    CameraSource(Context context) {
        this.context = context.getApplicationContext();
    }

    /** Escolhe a câmera e o tamanho de vídeo mais próximo do pedido (sem ultrapassá-lo em área). */
    static Choice choose(Context context, ReplayConfig cfg) throws CameraAccessException {
        CameraManager cm = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
        int wantFacing = cfg.frontCamera ? CameraCharacteristics.LENS_FACING_FRONT : CameraCharacteristics.LENS_FACING_BACK;

        String chosenId = null;
        CameraCharacteristics chosenChars = null;
        for (String id : cm.getCameraIdList()) {
            CameraCharacteristics c = cm.getCameraCharacteristics(id);
            Integer facing = c.get(CameraCharacteristics.LENS_FACING);
            if (facing == null || facing != wantFacing) continue;
            int[] caps = c.get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES);
            boolean compat = false;
            if (caps != null) {
                for (int cap : caps) {
                    if (cap == CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_BACKWARD_COMPATIBLE) compat = true;
                }
            }
            if (!compat) continue;
            chosenId = id;
            chosenChars = c;
            break;
        }
        if (chosenId == null) throw new CameraAccessException(CameraAccessException.CAMERA_ERROR, "Nenhuma câmera " + (cfg.frontCamera ? "frontal" : "traseira") + " disponível");

        StreamConfigurationMap map = chosenChars.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
        if (map == null) throw new CameraAccessException(CameraAccessException.CAMERA_ERROR, "Câmera sem lista de resoluções");
        Size[] sizes = map.getOutputSizes(MediaRecorder.class);
        if (sizes == null || sizes.length == 0) throw new CameraAccessException(CameraAccessException.CAMERA_ERROR, "Câmera sem resoluções de vídeo");

        double wantAspect = (double) cfg.width / cfg.height;
        long wantArea = (long) cfg.width * cfg.height;
        Size best = null;
        for (Size s : sizes) {
            long area = (long) s.getWidth() * s.getHeight();
            boolean aspectOk = Math.abs((double) s.getWidth() / s.getHeight() - wantAspect) < 0.02;
            if (!aspectOk || area > wantArea) continue;
            if (best == null || area > (long) best.getWidth() * best.getHeight()) best = s;
        }
        if (best == null) {
            // Nenhum com a mesma proporção: pega o mais próximo em área sem passar do pedido.
            long bestDiff = Long.MAX_VALUE;
            for (Size s : sizes) {
                long area = (long) s.getWidth() * s.getHeight();
                if (area > wantArea) continue;
                long diff = wantArea - area;
                if (diff < bestDiff) {
                    bestDiff = diff;
                    best = s;
                }
            }
        }
        if (best == null) best = sizes[sizes.length - 1];

        Choice choice = new Choice();
        choice.cameraId = chosenId;
        choice.width = best.getWidth();
        choice.height = best.getHeight();
        Integer so = chosenChars.get(CameraCharacteristics.SENSOR_ORIENTATION);
        choice.sensorOrientation = so == null ? 90 : so;

        Range<Integer>[] ranges = chosenChars.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES);
        if (ranges != null) {
            Range<Integer> pick = null;
            for (Range<Integer> r : ranges) {
                if (r.getUpper() != cfg.fps) continue;
                if (pick == null || r.getLower() > pick.getLower()) pick = r; // prefere faixa fixa (ex.: 30-30)
            }
            choice.fpsRange = pick;
        }
        return choice;
    }

    /** Orientação a gravar no MP4 para o vídeo sair "em pé" (valida em aparelho real). */
    static int orientationHint(Choice choice, ReplayConfig cfg) {
        int sign = cfg.frontCamera ? -1 : 1;
        return ((choice.sensorOrientation - sign * cfg.rotation) % 360 + 360) % 360;
    }

    @SuppressLint("MissingPermission")
    void open(final Choice choice, final Surface target, final ErrorListener errors) {
        thread = new HandlerThread("replay-camera");
        thread.start();
        handler = new Handler(thread.getLooper());
        try {
            CameraManager cm = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
            cm.openCamera(choice.cameraId, new CameraDevice.StateCallback() {
                @Override
                public void onOpened(CameraDevice camera) {
                    device = camera;
                    if (closed) {
                        camera.close();
                        return;
                    }
                    startSession(camera, choice, target, errors);
                }

                @Override
                public void onDisconnected(CameraDevice camera) {
                    camera.close();
                    if (!closed) errors.onCameraError("A câmera foi desconectada (outro app pode ter assumido).", null);
                }

                @Override
                public void onError(CameraDevice camera, int error) {
                    camera.close();
                    if (!closed) errors.onCameraError("Erro da câmera (código " + error + ").", null);
                }
            }, handler);
        } catch (SecurityException se) {
            errors.onCameraError("Sem permissão de câmera.", se);
        } catch (CameraAccessException e) {
            errors.onCameraError("Não foi possível abrir a câmera: " + e.getMessage(), e);
        }
    }

    @SuppressWarnings("deprecation")
    private void startSession(final CameraDevice camera, final Choice choice, final Surface target, final ErrorListener errors) {
        try {
            camera.createCaptureSession(Collections.singletonList(target), new CameraCaptureSession.StateCallback() {
                @Override
                public void onConfigured(CameraCaptureSession s) {
                    if (closed) {
                        s.close();
                        return;
                    }
                    session = s;
                    try {
                        CaptureRequest.Builder b = camera.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
                        b.addTarget(target);
                        b.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO);
                        if (choice.fpsRange != null) b.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, choice.fpsRange);
                        s.setRepeatingRequest(b.build(), null, handler);
                    } catch (Exception e) {
                        errors.onCameraError("Falha ao iniciar a captura: " + e.getMessage(), e);
                    }
                }

                @Override
                public void onConfigureFailed(CameraCaptureSession s) {
                    errors.onCameraError("A câmera não aceitou a configuração de vídeo.", null);
                }
            }, handler);
        } catch (CameraAccessException e) {
            errors.onCameraError("Falha ao criar a sessão da câmera: " + e.getMessage(), e);
        }
    }

    void close() {
        closed = true;
        try {
            if (session != null) {
                session.stopRepeating();
                session.close();
            }
        } catch (Exception e) {
            Log.w(TAG, "fechar sessão", e);
        }
        try {
            if (device != null) device.close();
        } catch (Exception e) {
            Log.w(TAG, "fechar câmera", e);
        }
        if (thread != null) thread.quitSafely();
        session = null;
        device = null;
    }
}
