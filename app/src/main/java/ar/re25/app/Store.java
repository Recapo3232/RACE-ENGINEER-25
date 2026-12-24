package ar.re25.app;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import org.json.JSONArray;
import org.json.JSONObject;

/** Guarda las vueltas recibidas en el almacenamiento interno de la app. */
public class Store {
    static final int MAX_TRACES = 300;
    private final File laps, traces;

    public Store(File dir) {
        laps = new File(dir, "laps.jsonl");
        traces = new File(dir, "traces");
        traces.mkdirs();
    }

    public synchronized void saveLap(String lapJson, String traceJson, String id) {
        try (OutputStreamWriter w = new OutputStreamWriter(new FileOutputStream(laps, true), StandardCharsets.UTF_8)) {
            w.write(lapJson);
            w.write('\n');
        } catch (Exception ignored) { }
        if (traceJson != null) {
            try (OutputStreamWriter w = new OutputStreamWriter(new FileOutputStream(new File(traces, id + ".json")), StandardCharsets.UTF_8)) {
                w.write(traceJson);
            } catch (Exception ignored) { }
            prune();
        }
    }

    /** Vueltas guardadas con marca de tiempo mayor a {@code after}, como arreglo JSON. */
    public synchronized String lapsAfter(long after) {
        StringBuilder j = new StringBuilder("[");
        if (laps.exists()) {
            try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(laps), StandardCharsets.UTF_8))) {
                String line;
                boolean first = true;
                while ((line = r.readLine()) != null) {
                    if (line.isEmpty()) continue;
                    int i = line.indexOf("\"ts\":");
                    if (i < 0) continue;
                    int e = line.indexOf(',', i);
                    long ts;
                    try { ts = Long.parseLong(line.substring(i + 5, e)); } catch (Exception ex) { continue; }
                    if (ts <= after) continue;
                    if (!first) j.append(',');
                    j.append(line);
                    first = false;
                }
            } catch (Exception ignored) { }
        }
        return j.append(']').toString();
    }

    /** Importa vueltas (y sus trazados) de una copia de seguridad. Omite las que ya existen y deja el archivo ordenado por fecha. */
    public synchronized int importLaps(String json) {
        try {
            JSONObject o = new JSONObject(json);
            JSONArray in = o.optJSONArray("laps");
            JSONObject tr = o.optJSONObject("traces");
            if (in == null) return 0;
            ArrayList<String> lines = new ArrayList<>();
            HashSet<String> ids = new HashSet<>();
            if (laps.exists()) {
                try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(laps), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = r.readLine()) != null) {
                        if (line.isEmpty()) continue;
                        lines.add(line);
                        try { ids.add(new JSONObject(line).optString("id")); } catch (Exception ignored) { }
                    }
                }
            }
            int n = 0;
            for (int i = 0; i < in.length(); i++) {
                JSONObject l = in.optJSONObject(i);
                if (l == null) continue;
                String id = l.optString("id");
                if (!id.matches("[0-9a-z]+") || ids.contains(id)) continue;
                Object t = tr != null ? tr.opt(id) : null;
                if (t != null && t != JSONObject.NULL) {
                    try (OutputStreamWriter w = new OutputStreamWriter(new FileOutputStream(new File(traces, id + ".json")), StandardCharsets.UTF_8)) {
                        w.write(t.toString());
                    }
                } else l.put("tr", 0);
                lines.add(l.toString());
                ids.add(id);
                n++;
            }
            if (n == 0) return 0;
            lines.sort((x, y) -> Long.compare(tsOf(x), tsOf(y)));
            try (OutputStreamWriter w = new OutputStreamWriter(new FileOutputStream(laps, false), StandardCharsets.UTF_8)) {
                for (String l : lines) { w.write(l); w.write('\n'); }
            }
            prune();
            return n;
        } catch (Exception e) { return -1; }
    }

    private static long tsOf(String line) {
        int i = line.indexOf("\"ts\":");
        if (i < 0) return 0;
        int e = line.indexOf(',', i);
        try { return Long.parseLong(line.substring(i + 5, e < 0 ? line.length() - 1 : e)); } catch (Exception ex) { return 0; }
    }

    public synchronized String trace(String id) {
        if (id == null || !id.matches("[0-9a-z]+")) return "null";
        File f = new File(traces, id + ".json");
        if (!f.exists()) return "null";
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = new byte[(int) f.length()];
            int n = 0;
            while (n < b.length) { int k = in.read(b, n, b.length - n); if (k < 0) break; n += k; }
            return new String(b, 0, n, StandardCharsets.UTF_8);
        } catch (Exception e) { return "null"; }
    }

    public synchronized long bytesUsed() {
        long t = laps.exists() ? laps.length() : 0;
        File[] fs = traces.listFiles();
        if (fs != null) for (File f : fs) t += f.length();
        return t;
    }

    public synchronized void clear() {
        laps.delete();
        File[] fs = traces.listFiles();
        if (fs != null) for (File f : fs) f.delete();
    }

    private void prune() {
        File[] fs = traces.listFiles();
        if (fs == null || fs.length <= MAX_TRACES) return;
        Arrays.sort(fs, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        for (int i = 0; i < fs.length - MAX_TRACES; i++) fs[i].delete();
    }

}
