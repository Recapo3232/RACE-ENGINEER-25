package ar.re25.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetSocketAddress;
import java.net.SocketTimeoutException;

/** Servicio en primer plano que escucha el puerto UDP y le pasa cada paquete al lector. */
public class TelemetryService extends Service {
    public static final int PORT = 20777;
    static final String CH = "telemetria";
    static final int NID = 25;
    public static volatile boolean running;
    public static volatile String error = "";

    private Thread thread;
    private volatile DatagramSocket socket;
    private PowerManager.WakeLock wake;
    private WifiManager.WifiLock wifi;
    private int lastState = -1;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        startInForeground("Esperando datos de F1 25…");
        if (thread == null) {
            Telemetry t = Telemetry.get(getFilesDir());
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "re25:telemetria");
            wake.acquire();
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null) {
                wifi = wm.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "re25:wifi");
                wifi.acquire();
            }
            running = true;
            thread = new Thread(() -> loop(t), "re25-udp");
            thread.start();
        }
        return START_STICKY;
    }

    private void loop(Telemetry t) {
        byte[] buf = new byte[2048];
        try {
            DatagramSocket s = new DatagramSocket(null);
            s.setReuseAddress(true);
            s.setReceiveBufferSize(1 << 20);
            s.bind(new InetSocketAddress(PORT));
            s.setSoTimeout(1000);
            socket = s;
            error = "";
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            long lastNotif = 0;
            while (running) {
                try {
                    p.setLength(buf.length);
                    s.receive(p);
                    t.handle(p.getData(), p.getLength(), System.currentTimeMillis());
                } catch (SocketTimeoutException ignored) { }
                long now = System.currentTimeMillis();
                if (now - lastNotif > 2000) { lastNotif = now; updateNotification(t, now); }
            }
            s.close();
        } catch (Exception e) {
            error = "No se pudo abrir el puerto " + PORT + ": " + e.getMessage();
            running = false;
        }
    }

    private void updateNotification(Telemetry t, long now) {
        boolean live = t.lastPacketMs > 0 && now - t.lastPacketMs < 3000;
        int state = !live ? 0 : (t.lastFormat != Telemetry.FORMAT ? 1 : 2);
        String txt;
        if (state == 0) txt = "Esperando datos de F1 25…";
        else if (state == 1) txt = "Llegan datos en formato " + t.lastFormat + ": configurá UDP Format 2025";
        else txt = "Recibiendo telemetría · " + t.lapsSaved + " vueltas guardadas";
        if (state != lastState || state == 2) { lastState = state; startInForeground(txt); }
    }

    private void startInForeground(String text) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CH) == null)
            nm.createNotificationChannel(new NotificationChannel(CH, "Telemetría", NotificationManager.IMPORTANCE_LOW));
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, TelemetryService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, CH)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Race Engineer 25")
                .setContentText(text)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(pi)
                .addAction(new Notification.Action.Builder(null, "Detener", stop).build())
                .build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(NID, n);
    }

    @Override
    public void onDestroy() {
        running = false;
        DatagramSocket s = socket;
        if (s != null) s.close();
        if (wake != null && wake.isHeld()) wake.release();
        if (wifi != null && wifi.isHeld()) wifi.release();
        thread = null;
        super.onDestroy();
    }
}
