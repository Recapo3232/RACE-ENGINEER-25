package ar.re25.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private static final int REQ_FILE = 7;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0B0D);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(p.createIntent(), REQ_FILE); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "RE");
        if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        startReceiver();
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.reBack?reBack():false", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    void startReceiver() {
        Intent i = new Intent(this, TelemetryService.class);
        try { startForegroundService(i); } catch (Exception e) { TelemetryService.error = e.getMessage(); }
    }

    static String wifiIp() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String n = ni.getName();
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress() && (n.startsWith("wlan") || n.startsWith("eth") || n.startsWith("ap")))
                        return a.getHostAddress();
                }
            }
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces()))
                for (InetAddress a : Collections.list(ni.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress();
        } catch (Exception ignored) { }
        return "";
    }

    /** Funciones que la interfaz web puede llamar como window.RE.* */
    class Bridge {
        private Telemetry t() { return Telemetry.get(getFilesDir()); }

        @JavascriptInterface public String status() {
            String j = t().statusJson(System.currentTimeMillis(), TelemetryService.running, wifiIp(), TelemetryService.PORT);
            String err = TelemetryService.error == null ? "" : TelemetryService.error.replace("\\", "/").replace("\"", "'");
            return j.substring(0, j.length() - 1) + ",\"error\":\"" + err + "\",\"bytes\":" + t().store.bytesUsed() + "}";
        }
        @JavascriptInterface public String laps(String after) {
            long a = 0;
            try { a = Long.parseLong(after); } catch (Exception ignored) { }
            return t().store.lapsAfter(a);
        }
        @JavascriptInterface public String trace(String id) { return t().store.trace(id); }
        @JavascriptInterface public void start() { runOnUiThread(MainActivity.this::startReceiver); }
        @JavascriptInterface public void stop() { stopService(new Intent(MainActivity.this, TelemetryService.class)); }
        @JavascriptInterface public void clearData() { t().store.clear(); }
        @JavascriptInterface public int importLaps(String json) { return t().store.importLaps(json); }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void toast(String m) { runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_SHORT).show()); }
        @JavascriptInterface public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Race Engineer 25", text));
        }
        @JavascriptInterface public String saveFile(String name, String content) {
            String safe = name.replaceAll("[^\\w.\\-]+", "_");
            try {
                byte[] data = content.getBytes(StandardCharsets.UTF_8);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(data); }
                    return "Guardado en Descargas: " + safe;
                } else {
                    File dir = getExternalFilesDir(null);
                    File f = new File(dir, safe);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(data); }
                    return "Guardado en " + f.getAbsolutePath();
                }
            } catch (Exception e) { return "No se pudo guardar: " + e.getMessage(); }
        }
    }
}
