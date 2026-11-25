package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

/** Official music JSON endpoints only; does not proxy audio or accept arbitrary hosts. */
final class MusicTransport {
    private final Activity activity;
    private final WebView web;
    private final ExecutorService workers = Executors.newFixedThreadPool(2);
    private final Map<String, HttpsURLConnection> active = new ConcurrentHashMap<>();
    private final Set<String> cancelled = ConcurrentHashMap.newKeySet();
    private volatile boolean closed;

    MusicTransport(Activity activity, WebView web) { this.activity = activity; this.web = web; }

    @JavascriptInterface public void request(String encoded) {
        if (closed || encoded == null || encoded.length() > 100000) return;
        workers.execute(() -> perform(encoded));
    }

    @JavascriptInterface public void cancel(String id) {
        if (!id.matches("[a-f0-9]{32}")) return;
        cancelled.add(id);
        HttpsURLConnection connection = active.remove(id);
        if (connection != null) connection.disconnect();
    }

    @JavascriptInterface public String device() {
        try {
            String appVersion = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName;
            if (appVersion == null || appVersion.isBlank()) return "{}";
            return new JSONObject()
                .put("deviceType", "mobile")
                .put("os", "android")
                .put("appVer", appVersion)
                .put("channel", "if")
                .put("model", Build.MODEL)
                .put("brand", Build.BRAND)
                .put("osVer", Build.VERSION.RELEASE)
                .toString();
        } catch (Exception error) {
            return "{}";
        }
    }

    @JavascriptInterface public void openAuthorization(String value) {
        try {
            URL url = new URL(value);
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null || url.getPort() != -1
                    || !Arrays.asList("163cn.tv", "music.163.com").contains(url.getHost())) return;
            activity.runOnUiThread(() -> {
                try { activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(value))); }
                catch (Exception ignored) { /* Authorization URL remains visible in the UI. */ }
            });
        } catch (Exception ignored) { /* No arbitrary intent URLs. */ }
    }

    static boolean allowed(URL url, String method) {
        if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null || url.getPort() != -1 || url.getRef() != null) return false;
        String path = url.getPath();
        if ("api.audius.co".equals(url.getHost()) && "GET".equals(method)) {
            return path.matches("/v1/tracks/(trending|search|[A-Za-z0-9_-]{1,128})");
        }
        if ("lrclib.net".equals(url.getHost()) && "GET".equals(method)) return "/api/get".equals(path);
        if (!"openapi.music.163.com".equals(url.getHost()) || !"POST".equals(method) || url.getQuery() != null) return false;
        return Arrays.asList(
            "/openapi/music/basic/oauth2/login/anonymous",
            "/openapi/music/basic/user/oauth2/qrcodekey/get/v2",
            "/openapi/music/basic/oauth2/device/login/qrcode/get",
            "/openapi/music/basic/user/oauth2/token/refresh/v2",
            "/openapi/music/basic/user/profile/get/v2",
            "/openapi/music/basic/search/song/get/v3",
            "/openapi/music/basic/song/lyric/get/v2",
            "/openapi/music/basic/song/detail/get/v2",
            "/openapi/music/basic/song/playurl/get/v2").contains(path);
    }

    private void perform(String encoded) {
        String id = "";
        HttpsURLConnection connection = null;
        JSONObject result = new JSONObject();
        try {
            JSONObject input = new JSONObject(encoded);
            id = input.getString("id");
            if (!id.matches("[a-f0-9]{32}")) throw new Exception();
            URL url = new URL(input.getString("url"));
            String method = input.getString("method");
            if (!allowed(url, method)) throw new Exception();
            if (closed || cancelled.contains(id)) return;
            connection = (HttpsURLConnection) url.openConnection();
            active.put(id, connection);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(20000);
            connection.setRequestMethod(method);
            connection.setRequestProperty("Accept", "application/json");
            if ("api.audius.co".equals(url.getHost())) {
                String key = input.optString("key");
                if (key.length() > 4096 || key.contains("\r") || key.contains("\n")) throw new Exception();
                connection.setRequestProperty("x-api-key", key);
            }
            if ("POST".equals(method)) {
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", "application/x-www-form-urlencoded;charset=UTF-8");
                try (java.io.OutputStream output = connection.getOutputStream()) {
                    output.write(input.getString("body").getBytes(StandardCharsets.UTF_8));
                }
            }
            int status = connection.getResponseCode();
            String body = "";
            if (status >= 200 && status < 300) {
                try (InputStream stream = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = stream.read(buffer)) != -1) {
                        if (closed || cancelled.contains(id)) return;
                        output.write(buffer, 0, count);
                        if (output.size() > 2 * 1024 * 1024) throw new Exception();
                    }
                    body = output.toString("UTF-8");
                }
            }
            result.put("status", status).put("body", body);
        } catch (Exception error) {
            try { result.put("error", "Music transport failed. Check network access and the official API connection."); }
            catch (Exception ignored) { /* Fixed failure message excludes credentials and response payloads. */ }
        } finally {
            if (connection != null) connection.disconnect();
            active.remove(id);
            if (!closed && !cancelled.remove(id) && id.matches("[a-f0-9]{32}")) deliver(id, result);
        }
    }

    private void deliver(String id, JSONObject result) {
        String payload = Base64.encodeToString(result.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
        web.post(() -> {
            if (!closed && LocalAssets.HOME.equals(web.getUrl())) {
                web.evaluateJavascript("window.IFMusicNativeResult?.('" + id + "','" + payload + "')", null);
            }
        });
    }

    void close() {
        closed = true;
        for (HttpsURLConnection connection : active.values()) connection.disconnect();
        workers.shutdownNow();
        active.clear();
        cancelled.clear();
    }
}
