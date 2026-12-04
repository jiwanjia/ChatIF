package com.yueyue.ifphone;

import android.os.Handler;
import android.os.Looper;

import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** One fixed public read endpoint: no credentials, cookies, redirects or arbitrary URLs. */
final class ShareImport {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final WebView web;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicBoolean busy = new AtomicBoolean();
    private volatile HttpsURLConnection active;
    private volatile boolean closed;

    ShareImport(WebView web) { this.web = web; }

    @JavascriptInterface public void read(String requestId, String shareId) {
        if (closed || requestId == null || !requestId.matches("[0-9]{1,16}")) return;
        if (shareId == null || !shareId.matches("[A-Za-z0-9_-]{6,64}")) {
            deliver(requestId, "", "Invalid DeepSeek share link.");
            return;
        }
        if (!busy.compareAndSet(false, true)) {
            deliver(requestId, "", "A share request is already running. Try again shortly.");
            return;
        }
        worker.execute(() -> fetch(requestId, shareId));
    }

    private void fetch(String requestId, String shareId) {
        HttpsURLConnection connection = null;
        String body = "";
        String error = "";
        try {
            if (closed) return;
            URL url = new URL("https://chat.deepseek.com/api/v0/share/content?share_id=" + shareId);
            connection = (HttpsURLConnection) url.openConnection();
            active = connection;
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(20000);
            connection.setRequestProperty("Accept", "application/json");
            int status = connection.getResponseCode();
            if (status != 200) throw new Exception("DeepSeek returned HTTP " + status + ". Nothing was imported.");
            try (InputStream input = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (closed) return;
                    if (output.size() + count > 8 * 1024 * 1024) throw new Exception("This share exceeds 8 MB.");
                    output.write(buffer, 0, count);
                }
                body = output.toString("UTF-8");
            }
        } catch (Exception failure) {
            error = failure.getMessage() == null ? "Could not read this DeepSeek share." : failure.getMessage();
        } finally {
            if (connection != null) connection.disconnect();
            active = null;
            busy.set(false);
        }
        deliver(requestId, body, error);
    }

    private void deliver(String requestId, String body, String error) {
        if (closed) return;
        try {
            JSONObject result = new JSONObject().put("body", body);
            if (!error.isEmpty()) result.put("error", error);
            String payload = Base64.encodeToString(result.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
            main.post(() -> {
                if (!closed && LocalAssets.HOME.equals(web.getUrl())) {
                    web.evaluateJavascript("window.IFShareImportResult?.('" + requestId + "','" + payload + "')", null);
                }
            });
        } catch (Exception ignored) { /* The caller also has a bounded timeout. */ }
    }

    void close() {
        closed = true;
        if (active != null) active.disconnect();
        worker.shutdownNow();
    }
}
