package com.yueyue.ifphone;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/** Tracks concurrent user-started conversations; completion alerts contain no message text. */
final class ReplyNotifications {
    private final Context context;
    private final Supplier<Activity> screen;
    private final Runnable idle;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Set<String> active = ConcurrentHashMap.newKeySet();
    private boolean serviceStarted;
    private boolean background;
    private boolean asked;
    private static final String CHANNEL = "if.replies";

    ReplyNotifications(Context context, Supplier<Activity> screen, Runnable idle) {
        this.context = context;
        this.screen = screen;
        this.idle = idle;
    }
    boolean active() { return !active.isEmpty(); }
    void background(boolean value) { background = value; }

    @JavascriptInterface public void begin(String key) {
        if (key == null || key.length() > 100) return;
        // Visible immediately to screen destruction, before the main-thread service task runs.
        active.add(key);
        main.post(() -> {
            if (!serviceStarted && !active.isEmpty()) {
                context.startForegroundService(new Intent(context, ReplyService.class));
                serviceStarted = true;
            }
            Activity activity = screen.get();
            if (!asked && Build.VERSION.SDK_INT >= 33
                    && activity != null && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                asked = true;
                activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 81);
            }
        });
    }

    @JavascriptInterface public void end(String key) {
        main.post(() -> {
            active.remove(key);
            if (active.isEmpty()) {
                context.stopService(new Intent(context, ReplyService.class));
                serviceStarted = false;
            }
            idle.run();
        });
    }

    @JavascriptInterface public void saved(String name) {
        final String title = name == null ? "Companion" : name.substring(0, Math.min(name.length(), 100));
        main.post(() -> {
            if (!background) return;
            if (Build.VERSION.SDK_INT >= 33
                    && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
            NotificationManager manager = (NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE);
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "New replies", NotificationManager.IMPORTANCE_HIGH));
            PendingIntent open = PendingIntent.getActivity(context, 81,
                new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            manager.notify(title.hashCode(), new Notification.Builder(context, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_email).setContentTitle(title + " replied")
                .setContentText("Your new message is saved in IF.").setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentIntent(open).setAutoCancel(true).build());
        });
    }

    void dispose() {
        active.clear();
        context.stopService(new Intent(context, ReplyService.class));
    }
}
