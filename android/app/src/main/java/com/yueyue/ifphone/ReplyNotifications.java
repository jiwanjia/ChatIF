package com.yueyue.ifphone;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
import java.util.HashSet;
import java.util.Set;

/** Tracks concurrent user-started conversations; completion alerts contain no message text. */
final class ReplyNotifications {
    private final Activity activity;
    private final Set<String> active = new HashSet<>();
    private boolean background;
    private boolean asked;
    private static final String CHANNEL = "if.replies";

    ReplyNotifications(Activity activity) { this.activity = activity; }
    boolean active() { return !active.isEmpty(); }
    void background(boolean value) { background = value; }

    @JavascriptInterface public void begin(String key) {
        if (key == null || key.length() > 100) return;
        activity.runOnUiThread(() -> {
            if (active.isEmpty()) activity.startForegroundService(new Intent(activity, ReplyService.class));
            active.add(key);
            if (!asked && Build.VERSION.SDK_INT >= 33
                    && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                asked = true;
                activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 81);
            }
        });
    }

    @JavascriptInterface public void end(String key) {
        activity.runOnUiThread(() -> {
            active.remove(key);
            if (active.isEmpty()) activity.stopService(new Intent(activity, ReplyService.class));
        });
    }

    @JavascriptInterface public void saved(String name) {
        final String title = name == null ? "Companion" : name.substring(0, Math.min(name.length(), 100));
        activity.runOnUiThread(() -> {
            if (!background) return;
            if (Build.VERSION.SDK_INT >= 33
                    && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
            NotificationManager manager = (NotificationManager)activity.getSystemService(Activity.NOTIFICATION_SERVICE);
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "New replies", NotificationManager.IMPORTANCE_HIGH));
            PendingIntent open = PendingIntent.getActivity(activity, 81,
                new Intent(activity, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            manager.notify(title.hashCode(), new Notification.Builder(activity, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_email).setContentTitle(title + " replied")
                .setContentText("Your new message is saved in IF.").setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentIntent(open).setAutoCancel(true).build());
        });
    }

    void dispose() {
        active.clear();
        activity.stopService(new Intent(activity, ReplyService.class));
    }
}
