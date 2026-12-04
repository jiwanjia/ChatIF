package com.yueyue.ifphone;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.List;

/** Reads and controls whichever music app is playing; no network, no account data. */
public final class ExternalMediaBridge {
    private final Context context;

    ExternalMediaBridge(Context context) { this.context = context.getApplicationContext(); }

    private boolean granted() {
        try {
            String enabled = Settings.Secure.getString(context.getContentResolver(), "enabled_notification_listeners");
            return enabled != null && enabled.contains(context.getPackageName());
        } catch (Exception error) { return false; }
    }

    private MediaController current() {
        if (!granted()) return null;
        try {
            MediaSessionManager manager = (MediaSessionManager) context.getSystemService(Context.MEDIA_SESSION_SERVICE);
            List<MediaController> list = manager.getActiveSessions(new ComponentName(context, ExternalMediaService.class));
            MediaController fallback = null;
            for (MediaController controller : list) {
                MediaMetadata metadata = controller.getMetadata();
                if (metadata == null) continue;
                PlaybackState state = controller.getPlaybackState();
                if (state != null && state.getState() == PlaybackState.STATE_PLAYING) return controller;
                if (fallback == null) fallback = controller;
            }
            return fallback;
        } catch (Exception error) { return null; }
    }

    @JavascriptInterface public String permission() { return granted() ? "granted" : "missing"; }

    @JavascriptInterface public void openPermission() {
        try { context.startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception ignored) { /* The system settings screen is optional. */ }
    }

    @JavascriptInterface public String state() {
        JSONObject result = new JSONObject();
        try {
            result.put("granted", granted());
            MediaController controller = current();
            if (controller == null) { result.put("available", false).put("playing", false); return result.toString(); }
            MediaMetadata metadata = controller.getMetadata();
            PlaybackState playback = controller.getPlaybackState();
            String title = metadata == null ? "" : text(metadata, MediaMetadata.METADATA_KEY_TITLE);
            String artist = metadata == null ? "" : text(metadata, MediaMetadata.METADATA_KEY_ARTIST);
            if (artist.isEmpty() && metadata != null) artist = text(metadata, MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
            result.put("available", title.length() > 0).put("playing", playback != null && playback.getState() == PlaybackState.STATE_PLAYING)
                .put("title", title).put("artist", artist)
                .put("album", metadata == null ? "" : text(metadata, MediaMetadata.METADATA_KEY_ALBUM))
                .put("position", position(playback))
                .put("duration", metadata == null ? 0 : metadata.getLong(MediaMetadata.METADATA_KEY_DURATION))
                .put("canNext", has(playback, PlaybackState.ACTION_SKIP_TO_NEXT))
                .put("canPrev", has(playback, PlaybackState.ACTION_SKIP_TO_PREVIOUS))
                .put("canSeek", has(playback, PlaybackState.ACTION_SEEK_TO));
            String cover = cover(metadata);
            if (!cover.isEmpty()) result.put("cover", cover);
        } catch (Exception error) {
            try { result.put("available", false).put("playing", false); } catch (Exception ignored) { /* Fixed empty state. */ }
        }
        return result.toString();
    }

    @JavascriptInterface public boolean control(String action, String value) {
        MediaController controller = current();
        if (controller == null || action == null) return false;
        try {
            MediaController.TransportControls controls = controller.getTransportControls();
            PlaybackState playback = controller.getPlaybackState();
            switch (action) {
                case "play": controls.play(); return true;
                case "pause": controls.pause(); return true;
                case "toggle":
                    if (playback != null && playback.getState() == PlaybackState.STATE_PLAYING) controls.pause(); else controls.play();
                    return true;
                case "next": controls.skipToNext(); return true;
                case "prev": controls.skipToPrevious(); return true;
                case "seek":
                    long seconds = Long.parseLong(value);
                    if (seconds < 0 || seconds > 86400) return false;
                    controls.seekTo(seconds * 1000);
                    return true;
                default: return false;
            }
        } catch (Exception error) { return false; }
    }

    private static String text(MediaMetadata metadata, String key) {
        CharSequence value = metadata.getText(key);
        return value == null ? "" : value.toString().trim().substring(0, Math.min(value.toString().trim().length(), 300));
    }

    private static long position(PlaybackState state) {
        if (state == null) return 0;
        long position = state.getPosition();
        if (state.getState() == PlaybackState.STATE_PLAYING && state.getPlaybackSpeed() > 0) {
            position += (long) ((android.os.SystemClock.elapsedRealtime() - state.getLastPositionUpdateTime()) * state.getPlaybackSpeed());
        }
        return Math.max(0, Math.min(position, 86400000L)) / 1000;
    }

    private static boolean has(PlaybackState state, long action) {
        return state != null && (state.getActions() & action) != 0;
    }

    private static String cover(MediaMetadata metadata) {
        if (metadata == null) return "";
        try {
            Bitmap art = metadata.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
            if (art == null) art = metadata.getBitmap(MediaMetadata.METADATA_KEY_ART);
            if (art == null || art.getWidth() < 1 || art.getHeight() < 1) return "";
            int size = Math.min(96, Math.min(art.getWidth(), art.getHeight()));
            Bitmap scaled = Bitmap.createScaledBitmap(art, size, size, true);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            scaled.compress(Bitmap.CompressFormat.JPEG, 70, output);
            if (scaled != art) scaled.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
        } catch (Exception error) { return ""; }
    }
}
