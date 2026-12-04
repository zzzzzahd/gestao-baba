package br.app.draftplay.replay;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/**
 * Serviço em primeiro plano (tipo "câmera"): mantém a gravação viva com a tela apagada e mostra
 * a notificação permanente que serve de indicador de que o aparelho está gravando (diretriz, seção 9).
 */
public class ReplayRecorderService extends Service {
    public static final String ACTION_START = "br.app.draftplay.replay.START";
    public static final String ACTION_STOP = "br.app.draftplay.replay.STOP";
    private static final String CHANNEL_ID = "draftplay_replay";
    private static final int NOTIFICATION_ID = 4107;

    private PowerManager.WakeLock wakeLock;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;

        if (ACTION_STOP.equals(action)) {
            // Se o serviço foi iniciado só para parar, ainda assim precisa entrar em primeiro plano.
            enterForeground();
            // Parar câmera/codificador e esperar os clipes em andamento pode levar segundos: fora da thread principal.
            final android.content.Context ctx = this;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    ReplayEngine.get(ctx).endSession();
                    new android.os.Handler(android.os.Looper.getMainLooper()).post(new Runnable() {
                        @Override
                        public void run() {
                            releaseWakeLock();
                            stopForeground(STOP_FOREGROUND_REMOVE);
                            stopSelf();
                        }
                    });
                }
            }, "replay-stop").start();
            return START_NOT_STICKY;
        }

        // A notificação precisa aparecer em poucos segundos após startForegroundService().
        enterForeground();
        acquireWakeLock();
        ReplayEngine.get(this).beginRecording();
        if (ReplayEngine.get(this).getState() == ReplayEngine.State.ERROR) {
            releaseWakeLock();
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        ReplayEngine.get(this).endSession();
        releaseWakeLock();
        super.onDestroy();
    }

    private void enterForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Draft Play Replay",
                    NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Aparece enquanto a câmera está gravando o buffer de replay.");
            nm.createNotificationChannel(ch);
        }

        Intent stop = new Intent(this, ReplayRecorderService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 0, stop,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Notification.Builder b = new Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("Draft Play Replay — GRAVANDO")
                .setContentText("A câmera mantém só os últimos segundos. Nada é enviado para a internet.")
                .setSmallIcon(android.R.drawable.presence_video_online)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Parar", stopPi).build());

        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, b.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA);
        } else {
            startForeground(NOTIFICATION_ID, b.build());
        }
    }

    private void acquireWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) return;
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "draftplay:replay");
        wakeLock.setReferenceCounted(false);
        wakeLock.acquire(6L * 60 * 60 * 1000); // teto de 6 h por segurança
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        wakeLock = null;
    }
}
