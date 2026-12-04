package com.yueyue.ifphone;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

/** The user-accepted call owns its runtime beyond Activity and recent-task lifetimes. */
public final class CallService extends Service {
    interface Session extends AutoCloseable {
        String companionName();
        void start(Runnable ready, Runnable endCall) throws Exception;
        void failed(String message);
        /** Suspend/resume call audio for system focus changes without ending the session. */
        void audioFocus(boolean available);
        @Override void close();
    }

    private static final String CHANNEL = "if.calls";
    private static final String BEGIN = "com.yueyue.ifphone.CALL_BEGIN";
    private static final String END = "com.yueyue.ifphone.CALL_END";
    private static final int NOTIFICATION = 82;
    private static final AtomicReference<Prepared> reserved = new AtomicReference<>();
    private final Handler main = new Handler(Looper.getMainLooper());
    private Prepared current;
    private PowerManager.WakeLock wake;
    private CallAudioFocus audioFocus;
    private boolean started;

    static boolean active() { return reserved.get() != null; }

    /** Called after a visible user action and the microphone permission grant. */
    static void begin(Context context, Session session) {
        if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            throw new IllegalStateException("Allow microphone access before accepting the call.");
        }
        Prepared call = new Prepared(session);
        if (!reserved.compareAndSet(null, call)) throw new IllegalStateException("Another IF call is already active.");
        try {
            context.startForegroundService(new Intent(context, CallService.class).setAction(BEGIN).putExtra("call", call.id));
        } catch (RuntimeException error) {
            reserved.compareAndSet(call, null);
            session.close();
            throw new IllegalStateException("The system could not start the background call.");
        }
    }

    static void end(Context context) {
        Prepared call = reserved.get();
        if (call != null) context.startService(new Intent(context, CallService.class).setAction(END).putExtra("call", call.id));
    }

    @Override public void onCreate() {
        super.onCreate();
        current = reserved.get();
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Voice calls", NotificationManager.IMPORTANCE_LOW));
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Prepared selected = reserved.get();
        if (intent == null || selected == null || !selected.id.equals(intent.getStringExtra("call"))) {
            if (!started) stopSelf();
            return START_NOT_STICKY;
        }
        if (END.equals(intent.getAction())) {
            if (current == null) current = selected;
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!BEGIN.equals(intent.getAction()) || started) return START_NOT_STICKY;
        current = selected;
        try {
            Notification notification = notification(selected, false);
            if (Build.VERSION.SDK_INT >= 30) {
                startForeground(NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            } else {
                startForeground(NOTIFICATION, notification);
            }
            PowerManager power = (PowerManager) getSystemService(POWER_SERVICE);
            wake = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "IF:VoiceCall");
            wake.acquire();
            audioFocus = new CallAudioFocus(this, main);
            audioFocus.open(available -> {
                if (started && current == selected) selected.session.audioFocus(available);
            });
            started = true;
            selected.session.start(() -> main.post(() -> {
                if (current == selected && started) {
                    ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIFICATION, notification(selected, true));
                }
            }), () -> main.post(this::stopSelf));
        } catch (Exception error) {
            try { selected.session.failed("The background call could not start. Check microphone access and try again."); }
            finally { stopSelf(); }
        }
        // Recreating a killed service cannot silently re-open the microphone or a model turn.
        return START_NOT_STICKY;
    }

    private Notification notification(Prepared call, boolean ready) {
        Intent openIntent = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("call", call.id);
        PendingIntent open = PendingIntent.getActivity(this, NOTIFICATION, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent end = PendingIntent.getService(this, NOTIFICATION,
            new Intent(this, CallService.class).setAction(END).putExtra("call", call.id),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String name = call.session.companionName();
        if (name == null || name.trim().isEmpty()) name = "Companion";
        name = name.substring(0, Math.min(name.length(), 100));
        return new Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.sym_action_call).setContentTitle("IF voice call · " + name)
            .setContentText(ready ? "Your call stays active in the background." : "Starting voice call…")
            .setContentIntent(open).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(Notification.CATEGORY_CALL).setOnlyAlertOnce(true).setOngoing(true)
            .addAction(new Notification.Action.Builder(null, "End call", end).build()).build();
    }

    @Override public void onTaskRemoved(Intent rootIntent) {
        // Removing the screen/task is not the user's End call action.
        super.onTaskRemoved(rootIntent);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        Prepared call = current;
        current = null;
        main.removeCallbacksAndMessages(null);
        try {
            if (call != null) call.session.close();
        } finally {
            if (call != null) reserved.compareAndSet(call, null);
            AppRuntime.releaseIfIdle();
            try {
                if (audioFocus != null) audioFocus.close();
            } finally {
                if (wake != null && wake.isHeld()) wake.release();
                stopForeground(STOP_FOREGROUND_REMOVE);
                super.onDestroy();
            }
        }
    }

    private static final class Prepared {
        final String id = UUID.randomUUID().toString();
        final Session session;
        Prepared(Session session) {
            if (session == null) throw new IllegalArgumentException("A call session is required.");
            this.session = session;
        }
    }
}
