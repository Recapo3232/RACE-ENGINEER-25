package ar.re25.app;

import java.io.File;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.ArrayList;
import java.util.Locale;

/**
 * Lector de la telemetría UDP de F1 25 (formato 2025).
 * Java puro (sin dependencias de Android) para poder probarlo fuera del teléfono.
 * Mantiene el estado en vivo del coche del jugador y guarda cada vuelta completada.
 */
public class Telemetry {
    public static final int FORMAT = 2025;
    public static final int NCARS = 22;
    static final int HDR = 29;
    static final int LAP_SZ = 57, TEL_SZ = 60, MOT_SZ = 60, SET_SZ = 50, STA_SZ = 55;

    private static Telemetry instance;
    public static synchronized Telemetry get(File dir) {
        if (instance == null) instance = new Telemetry(new Store(dir));
        return instance;
    }

    public final Store store;
    public Telemetry(Store store) { this.store = store; }

    // ---------- estado de la conexión ----------
    public volatile long packets, wrongFormat, lastPacketMs, firstPacketMs;
    public volatile int lastFormat = -1;
    private final long[] ring = new long[64];
    private int ringPos;

    // ---------- sesión ----------
    public volatile long sessionUID;
    public volatile int trackId = -1, sessionType = -1, weather = 0, trackTemp, airTemp, totalLaps, trackLength;

    // ---------- coche del jugador (en vivo) ----------
    public volatile int speed, gear, rpm, throttle, brake, drs, steer, ers = -1, ersMode;
    public volatile int lapNum, curLapMs, lastLapMs, sector, s1, s2, position, driverStatus, pitStatus, invalid;
    public volatile float lapDist, posX, posZ;
    public volatile int[] tyreSurf = new int[4], tyreInner = new int[4];
    public volatile float[] tyrePress = new float[4];
    public volatile int lapsSaved;

    // estado de la vuelta en curso
    private int prevLapNum = -1, prevS1, prevS2, prevInvalid, prevStatus, prevPit;
    private final Trace trace = new Trace();
    private float lastSampleTime = -1;
    private float[] setup; // último setup del jugador (20 valores)

    // ---------- lectura de paquetes ----------
    public synchronized void handle(byte[] buf, int len, long nowMs) {
        if (len < HDR) return;
        ByteBuffer b = ByteBuffer.wrap(buf, 0, len).order(ByteOrder.LITTLE_ENDIAN);
        int format = b.getShort(0) & 0xFFFF;
        lastFormat = format;
        lastPacketMs = nowMs;
        if (firstPacketMs == 0) firstPacketMs = nowMs;
        ring[ringPos++ & 63] = nowMs;
        packets++;
        if (format != FORMAT) { wrongFormat++; return; }
        int id = b.get(6) & 0xFF;
        long uid = b.getLong(7);
        float sTime = b.getFloat(15);
        int player = b.get(27) & 0xFF;
        if (uid != sessionUID && uid != 0) newSession(uid);
        if (player >= NCARS) return;
        switch (id) {
            case 0: motion(b, len, player); break;
            case 1: session(b, len); break;
            case 2: lapData(b, len, player, nowMs); break;
            case 5: setups(b, len, player); break;
            case 6: carTelemetry(b, len, player, sTime); break;
            case 7: carStatus(b, len, player); break;
            default: break;
        }
    }

    public synchronized double packetsPerSecond(long nowMs) {
        int n = 0;
        for (long t : ring) if (t > 0 && nowMs - t <= 1000) n++;
        return n;
    }

    private void newSession(long uid) {
        sessionUID = uid;
        prevLapNum = -1;
        trace.clear();
        lastSampleTime = -1;
        setup = null;
    }

    private void session(ByteBuffer b, int len) {
        if (len < 37) return;
        weather = b.get(29) & 0xFF;
        trackTemp = b.get(30);
        airTemp = b.get(31);
        totalLaps = b.get(32) & 0xFF;
        trackLength = b.getShort(33) & 0xFFFF;
        sessionType = b.get(35) & 0xFF;
        trackId = b.get(36);
    }

