package com.yueyue.ifphone;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import java.util.function.Supplier;

/** One device-local break alarm; no exact-alarm or device-admin privileges. */
public final class BreakReminder extends BroadcastReceiver {
    private static final String CHANNEL = "if.breaks";
    private static final int ID = 71;
    private static final String DEADLINE = "break.deadline";

    private static PendingIntent alarm(Context context) {
        return PendingIntent.getBroadcast(context, ID, new Intent(context, BreakReminder.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationManager notifications(Context context) {
        return (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    @Override public void onReceive(Context context, Intent intent) {
        long deadline = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).getLong(DEADLINE, 0);
        if (deadline == 0 || deadline > System.currentTimeMillis()) return;
        if (Build.VERSION.SDK_INT >= 33
                && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        boolean focus = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).getString("mode", "short").equals("focus");
        context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).edit().remove(DEADLINE).apply();
        NotificationManager manager = notifications(context);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Timer reminders", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent open = PendingIntent.getActivity(context, ID,
            new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        manager.notify(ID, new Notification.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(focus ? "Focus complete" : "Your break is over")
            .setContentText(focus ? "Well done. Time for a little break." : "Return to IF for a little focus time.")
            .setContentIntent(open).setAutoCancel(true).build());
    }

    static final class Bridge {
        private final Context context;
        private final Supplier<Activity> screen;
        private final Handler main = new Handler(Looper.getMainLooper());

        Bridge(Context context, Supplier<Activity> screen) {
            this.context = context.getApplicationContext();
            this.screen = screen;
        }

        @JavascriptInterface public void schedule(double timestamp, String mode) {
            long deadline = (long) timestamp;
            long remaining = deadline - System.currentTimeMillis();
            if (remaining <= 0 || remaining > 180L * 60000) return;
            context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).edit().putLong(DEADLINE, deadline).putString("mode", "focus".equals(mode) ? "focus" : "short").apply();
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, deadline, alarm(context));
            if (Build.VERSION.SDK_INT >= 33
                    && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                main.post(() -> {
                    Activity current = screen.get();
                    if (current != null) current.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, ID);
                });
            }
        }

        @JavascriptInterface public void cancel() {
            context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).edit().remove(DEADLINE).apply();
            ((AlarmManager) context.getSystemService(Context.ALARM_SERVICE)).cancel(alarm(context));
            notifications(context).cancel(ID);
        }
    }
}
