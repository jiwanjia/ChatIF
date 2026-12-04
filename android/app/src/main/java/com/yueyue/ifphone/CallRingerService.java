package com.yueyue.ifphone;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import org.json.JSONObject;

/** Native ringing only: opening or dismissing an invitation never opens the microphone. */
public final class CallRingerService extends Service {
    private static final String CHANNEL = "if.incoming.calls";
    private static final String DISMISS = "if.CALL_DISMISS";
    private static final int NOTIFICATION = 84;
    private static volatile String activeId;
    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private String owner;

    static void dismiss(Context context, String id) {
        new Handler(Looper.getMainLooper()).post(() -> {
            if (id.equals(activeId)) context.stopService(new Intent(context, CallRingerService.class));
        });
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            JSONObject value = CallInvitation.read(this);
            String id = intent == null ? "" : intent.getStringExtra("id");
            if (id == null || !id.equals(value.optString("id"))) { if (owner == null) stopSelf(); return START_NOT_STICKY; }
            if (DISMISS.equals(intent.getAction())) {
                CallInvitation.change(this, id, "declined");
                stopSelf();
                return START_NOT_STICKY;
            }
            if (!value.optString("status").equals("ringing") || value.optLong("expires") <= System.currentTimeMillis()) {
                stopSelf();
                return START_NOT_STICKY;
            }
            if (id.equals(owner)) return START_NOT_STICKY;
            main.removeCallbacksAndMessages(null);
            if (player != null) { player.release(); player = null; }
            owner = id;
            activeId = id;
            NotificationManager notifications = getSystemService(NotificationManager.class);
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Incoming companion calls", NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(null, null);
            notifications.createNotificationChannel(channel);
            PendingIntent open = PendingIntent.getActivity(this, NOTIFICATION, new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            PendingIntent decline = PendingIntent.getService(this, NOTIFICATION, new Intent(this, CallRingerService.class)
                .setAction(DISMISS).putExtra("id", id), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification notification = new Notification.Builder(this, CHANNEL).setSmallIcon(android.R.drawable.sym_action_call)
                .setContentTitle("Incoming IF call · " + value.optString("name"))
                .setContentText("Open to answer · " + value.optString("reason")).setContentIntent(open)
                .setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PRIVATE)
                .setOngoing(true).setOnlyAlertOnce(true)
                .addAction(new Notification.Action.Builder(null, "Decline", decline).build()).build();
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTIFICATION, notification);
            AudioAttributes attributes = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
            audio = getSystemService(AudioManager.class);
            if (focus != null) audio.abandonAudioFocusRequest(focus);
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attributes).setOnAudioFocusChangeListener(change -> {
                    if (change < 0) stopSelf();
                }, main).build();
            if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
                fail();
                return START_NOT_STICKY;
            }
            MediaPlayer ringtone = new MediaPlayer();
            player = ringtone;
            ringtone.setAudioAttributes(attributes);
            ringtone.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            ringtone.setDataSource(this, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE));
            ringtone.setLooping(true);
            ringtone.setOnErrorListener((media, what, extra) -> { fail(); return true; });
            ringtone.setOnPreparedListener(media -> {
                try { if (player == media) media.start(); }
                catch (RuntimeException error) { fail(); }
            });
            ringtone.prepareAsync();
            main.postDelayed(() -> {
                CallInvitation.change(this, id, "missed");
                stopSelf();
            }, Math.max(1, value.optLong("expires") - System.currentTimeMillis()));
        } catch (Exception error) { fail(); }
        return START_NOT_STICKY;
    }

    private void fail() {
        try { if (owner != null) CallInvitation.change(this, owner, "failed"); }
        catch (RuntimeException ignored) { /* Keep the original appointment if storage is unavailable. */ }
        finally { stopSelf(); }
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        if (owner != null && owner.equals(activeId)) activeId = null;
        main.removeCallbacksAndMessages(null);
        if (player != null) {
            player.release();
            player = null;
        }
        if (audio != null && focus != null) audio.abandonAudioFocusRequest(focus);
        try { if (owner != null) CallInvitation.change(this, owner, "missed"); }
        catch (RuntimeException ignored) { /* Playback must still release when storage is unavailable. */ }
        finally {
            stopForeground(STOP_FOREGROUND_REMOVE);
            super.onDestroy();
        }
    }
}
