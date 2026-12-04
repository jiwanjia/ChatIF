package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigInteger;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Supplier;
import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.HttpsURLConnection;

/** Official music JSON endpoints only; does not proxy audio or accept arbitrary hosts. */
final class MusicTransport {
    private static final String WEAPI_KEY = "0CoJUm6Qyw8W8jud";
    private static final String WEAPI_IV = "0102030405060708";
    private static final String WEAPI_MODULUS = "00e0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b3ece0462db0a22b8e7";
    private static final String CLI_UA = "NeteaseMusicDesktop/3.0.18";
    private static final String DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    private static final Set<String> WEAPI_PATHS = Set.of(
        "cloudsearch/get/web", "song/enhance/player/url", "song/lyric", "nuser/account/get");
    private static final char[] SECRET_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".toCharArray();

    private final Context context;
    private final Supplier<Activity> screen;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final WebView web;
    private final ExecutorService workers = Executors.newFixedThreadPool(2);
    private final Map<String, HttpsURLConnection> active = new ConcurrentHashMap<>();
    private final Set<String> cancelled = ConcurrentHashMap.newKeySet();
    private final SecureRandom random = new SecureRandom();
    private volatile boolean closed;
    private final NetEaseSignIn signIn = new NetEaseSignIn();

    MusicTransport(Context context, WebView web, Supplier<Activity> screen) {
        this.context = context.getApplicationContext();
        this.web = web;
        this.screen = screen;
    }

    void detachScreen() { signIn.close(); }

    @JavascriptInterface public void request(String encoded) {
        if (closed || encoded == null || encoded.length() > 100000) return;
        workers.execute(() -> perform(encoded));
    }

    @JavascriptInterface public void cancel(String id) {
        if (!id.matches("[a-f0-9]{32}")) return;
        cancelled.add(id);
        main.post(() -> signIn.cancel(id));
        HttpsURLConnection connection = active.remove(id);
        if (connection != null) connection.disconnect();
    }

