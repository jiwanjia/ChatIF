package com.yueyue.ifphone;

import android.app.Activity;
import android.app.Dialog;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.function.Consumer;
import java.util.regex.Pattern;
import org.json.JSONObject;

final class NetEaseSignIn {
    private static final String ORIGIN = "https://music.163.com/";
    private static final String KEY = "if.credentials.v1.music.netease-local";
    private static final Pattern SESSION = Pattern.compile("(?:^|;\\s*)MUSIC_U=([^;]+)");
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Dialog dialog;
    private WebView page;
    private TextView status;
    private CookieManager cookies;
    private boolean previousCookiePolicy;
    private boolean finished;
    private long deadline;
    private String requestId;
    private Consumer<JSONObject> completion;

    void open(Activity activity, String id, Consumer<JSONObject> callback) {
        if (dialog != null) {
            callback.accept(result("A NetEase sign-in window is already open."));
            return;
        }
        requestId = id;
        completion = callback;
        finished = false;
        deadline = System.currentTimeMillis() + 300000;
        cookies = CookieManager.getInstance();
        previousCookiePolicy = cookies.acceptCookie();
        cookies.setAcceptCookie(true);
        dialog = new Dialog(activity);
        LinearLayout layout = new LinearLayout(activity);
        layout.setOrientation(LinearLayout.VERTICAL);
        status = new TextView(activity);
        status.setPadding(20, 16, 20, 16);
        status.setText("NetEase · music.163.com — Sign in on the official page. IF saves this login on this device.");
        layout.addView(status);
        Button close = new Button(activity);
        close.setText("Close");
        close.setOnClickListener(view -> finish(result("Sign-in cancelled. Previous saved login was kept.")));
        layout.addView(close);
        page = new WebView(activity);
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        cookies.setAcceptThirdPartyCookies(page, true);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                boolean allowed = "https".equals(uri.getScheme()) && host != null
                    && (host.equals("163.com") || host.endsWith(".163.com"));
                if (!allowed) status.setText("Use the official web sign-in on this page. External app links are not opened.");
                return !allowed;
            }
        });
        layout.addView(page, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        dialog.setContentView(layout);
        dialog.setOnCancelListener(value -> finish(result("Sign-in cancelled. Previous saved login was kept.")));
        dialog.show();
        dialog.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        page.loadUrl(ORIGIN + "#/login");
        handler.post(new Runnable() {
            @Override public void run() {
                if (finished) return;
                String raw = cookies.getCookie(ORIGIN);
                if (raw != null && SESSION.matcher(raw).find()) {
                    if (save(activity, raw)) {
                        finish(result(null));
                        return;
                    }
                    status.setText("Signed in to NetEase, but IF could not save the login. Keep this window open; saving will retry.");
                }
                if (System.currentTimeMillis() >= deadline) {
                    finish(result("Sign-in timed out. Start Sign in again; previous saved login was kept."));
                    return;
                }
                handler.postDelayed(this, 1000);
            }
        });
    }

    private boolean save(Activity activity, String raw) {
        if (raw.length() > 8000 || raw.contains("\r") || raw.contains("\n")) return false;
        try {
            CredentialStore store = new CredentialStore(activity);
            JSONObject saved = new JSONObject(store.read(KEY));
            String state = saved.optString("status");
            if (!state.equals("ok") && !state.equals("missing")) return false;
            JSONObject value = state.equals("ok") ? new JSONObject(saved.getString("value")) : new JSONObject();
            value.put("cookie", raw).put("nickname", "").put("loginKey", "").put("loginExpiresAt", 0);
            String encoded = value.toString();
            if (!store.set(KEY, encoded)) return false;
            JSONObject verified = new JSONObject(store.read(KEY));
            return verified.optString("status").equals("ok") && encoded.equals(verified.optString("value"));
        } catch (Exception error) {
            return false;
        }
    }

    private JSONObject result(String error) {
        JSONObject result = new JSONObject();
        try {
            if (error == null) result.put("signedIn", true);
            else result.put("error", error);
        } catch (Exception ignored) { }
        return result;
    }

    void cancel(String id) {
        if (id.equals(requestId) && dialog != null) finish(result("Sign-in cancelled. Previous saved login was kept."));
    }

    void close() {
        if (dialog != null) finish(result("Sign-in window closed. Previous saved login was kept."));
    }

    private void finish(JSONObject result) {
        if (finished) return;
        finished = true;
        handler.removeCallbacksAndMessages(null);
        if (page != null) {
            page.stopLoading();
            page.destroy();
            page = null;
        }
        if (dialog != null) dialog.dismiss();
        dialog = null;
        cookies.setAcceptCookie(previousCookiePolicy);
        Consumer<JSONObject> callback = completion;
        completion = null;
        if (callback != null) callback.accept(result);
    }
}
