package com.yueyue.ifphone;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Serves only bundled assets under one stable HTTPS origin. */
final class LocalAssets {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String HOME = ORIGIN + "/index.html";
    private final AssetManager assets;

    LocalAssets(AssetManager assets) { this.assets = assets; }

    static boolean owns(Uri uri) {
        return "https".equals(uri.getScheme())
            && "appassets.androidplatform.net".equals(uri.getHost())
            && uri.getPort() == -1 && uri.getUserInfo() == null;
    }

    WebResourceResponse load(Uri uri) {
        String path = uri.getPath();
        if (path == null || path.contains("..") || path.contains("\\")) return missing();
        if (path.equals("/")) path = "/index.html";
        try {
            return new WebResourceResponse(mime(path), "UTF-8", 200, "OK",
                Collections.singletonMap("X-Content-Type-Options", "nosniff"),
                assets.open(path.substring(1)));
        } catch (IOException error) {
            return missing();
        }
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String path) {
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg")) return "image/jpeg";
        if (path.endsWith(".glb")) return "model/gltf-binary";
        if (path.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }
}