    @JavascriptInterface public String device() {
        try {
            String appVersion = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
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

    @JavascriptInterface public void signIn(String encoded) {
        try {
            String id = new JSONObject(encoded).getString("id");
            if (closed || !id.matches("[a-f0-9]{32}")) return;
            main.post(() -> {
                Activity owner = screen.get();
                if (!closed && !cancelled.remove(id) && owner != null) signIn.open(owner, id, result -> deliver(id, result));
            });
        } catch (Exception ignored) { }
    }

    @JavascriptInterface public void openAuthorization(String value) {
        try {
            URL url = new URL(value);
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null || url.getPort() != -1
                    || !Arrays.asList("163cn.tv", "music.163.com").contains(url.getHost())) return;
            main.post(() -> {
                try {
                    Activity owner = screen.get();
                    if (owner != null) owner.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(value)));
                }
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
        if ("interface.music.163.com".equals(url.getHost()) && "POST".equals(method) && url.getQuery() == null) {
            return Arrays.asList("/api/login/qrcode/unikey", "/api/login/qrcode/client/login").contains(path);
        }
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
            if ("interface.music.163.com".equals(url.getHost())) connection.setRequestProperty("User-Agent", CLI_UA);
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
            if (status == 200 && "interface.music.163.com".equals(url.getHost())
                    && "/api/login/qrcode/client/login".equals(url.getPath())) {
                JSONObject login = new JSONObject(body);
                if (login.optInt("code") == 803 && !login.optString("cookie").contains("MUSIC_U=")) {
                    StringBuilder cookies = new StringBuilder();
                    for (java.util.Map.Entry<String, java.util.List<String>> header : connection.getHeaderFields().entrySet()) {
                        if (!"Set-Cookie".equalsIgnoreCase(header.getKey())) continue;
                        for (String value : header.getValue()) {
                            String pair = value.split(";", 2)[0].trim();
                            if (!pair.contains("=") || pair.contains("\r") || pair.contains("\n")) continue;
                            if (cookies.length() > 0) cookies.append("; ");
                            cookies.append(pair);
                        }
                    }
                    if (cookies.length() > 0) login.put("cookie", cookies.toString());
                    body = login.toString();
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

    /* Direct mode: community weapi encryption happens here so cookies and keys never enter the page. */
    @JavascriptInterface public void weapi(String encoded) {
        if (closed || encoded == null || encoded.length() > 100000) return;
        workers.execute(() -> performWeapi(encoded));
    }

    private void performWeapi(String encoded) {
        String id = "";
        HttpsURLConnection connection = null;
        JSONObject result = new JSONObject();
        try {
            JSONObject input = new JSONObject(encoded);
            id = input.getString("id");
            if (!id.matches("[a-f0-9]{32}")) throw new Exception();
            String path = input.getString("path");
            if (!WEAPI_PATHS.contains(path)) throw new Exception();
            String params = input.getString("params");
            String cookie = input.optString("cookie", "");
            String csrf = input.optString("csrf", "");
            if (params.length() > 50000 || cookie.length() > 8000 || csrf.length() > 200) throw new Exception();
            if (cookie.contains("\r") || cookie.contains("\n") || csrf.contains("\r") || csrf.contains("\n")) throw new Exception();
            params = new JSONObject(params).put("csrf_token", csrf).toString();
            if (closed || cancelled.contains(id)) return;
            URL url = new URL("https://music.163.com/weapi/" + path
                + "?csrf_token=" + URLEncoder.encode(csrf, "UTF-8"));
            connection = (HttpsURLConnection) url.openConnection();
            active.put(id, connection);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(20000);
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/x-www-form-urlencoded;charset=UTF-8");
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("User-Agent", DESKTOP_UA);
            connection.setRequestProperty("Referer", "https://music.163.com/");
            if (!cookie.isEmpty()) connection.setRequestProperty("Cookie", cookie);
            connection.setDoOutput(true);
            try (java.io.OutputStream output = connection.getOutputStream()) {
                output.write(weapiBody(params).getBytes(StandardCharsets.UTF_8));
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
            try { result.put("error", "NetEase direct request failed. Check network access and try again."); }
            catch (Exception ignored) { /* Fixed message only. */ }
        } finally {
            if (connection != null) connection.disconnect();
            active.remove(id);
            if (!closed && !cancelled.remove(id) && id.matches("[a-f0-9]{32}")) deliver(id, result);
        }
    }

    private String weapiBody(String paramsJson) throws Exception {
        StringBuilder secret = new StringBuilder(16);
        for (int i = 0; i < 16; i++) secret.append(SECRET_ALPHABET[random.nextInt(SECRET_ALPHABET.length)]);
        String secretKey = secret.toString();
        String first = aesCbcBase64(paramsJson, WEAPI_KEY);
        String second = aesCbcBase64(first, secretKey);
        String encSecKey = rsaHex(new StringBuilder(secretKey).reverse().toString());
        return "params=" + URLEncoder.encode(second, "UTF-8") + "&encSecKey=" + encSecKey;
    }

    private static String aesCbcBase64(String text, String key) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "AES"),
            new IvParameterSpec(WEAPI_IV.getBytes(StandardCharsets.UTF_8)));
        return Base64.encodeToString(cipher.doFinal(text.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
    }

    private static String rsaHex(String text) throws Exception {
        BigInteger modulus = new BigInteger(WEAPI_MODULUS, 16);
        BigInteger exponent = new BigInteger("010001", 16);
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        int length = (modulus.bitLength() + 7) / 8;
        if (data.length > length) throw new Exception();
        BigInteger encrypted = new BigInteger(1, data).modPow(exponent, modulus);
        String hex = encrypted.toString(16);
        StringBuilder padded = new StringBuilder(length * 2);
        for (int i = hex.length(); i < length * 2; i++) padded.append('0');
        padded.append(hex);
        return padded.toString();
    }

    private void deliver(String id, JSONObject result) {
        String payload = Base64.encodeToString(result.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
        main.post(() -> {
            if (!closed && LocalAssets.HOME.equals(web.getUrl())) {
                web.evaluateJavascript("window.IFMusicNativeResult?.('" + id + "','" + payload + "')", null);
            }
        });
    }

    void close() {
        closed = true;
        signIn.close();
        for (HttpsURLConnection connection : active.values()) connection.disconnect();
        workers.shutdownNow();
        active.clear();
        cancelled.clear();
    }
}
