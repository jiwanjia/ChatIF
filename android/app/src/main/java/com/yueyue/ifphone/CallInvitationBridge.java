package com.yueyue.ifphone;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import java.util.function.Supplier;
import org.json.JSONObject;

/** Saved appointment operations, separate from microphone/model session ownership. */
public final class CallInvitationBridge {
    private final Context context;
    private final Supplier<Activity> screen;

    CallInvitationBridge(Context context, Supplier<Activity> screen) {
        this.context = context;
        this.screen = screen;
    }

    private boolean notificationsAllowed() {
        return context.getSystemService(NotificationManager.class).areNotificationsEnabled()
            && (Build.VERSION.SDK_INT < 33 || context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED);
    }

    @JavascriptInterface public String state() {
        try { return CallInvitation.read(context).put("exactAllowed", CallInvitation.exactAllowed(context))
            .put("notificationsAllowed", notificationsAllowed()).toString(); }
        catch (Exception error) { return "{\"error\":\"The call appointment could not be read.\"}"; }
    }

    @JavascriptInterface public String schedule(String json) {
        return request(json, false);
    }

    @JavascriptInterface public String call(String json) {
        return request(json, true);
    }

    private String request(String json, boolean immediate) {
        try {
            if (json == null || json.length() > 4000) throw new IllegalArgumentException("Invalid call appointment.");
            if (!notificationsAllowed()) throw new IllegalStateException("Allow IF notifications from Phone before scheduling a call.");
            JSONObject value = new JSONObject(json);
            return (immediate ? CallInvitation.call(context, value) : CallInvitation.schedule(context, value)).toString();
        } catch (Exception error) { return failure(error); }
    }

    @JavascriptInterface public String cancel(String id, String contactId) {
        try { CallInvitation.cancel(context, id, contactId); return state(); }
        catch (Exception error) { return failure(error); }
    }

    @JavascriptInterface public void permissions() {
        new Handler(Looper.getMainLooper()).post(() -> {
            Activity current = screen.get();
            if (current == null) return;
            if (Build.VERSION.SDK_INT >= 33 && current.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                current.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 83);
            } else if (!notificationsAllowed()) {
                current.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName()));
            } else if (Build.VERSION.SDK_INT >= 31 && !CallInvitation.exactAllowed(context)) {
                current.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + context.getPackageName())));
            }
        });
    }

    private String failure(Exception error) {
        try { return new JSONObject().put("error", error.getMessage() == null ? "Call appointment failed." : error.getMessage()).toString(); }
        catch (org.json.JSONException ignored) { return "{\"error\":\"Call appointment failed.\"}"; }
    }
}
