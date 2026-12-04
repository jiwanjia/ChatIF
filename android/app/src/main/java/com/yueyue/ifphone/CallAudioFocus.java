package com.yueyue.ifphone;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Handler;
import java.util.concurrent.atomic.AtomicBoolean;

/** One accepted call's audio focus and communication mode, independent of its screen. */
final class CallAudioFocus implements AutoCloseable {
    private final AudioManager audio;
    private final Handler main;
    private final AtomicBoolean closed = new AtomicBoolean();
    private AudioFocusRequest request;
    private int previousMode;
    private boolean changedMode;
    private boolean used;

    CallAudioFocus(Context context, Handler main) {
        audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        this.main = main;
    }

    /** The call service must already be foreground before requesting focus. */
    void open(Runnable interrupted) {
        if (used || closed.get()) throw new IllegalStateException("Call audio focus was already used.");
        used = true;
        if (audio == null) throw new IllegalStateException("System call audio is unavailable.");
        previousMode = audio.getMode();
        request = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAcceptsDelayedFocusGain(false).setWillPauseWhenDucked(true)
            .setOnAudioFocusChangeListener(change -> {
                // No automatic microphone restart after another call or system audio interruption.
                if (change < 0 && !closed.get()) interrupted.run();
            }, main).build();
        try {
            if (audio.requestAudioFocus(request) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
                throw new IllegalStateException("Another audio session is active. Try the call again when it finishes.");
            }
            if (previousMode != AudioManager.MODE_IN_COMMUNICATION) {
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                changedMode = true;
            }
        } catch (RuntimeException error) {
            close();
            throw error;
        }
    }

    @Override public void close() {
        if (!closed.compareAndSet(false, true) || audio == null) return;
        try {
            if (changedMode && audio.getMode() == AudioManager.MODE_IN_COMMUNICATION) audio.setMode(previousMode);
        } finally {
            if (request != null) audio.abandonAudioFocusRequest(request);
        }
    }
}
