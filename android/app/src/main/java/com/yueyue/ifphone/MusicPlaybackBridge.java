package com.yueyue.ifphone;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.net.URI;
import org.json.JSONObject;

/** A memory-only stream handoff; playlist/provider ownership remains in the one JS runtime. */
public final class MusicPlaybackBridge {
    private final AppRuntime runtime;
    private final Context context;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Runnable release;
    private long revision;

    MusicPlaybackBridge(AppRuntime runtime, Context context, WebView web) {
        this.runtime = runtime;
        this.context = context;
        this.web = web;
    }

    @JavascriptInterface public void load(String json) {
        if (json == null || json.length() > 24000) return;
        main.post(() -> {
            try {
                JSONObject value = new JSONObject(json);
                long token = value.getLong("revision");
                if (token < revision || token < 1 || token > 9007199254740991L) return;
                revision = token;
                String url = value.optString("url");
                String title = value.optString("title", "IF music");
                String artist = value.optString("artist");
                if (title.length() > 300 || artist.length() > 300 || url.length() > 20000) throw new IllegalArgumentException();
                if (!url.isEmpty()) {
                    URI source = new URI(url);
                    if (!"https".equals(source.getScheme()) || source.getHost() == null || source.getUserInfo() != null) throw new IllegalArgumentException();
                }
                if (release == null) release = runtime.retain();
                web.onResume();
                MusicPlaybackService.begin(context, this, revision, url, title, artist);
            } catch (Exception error) {
                event(revision, "error", false, 0, 0);
                if (!MusicPlaybackService.owns(this)) closed();
            }
        });
    }

    @JavascriptInterface public void command(long token, String action, double seconds) {
        if (action == null || action.length() > 12 || !Double.isFinite(seconds)) return;
        main.post(() -> { if (token == revision) MusicPlaybackService.command(this, token, action, seconds); });
    }

    void event(long token, String type, boolean playing, double position, double duration) {
        if (token != revision) return;
        try {
            String value = new JSONObject().put("revision", token).put("type", type).put("playing", playing)
                .put("position", position).put("duration", duration).toString();
            if (LocalAssets.HOME.equals(web.getUrl())) web.evaluateJavascript("window.IFMusicPlayback?.receive(" + value + ")", null);
        } catch (org.json.JSONException ignored) { /* Fixed metadata only; stream URLs never enter state events. */ }
    }

    void step(int direction) {
        if (LocalAssets.HOME.equals(web.getUrl())) {
            web.evaluateJavascript("window.IFMusicPlayer?.step(" + direction + ")", null);
        }
    }

    void refresh() {
        if (LocalAssets.HOME.equals(web.getUrl())) {
            web.evaluateJavascript("(()=>{const p=window.IFMusicPlayer,s=p?.snapshot();if(s?.current)p.select(s.current,s.queue);})()", null);
        }
    }

    void closed() {
        event(revision, "stopped", false, 0, 0);
        if (release != null) {
            Runnable held = release;
            release = null;
            held.run();
        }
    }
}
