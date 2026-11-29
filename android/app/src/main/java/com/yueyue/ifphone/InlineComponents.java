package com.yueyue.ifphone;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Rect;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** Inline views have no JavascriptInterface and cannot access the host's credentials or tools. */
final class InlineComponents {
    private final Activity activity;
    private final WebView host;
    private final FrameLayout parent;
    private final Map<String, WebView> pages = new HashMap<>();

    InlineComponents(Activity activity, WebView host, FrameLayout parent) {
        this.activity = activity;
        this.host = host;
        this.parent = parent;
    }

    @JavascriptInterface public void open(String key, String html) {
        if (key == null || key.length() > 80 || html == null || html.length() > 2100000) return;
        activity.runOnUiThread(() -> {
            if (pages.containsKey(key)) return;
            WebView page = new InlineView();
            pages.put(key, page);
            page.setBackgroundColor(Color.TRANSPARENT);
            page.getSettings().setJavaScriptEnabled(true);
            page.getSettings().setAllowFileAccess(false);
            page.getSettings().setAllowContentAccess(false);
            page.getSettings().setDomStorageEnabled(false);
            page.getSettings().setBlockNetworkLoads(true);
            page.getSettings().setSupportMultipleWindows(false);
            page.setVisibility(android.view.View.INVISIBLE);
            page.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
                }
                @Override public void onPageFinished(WebView view, String url) {
                    view.evaluateJavascript("(()=>{const report=()=>console.log('IF_HEIGHT:'+Math.ceil(document.body.getBoundingClientRect().height+parseFloat(getComputedStyle(document.body).marginTop)+parseFloat(getComputedStyle(document.body).marginBottom)));new ResizeObserver(report).observe(document.body);report()})()", null);
                }
            });
            page.setWebChromeClient(new WebChromeClient() {
                @Override public boolean onConsoleMessage(ConsoleMessage message) {
                    if (!message.message().startsWith("IF_HEIGHT:")) return true;
                    try {
                        double height = Double.parseDouble(message.message().substring(10));
                        if (Double.isFinite(height) && height >= 0 && pages.get(key) == page) {
                            host.evaluateJavascript("window.IFInlineLayout?.resized(" + JSONObject.quote(key) + "," + Math.min(32000, height) + ")", null);
                        }
                    } catch (NumberFormatException ignored) { }
                    return true;
                }
            });
            parent.addView(page, new FrameLayout.LayoutParams(1, 1));
            page.loadDataWithBaseURL("https://if-component.invalid/", html, "text/html", "UTF-8", null);
        });
    }

    @JavascriptInterface public void layout(String key, String geometry) {
        if (geometry == null || geometry.length() > 2000) return;
        try {
            JSONObject value = new JSONObject(geometry);
            double scale = value.getDouble("scale");
            double x = value.getDouble("x");
            double y = value.getDouble("y");
            double width = value.getDouble("width");
            double height = value.getDouble("height");
            double top = value.getDouble("top");
            double bottom = value.getDouble("bottom");
            boolean visible = value.getBoolean("visible");
            if (!Double.isFinite(scale + x + y + width + height + top + bottom)
                    || scale <= 0 || scale > 8 || width < 0 || width > 4000 || height < 0 || height > 40000) return;
            activity.runOnUiThread(() -> {
                WebView page = pages.get(key);
                if (page == null) return;
                // CSS zoom and devicePixelRatio are already reflected in the host client rect.
                FrameLayout.LayoutParams box = new FrameLayout.LayoutParams(Math.max(1,(int)(width*scale)), Math.max(1,(int)(height*scale)));
                box.leftMargin = (int)(x*scale);
                box.topMargin = (int)(y*scale);
                page.setLayoutParams(box);
                page.setClipBounds(new Rect(0, Math.max(0,(int)((top-y)*scale)), box.width, Math.min(box.height,(int)((bottom-y)*scale))));
                page.setVisibility(visible ? android.view.View.VISIBLE : android.view.View.INVISIBLE);
            });
        } catch (org.json.JSONException ignored) { }
    }

    @JavascriptInterface public void close(String key) { activity.runOnUiThread(() -> release(key)); }

    private void release(String key) {
        WebView page = pages.remove(key);
        if (page == null) return;
        parent.removeView(page);
        page.stopLoading();
        page.destroy();
    }

    void dispose() { for (String key : new java.util.ArrayList<>(pages.keySet())) release(key); }

    private final class InlineView extends WebView {
        private float downX;
        private float downY;
        private float lastY;
        private boolean scrolling;
        InlineView() { super(activity); }

        @Override public boolean dispatchTouchEvent(android.view.MotionEvent event) {
            int action = event.getActionMasked();
            if (action == android.view.MotionEvent.ACTION_DOWN) {
                Rect clip = getClipBounds();
                if (clip != null && !clip.contains((int)event.getX(), (int)event.getY())) return false;
                downX = event.getRawX();
                downY = lastY = event.getRawY();
                scrolling = false;
            }
            if (action == android.view.MotionEvent.ACTION_MOVE) {
                float dy = event.getRawY() - downY;
                if (!scrolling && Math.abs(dy) > android.view.ViewConfiguration.get(activity).getScaledTouchSlop()
                        && Math.abs(dy) > Math.abs(event.getRawX() - downX)) {
                    scrolling = true;
                    android.view.MotionEvent cancel = android.view.MotionEvent.obtain(event);
                    cancel.setAction(android.view.MotionEvent.ACTION_CANCEL);
                    super.dispatchTouchEvent(cancel);
                    cancel.recycle();
                }
                if (scrolling) {
                    float delta = (lastY - event.getRawY()) / getResources().getDisplayMetrics().density;
                    host.evaluateJavascript("(()=>{const e=document.querySelector('.chat-message-scroll');if(e)e.scrollBy(0," + delta + "/(e.getBoundingClientRect().width/e.offsetWidth))})()", null);
                    lastY = event.getRawY();
                    return true;
                }
            }
            if (scrolling) return true;
            return super.dispatchTouchEvent(event);
        }
    }
}