    private void motion(ByteBuffer b, int len, int p) {
        int o = HDR + p * MOT_SZ;
        if (len < o + 12) return;
        posX = b.getFloat(o);
        posZ = b.getFloat(o + 8);
    }

    private void carTelemetry(ByteBuffer b, int len, int p, float sTime) {
        int o = HDR + p * TEL_SZ;
        if (len < o + TEL_SZ) return;
        speed = b.getShort(o) & 0xFFFF;
        throttle = Math.round(b.getFloat(o + 2) * 100);
        brake = Math.round(b.getFloat(o + 10) * 100);
        steer = Math.round(b.getFloat(o + 6) * 100);
        gear = b.get(o + 15);
        rpm = b.getShort(o + 16) & 0xFFFF;
        drs = b.get(o + 18) & 0xFF;
        int[] ts = new int[4], ti = new int[4];
        float[] tp = new float[4];
        for (int k = 0; k < 4; k++) {
            ts[k] = b.get(o + 30 + k) & 0xFF;
            ti[k] = b.get(o + 34 + k) & 0xFF;
            tp[k] = b.getFloat(o + 40 + k * 4);
        }
        tyreSurf = ts; tyreInner = ti; tyrePress = tp;
        // muestra para el trazado de la vuelta (~10 por segundo)
        if (prevLapNum > 0 && lapDist >= 0.5f && driverStatus != 0 && (lastSampleTime < 0 || sTime - lastSampleTime >= 0.04f || sTime < lastSampleTime)) {
            lastSampleTime = sTime;
            trace.add(Math.round(lapDist), speed, throttle, brake, gear, Math.round(posX * 10), Math.round(posZ * 10), curLapMs, steer, ers, rpm);
        }
    }

    private void carStatus(ByteBuffer b, int len, int p) {
        int o = HDR + p * STA_SZ;
        if (len < o + STA_SZ) return;
        float e = b.getFloat(o + 37);
        if (e >= 0 && e <= 4.5e6f) { ers = Math.round(e / 4.0e6f * 100); ersMode = b.get(o + 41) & 0xFF; }
    }

    private void setups(ByteBuffer b, int len, int p) {
        int o = HDR + p * SET_SZ;
        if (len < o + SET_SZ) return;
        float[] s = new float[20];
        s[0] = b.get(o) & 0xFF;          // alerón delantero
        s[1] = b.get(o + 1) & 0xFF;      // alerón trasero
        s[2] = b.get(o + 2) & 0xFF;      // diferencial on
        s[3] = b.get(o + 3) & 0xFF;      // diferencial off
        s[4] = b.getFloat(o + 4);        // caída delantera
        s[5] = b.getFloat(o + 8);        // caída trasera
        s[6] = b.getFloat(o + 12);       // convergencia delantera
        s[7] = b.getFloat(o + 16);       // convergencia trasera
        s[8] = b.get(o + 20) & 0xFF;     // suspensión delantera
        s[9] = b.get(o + 21) & 0xFF;     // suspensión trasera
        s[10] = b.get(o + 22) & 0xFF;    // barra delantera
        s[11] = b.get(o + 23) & 0xFF;    // barra trasera
        s[12] = b.get(o + 24) & 0xFF;    // altura delantera
        s[13] = b.get(o + 25) & 0xFF;    // altura trasera
        s[14] = b.get(o + 26) & 0xFF;    // presión de frenos
        s[15] = b.get(o + 27) & 0xFF;    // reparto de frenos
        s[16] = b.getFloat(o + 41);      // presión delantero derecho
        s[17] = b.getFloat(o + 37);      // presión delantero izquierdo
        s[18] = b.getFloat(o + 33);      // presión trasero derecho
        s[19] = b.getFloat(o + 29);      // presión trasero izquierdo
        if (s[0] <= 50 && s[1] <= 50 && s[14] >= 50) setup = s;
    }

