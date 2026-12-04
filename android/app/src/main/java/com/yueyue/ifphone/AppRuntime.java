package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Context;
import android.content.MutableContextWrapper;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.util.concurrent.atomic.AtomicBoolean;

/** One model/tool/store instance survives the screen while a foreground operation owns it. */
final class AppRuntime {
    private static AppRuntime instance;
    private final Context app;
    private final MutableContextWrapper context;
    final WebView web;
    final ReplyNotifications replies;
    final RuntimeUiBindings ui;
    final CallModelBridge callModel;
    final NativeCallBridge calls;
    private final McpTransport mcp;
    private final ShareImport shareImport;
    private final MusicTransport music;
    private Activity screen;
    private boolean pageStarted;
    private int retainers;
    private final Handler main = new Handler(Looper.getMainLooper());

    static AppRuntime get(Context context) {
        if (instance == null) instance = new AppRuntime(context.getApplicationContext());
        return instance;
    }

    /** Deliver appointment changes to an existing screen/runtime without starting a second host. */
    static void invitationChanged() {
        new Handler(Looper.getMainLooper()).post(() -> {
            AppRuntime selected = instance;
            if (selected != null && LocalAssets.HOME.equals(selected.web.getUrl())) {
                selected.web.evaluateJavascript("window.IFScheduledCalls?.sync()", null);
            }
        });
    }

    private AppRuntime(Context app) {
        this.app = app;
        context = new MutableContextWrapper(app);
        web = new WebView(context);
        web.setBackgroundColor(0xffb4c7bc);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(false);
        ui = new RuntimeUiBindings(web);
        callModel = new CallModelBridge(this, web);
        web.addJavascriptInterface(callModel, "IFAndroidCallModel");
        calls = new NativeCallBridge(this, app, web, () -> screen);
        web.addJavascriptInterface(calls, "IFAndroidCall");
        web.addJavascriptInterface(new CallInvitationBridge(app, () -> screen), "IFAndroidCallInvitation");
        replies = new ReplyNotifications(app, () -> screen, AppRuntime::releaseIfIdle);
        web.addJavascriptInterface(replies, "IFAndroidReplies");
        web.addJavascriptInterface(new CredentialStore(app), "IFAndroidCredentials");
        web.addJavascriptInterface(new BreakReminder.Bridge(app, () -> screen), "IFAndroidReminder");
        shareImport = new ShareImport(web);
        web.addJavascriptInterface(shareImport, "IFAndroidShareImport");
        mcp = new McpTransport(web);
        web.addJavascriptInterface(mcp, "IFAndroidMCP");
        music = new MusicTransport(app, web, () -> screen);
        web.addJavascriptInterface(music, "IFAndroidMusic");
        web.addJavascriptInterface(new MusicPlaybackBridge(this, app, web), "IFAndroidMusicPlayback");
        web.addJavascriptInterface(new ExternalMediaBridge(app), "IFAndroidMedia");
        LocalAssets assets = new LocalAssets(app.getAssets());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return LocalAssets.owns(request.getUrl()) ? assets.load(request.getUrl()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !LocalAssets.owns(request.getUrl());
            }
        });
    }

    void attach(Activity activity, FrameLayout parent, WebChromeClient client) {
        if (screen != null && screen != activity) detach(screen, true);
        screen = activity;
        context.setBaseContext(activity);
        if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
        parent.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ui.attach(activity, parent);
        web.setWebChromeClient(client);
        web.onResume();
        replies.background(false);
        if (!pageStarted) {
            pageStarted = true;
            web.loadUrl(LocalAssets.HOME);
        } else {
            web.evaluateJavascript("window.IFInlineLayout?.reattach()", null);
        }
    }

    void background(Activity owner, boolean value) {
        if (screen != owner) return;
        replies.background(value);
        if (!value || retainers > 0 || CallService.active() || replies.active()) web.onResume();
        else web.onPause();
        if (!value) web.evaluateJavascript("window.IFScheduledCalls?.sync()", null);
    }

    /** Keep pending call text alive until its asynchronous save has actually completed. */
    Runnable retainUntilSaved() {
        return retain();
    }

    /** One asynchronous operation keeps the shared runtime alive independently of its screen. */
    Runnable retain() {
        retainers++;
        AtomicBoolean released = new AtomicBoolean();
        return () -> {
            if (!released.compareAndSet(false, true)) return;
            main.post(() -> {
                retainers--;
                releaseIfIdle();
            });
        };
    }

    void detach(Activity activity, boolean retain) {
        if (screen != activity) return;
        ui.detach();
        music.detachScreen();
        screen = null;
        replies.background(true);
        web.setWebChromeClient(new WebChromeClient());
        if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
        context.setBaseContext(app);
        if (!retain) releaseIfIdle();
    }

    /** Main-thread only; ending a call never destroys a newly reattached screen. */
    static void releaseIfIdle() {
        AppRuntime selected = instance;
        if (selected == null || selected.screen != null || selected.retainers > 0
                || CallService.active() || selected.replies.active()) return;
        instance = null;
        selected.shareImport.close();
        selected.mcp.close();
        selected.music.close();
        selected.replies.dispose();
        selected.web.destroy();
    }
}
