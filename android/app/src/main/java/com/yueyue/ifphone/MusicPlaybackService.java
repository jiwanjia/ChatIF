package com.yueyue.ifphone;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/** Native playback survives its screen; the retained JS queue still resolves each next stream. */
public final class MusicPlaybackService extends Service {
    private static final String CHANNEL = "if.music.playback";
    private static final int NOTIFICATION = 85;
    private static Request requested;
    private static MusicPlaybackService live;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Request current;
    private MediaPlayer player;
    private MediaSession session;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean focused;
    private long focusRevision;
    private boolean prepared;
    private boolean playing;
    private boolean awaitingCall;
    private boolean receiverRegistered;
    private boolean stopping;
    private PowerManager.WakeLock loadingWake;
    private Runnable prepareTimeout;
    private final BroadcastReceiver unplugged = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) { pause(true); }
    };

    static boolean owns(MusicPlaybackBridge owner) { return requested != null && requested.owner == owner; }

    static void begin(Context context, MusicPlaybackBridge owner, long revision, String url, String title, String artist) {
        Request next = new Request(owner, revision, url, title, artist);
        Request previous = requested;
        requested = next;
        if (live != null && !live.stopping) {
            try { live.load(next); }
            catch (Exception error) { live.fail(); }
            return;
        }
        try {
            context.startForegroundService(new Intent(context, MusicPlaybackService.class));
        }
        catch (RuntimeException error) {
            if (requested == next) requested = previous;
            throw error;
        }
    }

    static void command(MusicPlaybackBridge owner, long revision, String action, double seconds) {
        Request selected = requested;
        if (selected == null || selected.owner != owner || selected.revision != revision) return;
        if (action.equals("play")) selected.wantPlay = true;
        if (action.equals("pause")) selected.wantPlay = false;
        if (live == null || live.current != selected) return;
        if (action.equals("play")) live.play();
        else if (action.equals("pause")) live.pause(true);
        else if (action.equals("seek") && live.prepared) {
            live.player.seekTo((int) Math.max(0, Math.min(live.player.getDuration(), seconds * 1000)));
        }
    }

    @Override public void onCreate() {
        super.onCreate();
        live = this;
        audio = getSystemService(AudioManager.class);
        loadingWake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "IF:MusicLoad");
        loadingWake.setReferenceCounted(false);
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(CHANNEL, "Music playback", NotificationManager.IMPORTANCE_LOW));
        session = new MediaSession(this, "IF music");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { play(); }
            @Override public void onPause() { pause(true); }
            @Override public void onStop() { if (current == requested) stop(); }
            @Override public void onSeekTo(long position) { if (prepared) player.seekTo((int) Math.max(0, Math.min(player.getDuration(), position))); }
            @Override public void onSkipToNext() { if (current != null) current.owner.step(1); }
            @Override public void onSkipToPrevious() { if (current != null) current.owner.step(-1); }
        }, main);
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setActive(true);
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(unplugged, filter, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(unplugged, filter);
        receiverRegistered = true;
        main.post(this::tick);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Request selected = requested;
        if (selected == null) { stopSelf(); return START_NOT_STICKY; }
        try {
            if (selected != current) load(selected);
            if (intent != null && intent.getLongExtra("revision", -1) == current.revision) {
                String action = intent.getAction();
                if ("pause".equals(action)) pause(true);
                else if ("play".equals(action)) play();
                else if ("stop".equals(action)) stop();
                else if ("next".equals(action)) current.owner.step(1);
                else if ("previous".equals(action)) current.owner.step(-1);
            }
        } catch (Exception error) { fail(); }
        return START_NOT_STICKY;
    }

    private void load(Request selected) throws Exception {
        cancelPreparationTimeout();
        if (player != null) { player.release(); player = null; }
        current = selected;
        loadingWake.acquire(60000);
        prepared = false;
        playing = false;
        awaitingCall = false;
        metadata(0);
        notification();
        publish("waiting");
        if (selected.url.isEmpty()) return;
        MediaPlayer next = new MediaPlayer();
        player = next;
        next.setAudioAttributes(attributes());
        next.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
        next.setOnPreparedListener(ready -> {
            if (player != ready || current != selected) return;
            try {
                prepared = true;
                cancelPreparationTimeout();
                metadata(ready.getDuration());
                publish("durationchange");
                if (selected.wantPlay) play();
                if (loadingWake.isHeld()) loadingWake.release();
            } catch (RuntimeException error) { fail(); }
        });
        next.setOnCompletionListener(done -> {
            if (player != done || current != selected) return;
            playing = false;
            selected.wantPlay = false;
            loadingWake.acquire(60000);
            publish("ended");
            notification();
        });
        next.setOnErrorListener((failed, what, extra) -> { if (player == failed) fail(); return true; });
        next.setOnSeekCompleteListener(seeked -> {
            try { if (player == seeked && prepared) publish("timeupdate"); }
            catch (RuntimeException error) { fail(); }
        });
        next.setDataSource(selected.url);
        next.prepareAsync();
        prepareTimeout = () -> { if (player == next && !prepared) fail(); };
        main.postDelayed(prepareTimeout, 45000);
    }

    private AudioAttributes attributes() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
    }

    private void metadata(long duration) {
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, current.title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, current.artist)
            .putLong(MediaMetadata.METADATA_KEY_DURATION, duration).build());
    }

    private void play() {
        if (current == null) return;
        current.wantPlay = true;
        if (!prepared) {
            if (player == null) current.owner.refresh();
            return;
        }
        if (CallService.active()) { awaitingCall = true; pause(false); return; }
        try {
            if (!focused && focus == null) {
                long owner = ++focusRevision;
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(attributes())
                    .setAcceptsDelayedFocusGain(true).setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(change -> {
                        if (live != this || owner != focusRevision) return;
                        focused = change == AudioManager.AUDIOFOCUS_GAIN;
                        if (focused && current != null && current.wantPlay) play();
                        else if (change < 0) pause(change == AudioManager.AUDIOFOCUS_LOSS);
                    }, main).build();
                int result = audio.requestAudioFocus(focus);
                focused = result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
                if (result == AudioManager.AUDIOFOCUS_REQUEST_FAILED) { pause(true); return; }
            }
            if (!focused) { publish("pause"); return; }
            awaitingCall = false;
            player.start();
            playing = true;
            if (loadingWake.isHeld()) loadingWake.release();
            publish("playing");
            notification();
        } catch (RuntimeException error) { fail(); }
    }

    private void pause(boolean user) {
        if (user && current != null) {
            current.wantPlay = false;
            awaitingCall = false;
            focusRevision++;
            if (focus != null) audio.abandonAudioFocusRequest(focus);
            focus = null;
            focused = false;
            if (loadingWake.isHeld()) loadingWake.release();
        }
        try { if (prepared && playing) player.pause(); }
        catch (RuntimeException error) { fail(); return; }
        playing = false;
        publish("pause");
        if (current != null) notification();
    }

    private void fail() {
        cancelPreparationTimeout();
        if (player != null) { player.release(); player = null; }
        prepared = false;
        playing = false;
        if (current != null) current.wantPlay = false;
        focusRevision++;
        if (focus != null) audio.abandonAudioFocusRequest(focus);
        focus = null;
        focused = false;
        if (loadingWake.isHeld()) loadingWake.release();
        publish("error");
        try { if (current != null) notification(); }
        catch (RuntimeException error) { stop(); }
    }

    private void stop() { stopping = true; stopSelf(); }

    private void cancelPreparationTimeout() {
        if (prepareTimeout != null) main.removeCallbacks(prepareTimeout);
        prepareTimeout = null;
    }

    private void publish(String type) {
        if (current == null) return;
        double position = prepared ? player.getCurrentPosition() / 1000d : 0;
        double duration = prepared ? player.getDuration() / 1000d : 0;
        current.owner.event(current.revision, type, playing, position, duration);
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_STOP
            | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        int state = type.equals("error") ? PlaybackState.STATE_ERROR : type.equals("ended") ? PlaybackState.STATE_STOPPED
            : playing ? PlaybackState.STATE_PLAYING : type.equals("waiting") ? PlaybackState.STATE_BUFFERING : PlaybackState.STATE_PAUSED;
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
            .setState(state, (long) (position * 1000), playing ? 1f : 0f).build());
    }

    private PendingIntent action(String action, int id) {
        return PendingIntent.getService(this, id, new Intent(this, MusicPlaybackService.class).setAction(action)
            .putExtra("revision", current.revision), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void notification() {
        PendingIntent open = PendingIntent.getActivity(this, NOTIFICATION, new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification value = new Notification.Builder(this, CHANNEL).setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(current.title).setContentText(current.artist).setContentIntent(open).setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true)
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "Previous", action("previous", 851)).build())
            .addAction(new Notification.Action.Builder(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "Pause" : "Play", action(playing ? "pause" : "play", 852)).build())
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "Next", action("next", 853)).build())
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "Stop", action("stop", 854)).build())
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2)).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION, value, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NOTIFICATION, value);
    }

    private void tick() {
        if (awaitingCall && !CallService.active() && current != null && current.wantPlay) play();
        if (playing) {
            try { publish("timeupdate"); }
            catch (RuntimeException error) { fail(); }
        }
        main.postDelayed(this::tick, 500);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        main.removeCallbacksAndMessages(null);
        if (receiverRegistered) unregisterReceiver(unplugged);
        if (player != null) player.release();
        if (loadingWake != null && loadingWake.isHeld()) loadingWake.release();
        if (focus != null) audio.abandonAudioFocusRequest(focus);
        session.release();
        live = null;
        if (requested == current) {
            requested = null;
            if (current != null) current.owner.closed();
        }
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    private static final class Request {
        final MusicPlaybackBridge owner;
        final long revision;
        final String url;
        final String title;
        final String artist;
        boolean wantPlay;
        Request(MusicPlaybackBridge owner, long revision, String url, String title, String artist) {
            this.owner = owner;
            this.revision = revision;
            this.url = url;
            this.title = title;
            this.artist = artist;
        }
    }
}