    private void lapData(ByteBuffer b, int len, int p, long nowMs) {
        int o = HDR + p * LAP_SZ;
        if (len < o + LAP_SZ) return;
        int last = b.getInt(o);
        int cur = b.getInt(o + 4);
        int s1v = (b.getShort(o + 8) & 0xFFFF) + (b.get(o + 10) & 0xFF) * 60000;
        int s2v = (b.getShort(o + 11) & 0xFFFF) + (b.get(o + 13) & 0xFF) * 60000;
        float dist = b.getFloat(o + 20);
        int pos = b.get(o + 32) & 0xFF;
        int lap = b.get(o + 33) & 0xFF;
        int pit = b.get(o + 34) & 0xFF;
        int sec = b.get(o + 36) & 0xFF;
        int inv = b.get(o + 37) & 0xFF;
        int status = b.get(o + 44) & 0xFF;

        // flashback / rebobinado: descartar muestras posteriores a la nueva posición
        if (lap == prevLapNum && dist < lapDist - 30) trace.rewind(Math.round(dist));

        if (prevLapNum > 0 && lap == prevLapNum + 1 && last > 0) {
            completeLap(prevLapNum, last, prevS1, prevS2, prevInvalid, prevStatus, prevPit, nowMs);
        }
        if (lap != prevLapNum) { trace.clear(); lastSampleTime = -1; prevS1 = 0; prevS2 = 0; prevPit = 0; }

        lastLapMs = last; curLapMs = cur; lapDist = dist; position = pos; lapNum = lap;
        pitStatus = pit; sector = sec; invalid = inv; driverStatus = status; s1 = s1v; s2 = s2v;
        prevLapNum = lap;
        if (s1v > 0) prevS1 = s1v;
        if (s2v > 0) prevS2 = s2v;
        prevInvalid = inv;
        prevStatus = status;
        prevPit = Math.max(prevPit, pit);
    }

    private void completeLap(int lap, int ms, int a, int c, int inv, int status, int pit, long nowMs) {
        int s3 = (a > 0 && c > 0 && ms > a + c) ? ms - a - c : 0;
        String type = status == 3 ? "out" : status == 2 ? "in" : "fly";
        if (pit > 0) type = type.equals("fly") ? "pit" : type;
        StringBuilder j = new StringBuilder(512);
        String idStr = Long.toString(nowMs, 36);
        j.append('{');
        kv(j, "id", idStr).append(',');
        j.append("\"ts\":").append(nowMs).append(',');
        kv(j, "sid", Long.toHexString(sessionUID)).append(',');
        j.append("\"track\":").append(trackId).append(',');
        j.append("\"stype\":").append(sessionType).append(',');
        j.append("\"weather\":").append(weather).append(',');
        j.append("\"lap\":").append(lap).append(',');
        j.append("\"ms\":").append(ms).append(',');
        j.append("\"s1\":").append(a).append(",\"s2\":").append(c).append(",\"s3\":").append(s3).append(',');
        j.append("\"inv\":").append(inv).append(',');
        kv(j, "type", type).append(',');
        j.append("\"pos\":").append(position).append(',');
        j.append("\"tlen\":").append(trackLength);
        if (setup != null) {
            j.append(",\"setup\":[");
            for (int k = 0; k < 20; k++) {
                if (k > 0) j.append(',');
                float v = setup[k];
                j.append(v == Math.rint(v) ? Integer.toString((int) v) : String.format(Locale.US, "%.2f", v));
            }
            j.append(']');
        }
        boolean hasTrace = trace.size() > 20;
        j.append(",\"tr\":").append(hasTrace ? 1 : 0);
        j.append('}');
        store.saveLap(j.toString(), hasTrace ? trace.toJson() : null, idStr);
        lapsSaved++;
    }

