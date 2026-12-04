package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import java.util.function.Consumer;

public final class MainActivity extends Activity {
    private WebView web;
    private AppRuntime runtime;
    private PermissionRequest microphoneRequest;
    private static final int MICROPHONE = 20;
    private Consumer<Boolean> callMicrophone;
    private static final int CALL_MICROPHONE = 21;

    void requestCallMicrophone(Consumer<Boolean> result) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            result.accept(true);
            return;
        }
        if (callMicrophone != null) { result.accept(false); return; }
        callMicrophone = result;
        requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, CALL_MICROPHONE);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(android.graphics.Color.TRANSPARENT);
        getWindow().setNavigationBarColor(0xfffaf8f2);
        getWindow().getDecorView().setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
            | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        runtime = AppRuntime.get(this);
        web = runtime.web;
        KeyboardLayout content = new KeyboardLayout(this);
        setContentView(content);
        runtime.attach(this, content, new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> requestMicrophone(request));
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (microphoneRequest == request) microphoneRequest = null;
            }
            @Override public boolean onShowFileChooser(WebView view,
                    android.webkit.ValueCallback<Uri[]> callback, FileChooserParams params) {
                ConversationFiles files = runtime.ui.files();
                if (files != null) return files.choose(callback, params);
                callback.onReceiveValue(null);
                return true;
            }
        });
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
        if (requestCode == CALL_MICROPHONE) {
            Consumer<Boolean> callback = callMicrophone;
            callMicrophone = null;
            if (callback != null) callback.accept(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
            return;
        }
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
        ConversationFiles files = runtime.ui.files();
        if (files != null) files.result(request, result, data);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(() => { if (document.querySelector('.little-room')?.dataset.phase !== 'open') return false; document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'})); return true; })()",
            handled -> { if (!"true".equals(handled)) moveTaskToBack(true); });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("window.IFChatVoice?.close()", null);
        runtime.background(this, true);
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (runtime != null) runtime.background(this, false);
    }

    @Override protected void onDestroy() {
        if (callMicrophone != null) callMicrophone.accept(false);
        callMicrophone = null;
        if (microphoneRequest != null) microphoneRequest.deny();
        microphoneRequest = null;
        if (runtime != null) runtime.detach(this, isChangingConfigurations());
        super.onDestroy();
    }
}
