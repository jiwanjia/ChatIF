package com.yueyue.ifphone;

import android.os.Handler;
import android.os.Looper;

import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;
import java.util.Arrays;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

/** Narrow MCP POST bridge for bundled UI; no redirects, cookies or arbitrary headers. */
final class McpTransport {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final WebView web;
    private final ExecutorService workers = Executors.newFixedThreadPool(2);
    private final Map<String, HttpsURLConnection> active = new ConcurrentHashMap<>();
    private final Set<String> cancelled = ConcurrentHashMap.newKeySet();
    private volatile boolean closed;

    McpTransport(WebView web) { this.web = web; }

    @JavascriptInterface public void request(String encoded) {
        if (closed || encoded.length() > 100000) return;
        workers.execute(() -> perform(encoded));
    }

    @JavascriptInterface public void cancel(String id) {
        cancelled.add(id);
        HttpsURLConnection connection = active.remove(id);
        if (connection != null) connection.disconnect();
    }

    private void perform(String encoded) {
        String id = "";
        HttpsURLConnection connection = null;
        JSONObject result = new JSONObject();
        try {
            JSONObject input = new JSONObject(encoded);
            id = input.getString("id");
            if (!id.matches("[0-9]{1,16}")) throw new Exception();
            URL url = new URL(input.getString("url"));
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null
                    || url.getQuery() != null || url.getRef() != null) throw new Exception();
            JSONObject rpc = new JSONObject(input.getString("body"));
            String method = rpc.getString("method");
            if (!Arrays.asList("initialize", "notifications/initialized", "tools/list", "tools/call").contains(method)
                    || !"2.0".equals(rpc.getString("jsonrpc"))) throw new Exception();
            if (closed || cancelled.remove(id)) return;
            connection = (HttpsURLConnection) url.openConnection();
            active.put(id, connection);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setRequestMethod("POST");
            connection.setDoOutput(true);
            JSONObject headers = input.getJSONObject("headers");
            for (String name : Arrays.asList("Content-Type", "Accept", "Authorization", "MCP-Protocol-Version", "Mcp-Session-Id")) {
                if (!headers.has(name)) continue;
                String value = headers.getString(name);
                if (value.length() > 8192 || value.contains("\r") || value.contains("\n")) throw new Exception();
                connection.setRequestProperty(name, value);
            }
            if (closed || cancelled.remove(id)) return;
            byte[] body = input.getString("body").getBytes(StandardCharsets.UTF_8);
            try (java.io.OutputStream output = connection.getOutputStream()) { output.write(body); }
            int status = connection.getResponseCode();
            String contentType = connection.getContentType();
            String text = "";
            if (status >= 200 && status < 300 && status != 202 && status != 204) {
                try (InputStream stream = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[4096];
                    int count;
                    while ((count = stream.read(buffer)) != -1) {
                        if (closed || cancelled.contains(id)) return;
                        output.write(buffer, 0, count);
                        if (output.size() > 1024 * 1024) throw new Exception();
                        if (contentType != null && contentType.contains("text/event-stream")
                                && hasReply(output.toString("UTF-8"), rpc.opt("id"))) break;
                    }
                    text = output.toString("UTF-8");
                }
            }
            result.put("status", status).put("body", text).put("contentType", contentType == null ? "" : contentType);
            result.put("session", connection.getHeaderField("Mcp-Session-Id"));
        } catch (Exception error) {
            try { result.put("error", "MCP transport failed. Check HTTPS, connectivity and server response limits."); }
            catch (Exception ignored) { /* Fixed error payload. */ }
        } finally {
            if (connection != null) connection.disconnect();
            active.remove(id);
            if (!closed && !cancelled.remove(id) && id.matches("[0-9]{1,16}")) deliver(id, result);
        }
    }

    private boolean hasReply(String body, Object id) {
        String[] events = body.replace("\r\n", "\n").split("\n\n", -1);
        for (int index = 0; index < events.length - 1; index++) {
            StringBuilder data = new StringBuilder();
            for (String line : events[index].split("\n")) {
                if (line.startsWith("data:")) data.append(line.substring(5).trim()).append('\n');
            }
            try {
                JSONObject message = new JSONObject(data.toString());
                if (id != null && id.equals(message.opt("id")) && (message.has("result") || message.has("error"))) return true;
            } catch (Exception ignored) { /* Incomplete SSE frames continue reading. */ }
        }
        return false;
    }

    private void deliver(String id, JSONObject result) {
        String payload = Base64.encodeToString(result.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
        main.post(() -> {
            if (!closed && LocalAssets.HOME.equals(web.getUrl())) {
                web.evaluateJavascript("window.IFMCPNativeResult?.('" + id + "','" + payload + "')", null);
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