    private static StringBuilder kv(StringBuilder j, String k, String v) {
        return j.append('"').append(k).append("\":\"").append(v).append('"');
    }

    // ---------- estado en vivo para la interfaz ----------
    public synchronized String statusJson(long nowMs, boolean listening, String ip, int port) {
        StringBuilder j = new StringBuilder(512);
        j.append('{');
        j.append("\"listening\":").append(listening).append(',');
        kv(j, "ip", ip == null ? "" : ip).append(',');
        j.append("\"port\":").append(port).append(',');
        j.append("\"packets\":").append(packets).append(',');
        j.append("\"pps\":").append((int) packetsPerSecond(nowMs)).append(',');
        j.append("\"age\":").append(lastPacketMs == 0 ? -1 : nowMs - lastPacketMs).append(',');
        j.append("\"format\":").append(lastFormat).append(',');
        j.append("\"wrong\":").append(wrongFormat).append(',');
        j.append("\"track\":").append(trackId).append(',');
        j.append("\"stype\":").append(sessionType).append(',');
        j.append("\"weather\":").append(weather).append(',');
        j.append("\"ttemp\":").append(trackTemp).append(',');
        j.append("\"atemp\":").append(airTemp).append(',');
        j.append("\"tlaps\":").append(totalLaps).append(',');
        j.append("\"speed\":").append(speed).append(',');
        j.append("\"gear\":").append(gear).append(',');
        j.append("\"rpm\":").append(rpm).append(',');
        j.append("\"thr\":").append(throttle).append(',');
        j.append("\"brk\":").append(brake).append(',');
        j.append("\"drs\":").append(drs).append(',');
        j.append("\"ers\":").append(ers).append(',');
        j.append("\"lap\":").append(lapNum).append(',');
        j.append("\"cur\":").append(curLapMs).append(',');
        j.append("\"last\":").append(lastLapMs).append(',');
        j.append("\"sector\":").append(sector).append(',');
        j.append("\"pos\":").append(position).append(',');
        j.append("\"inv\":").append(invalid).append(',');
        j.append("\"status\":").append(driverStatus).append(',');
        j.append("\"saved\":").append(lapsSaved).append(',');
        j.append("\"tsurf\":[").append(tyreSurf[0]).append(',').append(tyreSurf[1]).append(',').append(tyreSurf[2]).append(',').append(tyreSurf[3]).append("],");
        j.append("\"tpress\":[").append(String.format(Locale.US, "%.1f,%.1f,%.1f,%.1f", tyrePress[0], tyrePress[1], tyrePress[2], tyrePress[3])).append("],");
        j.append("\"setup\":").append(setup != null);
        j.append('}');
        return j.toString();
    }

    /** Muestras del trazado de la vuelta en curso, guardadas como columnas. */
    static class Trace {
        private final ArrayList<int[]> s = new ArrayList<>(2048);
        void clear() { s.clear(); }
        int size() { return s.size(); }
        void add(int d, int v, int t, int br, int g, int x, int z, int m, int st, int e, int r) {
            if (s.size() > 12000) return;
            s.add(new int[]{d, v, t, br, g, x, z, m, st, e, r});
        }
        void rewind(int d) {
            while (!s.isEmpty() && s.get(s.size() - 1)[0] > d) s.remove(s.size() - 1);
        }
        String toJson() {
            String[] keys = {"d", "v", "t", "b", "g", "x", "z", "m", "s", "e", "r"};
            StringBuilder j = new StringBuilder(s.size() * 30);
            j.append('{');
            for (int k = 0; k < keys.length; k++) {
                if (k > 0) j.append(',');
                j.append('"').append(keys[k]).append("\":[");
                for (int i = 0; i < s.size(); i++) {
                    if (i > 0) j.append(',');
                    j.append(s.get(i)[k]);
                }
                j.append(']');
            }
            j.append('}');
            return j.toString();
        }
    }
}
