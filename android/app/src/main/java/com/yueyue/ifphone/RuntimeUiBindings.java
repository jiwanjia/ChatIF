package com.yueyue.ifphone;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import java.util.function.Consumer;

/** Stable JavaScript objects forward only to the currently attached screen. */
public final class RuntimeUiBindings {
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile long generation;
    private ConversationFiles files;
    private InlineComponents inline;
    private WuxiangInterface wuxiang;

    RuntimeUiBindings(WebView web) {
        this.web = web;
        web.addJavascriptInterface(new Files(), "IFAndroidFiles");
        web.addJavascriptInterface(new Inline(), "IFAndroidInline");
        web.addJavascriptInterface(new Wuxiang(), "IFAndroidWuxiang");
    }

    void attach(Activity activity, FrameLayout parent) {
        generation++;
        files = new ConversationFiles(activity);
        inline = new InlineComponents(activity, web, parent);
        wuxiang = new WuxiangInterface(activity, web, files);
    }

    ConversationFiles files() { return files; }

    void detach() {
        generation++;
        if (files != null) files.close();
        if (inline != null) inline.dispose();
        if (wuxiang != null) wuxiang.screenClosed();
        files = null;
        inline = null;
        wuxiang = null;
    }

    private void withFiles(Consumer<ConversationFiles> action) {
        long owner = generation;
        main.post(() -> { if (owner == generation && files != null) action.accept(files); });
    }

    private void withInline(Consumer<InlineComponents> action) {
        long owner = generation;
        main.post(() -> { if (owner == generation && inline != null) action.accept(inline); });
    }

    private void withWuxiang(Consumer<WuxiangInterface> action) {
        long owner = generation;
        main.post(() -> { if (owner == generation && wuxiang != null) action.accept(wuxiang); });
    }

    // These classes must be public: WebView invokes annotated methods reflectively.
    public final class Files {
        @JavascriptInterface public void exportConversation(String json) { withFiles(value -> value.exportConversation(json)); }
        @JavascriptInterface public void exportMusicPlaylist(String json) { withFiles(value -> value.exportMusicPlaylist(json)); }
        @JavascriptInterface public void exportPromptBooks(String json) { withFiles(value -> value.exportPromptBooks(json)); }
        @JavascriptInterface public void exportWuxiangInterface(String json) { withFiles(value -> value.exportWuxiangInterface(json)); }
    }

    public final class Inline {
        @JavascriptInterface public void open(String key, String html) { withInline(value -> value.open(key, html)); }
        @JavascriptInterface public void layout(String key, String json) { withInline(value -> value.layout(key, json)); }
        @JavascriptInterface public void close(String key) { withInline(value -> value.close(key)); }
    }

    public final class Wuxiang {
        @JavascriptInterface public void open(String key, String html) { withWuxiang(value -> value.open(key, html)); }
        @JavascriptInterface public void openComponent(String key, String html) { withWuxiang(value -> value.openComponent(key, html)); }
        @JavascriptInterface public void reply(String key, String json) { withWuxiang(value -> value.reply(key, json)); }
        @JavascriptInterface public void close(String key) { withWuxiang(value -> value.close(key)); }
    }
}
