package com.yueyue.ifphone;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import java.io.ByteArrayInputStream;
import org.json.JSONObject;

/** A separate WebView: imported scripts never share the privileged host's Java objects. */
final class WuxiangInterface {
    private final Activity activity;
    private final WebView host;
    private final ConversationFiles files;
    private WebView page;
    private Dialog dialog;
    private String session;
    private boolean notifyDismiss;

    WuxiangInterface(Activity activity, WebView host, ConversationFiles files) {
        this.activity = activity;
        this.host = host;
        this.files = files;
    }

    @JavascriptInterface public void open(String key, String html) {
        show(key, html, false);
    }

    @JavascriptInterface public void openComponent(String key, String html) {
        show(key, html, true);
    }

    private void show(String key, String html, boolean component) {
        if (key == null || key.length() > 80 || html == null || html.length() > 2 * 1024 * 1024) return;
        activity.runOnUiThread(() -> {
            dispose();
            session = key;
            notifyDismiss = true;
            dialog = new Dialog(activity, android.R.style.Theme_DeviceDefault_Light_NoActionBar);
            LinearLayout layout = new LinearLayout(activity);
            layout.setOrientation(LinearLayout.VERTICAL);
            layout.setBackgroundColor(0xfff6f6ef);
            LinearLayout toolbar = new LinearLayout(activity);
            Button back = new Button(activity);
            back.setText(component ? "Close preview" : "Default interface");
            back.setOnClickListener(view -> { if (dialog != null) dialog.dismiss(); });
            toolbar.addView(back);
            Button export = new Button(activity);
            export.setText("Export settings");
            export.setOnClickListener(view -> callback("nativeExport", key));
            if (!component) toolbar.addView(export);
            if (!component) layout.addView(toolbar);
            page = new WebView(activity);
            page.setBackgroundColor(Color.TRANSPARENT);
            page.getSettings().setJavaScriptEnabled(true);
            page.getSettings().setAllowFileAccess(false);
            page.getSettings().setAllowContentAccess(true);
            page.getSettings().setDomStorageEnabled(false);
            page.getSettings().setBlockNetworkLoads(true);
            page.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
            page.getSettings().setSupportMultipleWindows(false);
            if (!component) page.addJavascriptInterface(new PageBridge(key), "IFWuxiangPage");
            page.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return true;
                }
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
                }
            });
            page.setWebChromeClient(new WebChromeClient() {
                @Override public void onPermissionRequest(PermissionRequest request) {
                    activity.runOnUiThread(request::deny);
                }
                @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                        FileChooserParams params) {
                    if (!component) return files.choose(callback, params);
                    callback.onReceiveValue(null);
                    return true;
                }
            });
            layout.addView(page, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
            android.widget.FrameLayout overlay = new android.widget.FrameLayout(activity);
            overlay.addView(layout, new android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            if (component) {
                float density = activity.getResources().getDisplayMetrics().density;
                android.widget.TextView close = new android.widget.TextView(activity);
                close.setText("×");
                close.setTextSize(24);
                close.setTextColor(0xff43564c);
                close.setGravity(android.view.Gravity.CENTER);
                close.setContentDescription("Close preview");
                GradientDrawable circle = new GradientDrawable();
                circle.setColor(0xeef6f6ef);
                circle.setShape(GradientDrawable.OVAL);
                close.setBackground(circle);
                close.setOnClickListener(view -> { if (dialog != null) dialog.dismiss(); });
                android.widget.FrameLayout.LayoutParams position = new android.widget.FrameLayout.LayoutParams((int)(32*density),(int)(32*density),android.view.Gravity.TOP | android.view.Gravity.END);
                position.setMargins((int)(10*density),(int)(10*density),(int)(10*density),0);
                overlay.addView(close,position);
            }
            dialog.setContentView(overlay);
            dialog.setOnDismissListener(value -> {
                boolean notify = notifyDismiss;
                releasePage();
                if (notify) callback("nativeClosed", key);
            });
            dialog.show();
            if (component) {
                float density = activity.getResources().getDisplayMetrics().density;
                GradientDrawable background = new GradientDrawable();
                background.setColor(0xfff6f6ef);
                background.setCornerRadius(22 * density);
                layout.setBackground(background);
                layout.setClipToOutline(true);
                dialog.getWindow().setBackgroundDrawableResource(android.R.color.transparent);
                dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND);
                dialog.getWindow().setDimAmount(0.45f);
                dialog.getWindow().setLayout((int) (activity.getResources().getDisplayMetrics().widthPixels * 0.94f),
                    (int) (activity.getResources().getDisplayMetrics().heightPixels * 0.84f));
            } else {
                dialog.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
            }
            page.loadDataWithBaseURL("https://wuxiang-interface.invalid/", html, "text/html", "UTF-8", null);
        });
    }

    @JavascriptInterface public void reply(String key, String json) {
        if (key == null || json == null || json.length() > 4 * 1024 * 1024) return;
        activity.runOnUiThread(() -> {
            if (page == null || !key.equals(session)) return;
            // The payload is always a string literal, never executable source from the page.
            page.evaluateJavascript("window.__ifWuxiangReply?.(JSON.parse(" + JSONObject.quote(json) + "))", null);
        });
    }

    @JavascriptInterface public void close(String key) {
        activity.runOnUiThread(() -> { if (key != null && key.equals(session)) dispose(); });
    }

    private void callback(String method, String key) {
        host.evaluateJavascript("window.IFWorldbookInterface?." + method + "?.(" + JSONObject.quote(key) + ")", null);
    }

    private void releasePage() {
        if (page != null) {
            page.removeJavascriptInterface("IFWuxiangPage");
            page.stopLoading();
            if (page.getParent() instanceof ViewGroup) ((ViewGroup) page.getParent()).removeView(page);
            page.destroy();
            page = null;
        }
        dialog = null;
        session = null;
    }

    void screenClosed() {
        String key = session;
        dispose();
        if (key != null) callback("nativeClosed", key);
    }

    void dispose() {
        notifyDismiss = false;
        if (dialog != null) {
            dialog.setOnDismissListener(null);
            dialog.dismiss();
        }
        releasePage();
    }

    private final class PageBridge {
        private final String key;
        PageBridge(String key) { this.key = key; }

        @JavascriptInterface public void request(String json) {
            if (json == null || json.length() > 2200000) return;
            try {
                JSONObject value = new JSONObject(json);
                String method = value.optString("method");
                if (!method.equals("read") && !method.equals("saveBook") && !method.equals("saveLegacy")
                        && !method.equals("importSettings") && !method.equals("exportSettings")) return;
                if (value.optLong("id", -1) < 0) return;
            } catch (org.json.JSONException error) { return; }
            activity.runOnUiThread(() -> {
                if (page == null || !key.equals(session)) return;
                host.evaluateJavascript("window.IFWorldbookInterface?.nativeRequest?.(" + JSONObject.quote(key)
                    + "," + JSONObject.quote(json) + ")", null);
            });
        }
    }
}
