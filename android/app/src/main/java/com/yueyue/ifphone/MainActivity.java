package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public final class MainActivity extends Activity {
    private WebView web;
    private ConversationFiles files;
    private McpTransport mcp;
    private ShareImport shareImport;
    private MusicTransport music;
    private ExternalMediaBridge externalMedia;
    private WuxiangInterface wuxiang;
    private InlineComponents inline;
    private ReplyNotifications replies;
    private PermissionRequest microphoneRequest;
    private static final int MICROPHONE = 20;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(android.graphics.Color.TRANSPARENT);
        getWindow().setNavigationBarColor(0xfffaf8f2);
        getWindow().getDecorView().setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
            | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        web = new WebView(this);
        web.setBackgroundColor(0xffb4c7bc);
        KeyboardLayout content = new KeyboardLayout(this);
        content.addView(web, new android.widget.FrameLayout.LayoutParams(
            android.view.ViewGroup.LayoutParams.MATCH_PARENT,
            android.view.ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(content);
        inline = new InlineComponents(this, web, content);
        web.addJavascriptInterface(inline, "IFAndroidInline");
        replies = new ReplyNotifications(this);
        web.addJavascriptInterface(replies, "IFAndroidReplies");
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // The system picker grants access only to files explicitly selected by the user.
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(false);
        files = new ConversationFiles(this);
        wuxiang = new WuxiangInterface(this, web, files);
        web.addJavascriptInterface(wuxiang, "IFAndroidWuxiang");
        web.addJavascriptInterface(files, "IFAndroidFiles");
        shareImport = new ShareImport(web);
        web.addJavascriptInterface(shareImport, "IFAndroidShareImport");
        web.addJavascriptInterface(new CredentialStore(this), "IFAndroidCredentials");
        web.addJavascriptInterface(new BreakReminder.Bridge(this), "IFAndroidReminder");
        mcp = new McpTransport(web);
        web.addJavascriptInterface(mcp, "IFAndroidMCP");
        music = new MusicTransport(this, web);
        web.addJavascriptInterface(music, "IFAndroidMusic");
        externalMedia = new ExternalMediaBridge(this);
        web.addJavascriptInterface(externalMedia, "IFAndroidMedia");
        LocalAssets assets = new LocalAssets(getAssets());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return LocalAssets.owns(request.getUrl()) ? assets.load(request.getUrl()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !LocalAssets.owns(request.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> requestMicrophone(request));
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (microphoneRequest == request) microphoneRequest = null;
            }
            @Override public boolean onShowFileChooser(WebView view,
                    android.webkit.ValueCallback<Uri[]> callback, FileChooserParams params) {
                return files.choose(callback, params);
            }
        });
        web.loadUrl(LocalAssets.HOME);
    }

    private void requestMicrophone(PermissionRequest request) {
        String[] resources = request.getResources();
        if (!LocalAssets.owns(request.getOrigin()) || resources.length != 1
                || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        if (microphoneRequest != null) microphoneRequest.deny();
        microphoneRequest = request;
        requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MICROPHONE);
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode != MICROPHONE || microphoneRequest == null) return;
        PermissionRequest request = microphoneRequest;
        microphoneRequest = null;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            request.deny();
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        files.result(request, result, data);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(() => { if (document.querySelector('.little-room')?.dataset.phase !== 'open') return false; document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'})); return true; })()",
            handled -> { if (!"true".equals(handled)) moveTaskToBack(true); });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("window.IFChatVoice?.close()", null);
        replies.background(true);
        if (!replies.active()) web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (replies != null) replies.background(false);
    }

    @Override protected void onDestroy() {
        if (microphoneRequest != null) microphoneRequest.deny();
        microphoneRequest = null;
        files.close();
        inline.dispose();
        replies.dispose();
        web.removeJavascriptInterface("IFAndroidInline");
        web.removeJavascriptInterface("IFAndroidReplies");
        shareImport.close();
        web.removeJavascriptInterface("IFAndroidShareImport");
        mcp.close();
        music.close();
        wuxiang.dispose();
        web.removeJavascriptInterface("IFAndroidWuxiang");
        web.removeJavascriptInterface("IFAndroidMusic");
        web.removeJavascriptInterface("IFAndroidMedia");
        externalMedia = null;
        web.removeJavascriptInterface("IFAndroidCredentials");
        web.removeJavascriptInterface("IFAndroidReminder");
        web.removeJavascriptInterface("IFAndroidMCP");
        web.removeJavascriptInterface("IFAndroidFiles");
        web.destroy();
        super.onDestroy();
    }
}
