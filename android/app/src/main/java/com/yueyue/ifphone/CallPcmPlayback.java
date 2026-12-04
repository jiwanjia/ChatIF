package com.yueyue.ifphone;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.SystemClock;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.atomic.AtomicBoolean;

/** Streams one spoken chunk; the caller owns queue order, audio focus and reply revision. */
final class CallPcmPlayback implements AutoCloseable {
    interface Listener {
        void started(long revision);
        void completed(long revision, int textEnd);
        void failed(long revision, String message);
    }

    private final long revision;
    private final int textEnd;
    private final int sampleRate;
    private final InputStream input;
    private final Listener listener;
    private final AtomicBoolean closed = new AtomicBoolean();
    private final AtomicBoolean used = new AtomicBoolean();
    private volatile AudioTrack track;
    private volatile float volume = 0.65f;

    void volume(float value) {
        if (!Float.isFinite(value) || value < 0 || value > 1) throw new IllegalArgumentException("Invalid speech volume.");
        volume = value;
        AudioTrack current = track;
        try { if (current != null && !closed.get()) current.setVolume(value); }
        catch (IllegalStateException ignored) { /* Concurrent interruption already released this track. */ }
    }

    CallPcmPlayback(long revision, int textEnd, int sampleRate, InputStream input, Listener listener) {
        if (sampleRate < 8000 || sampleRate > 48000 || input == null || listener == null || textEnd < 0) {
            throw new IllegalArgumentException("Invalid speech playback configuration.");
        }
        this.revision = revision;
        this.textEnd = textEnd;
        this.sampleRate = sampleRate;
        this.input = input;
        this.listener = listener;
    }

    /** Run on the call's playback worker, never on Android's main thread. */
    void play() {
        if (!used.compareAndSet(false, true)) throw new IllegalStateException("Speech playback was already used.");
        try {
            if (closed.get()) return;
            int minimum = AudioTrack.getMinBufferSize(sampleRate,
                AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
            if (minimum <= 0) throw new IOException("Unsupported call playback format.");
            AudioTrack created = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(sampleRate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setTransferMode(AudioTrack.MODE_STREAM).setBufferSizeInBytes(Math.max(minimum, sampleRate / 2)).build();
            synchronized (this) {
                if (closed.get()) {
                    created.release();
                    return;
                }
                track = created;
                track.setVolume(volume);
                if (track.getState() != AudioTrack.STATE_INITIALIZED) throw new IOException("Call speaker did not initialize.");
                track.play();
            }
            long samples = stream();
            if (!closed.get()) {
                if (samples == 0) throw new IOException("The speech service returned no audio.");
                awaitPlayback(samples);
                if (!closed.get()) listener.completed(revision, textEnd);
            }
        } catch (IOException | RuntimeException error) {
            if (!closed.get()) listener.failed(revision, "Speech playback failed. The generated text is kept.");
        } finally {
            close();
        }
    }

    private long stream() throws IOException {
        byte[] bytes = new byte[4096];
        int carry = 0;
        long samples = 0;
        boolean started = false;
        while (!closed.get()) {
            int count = input.read(bytes, carry, bytes.length - carry);
            if (count < 0) {
                if (carry != 0) throw new IOException("Incomplete PCM sample.");
                break;
            }
            if (count == 0) continue;
            int available = carry + count;
            int even = available - available % 2;
            int offset = 0;
            while (offset < even && !closed.get()) {
                int written = track.write(bytes, offset, even - offset, AudioTrack.WRITE_BLOCKING);
                if (written <= 0 || written % 2 != 0) throw new IOException("The system stopped the call speaker.");
                offset += written;
                samples += written / 2;
                if (!started && !closed.get()) {
                    started = true;
                    listener.started(revision);
                }
            }
            carry = available - even;
            if (carry != 0) bytes[0] = bytes[even];
        }
        return samples;
    }

    private void awaitPlayback(long samples) throws IOException {
        long lastHead = -1;
        long changedAt = SystemClock.elapsedRealtime();
        while (!closed.get()) {
            long head = Integer.toUnsignedLong(track.getPlaybackHeadPosition());
            if (head >= samples) return;
            long now = SystemClock.elapsedRealtime();
            if (head != lastHead) {
                lastHead = head;
                changedAt = now;
            } else if (now - changedAt > 5000) {
                throw new IOException("Call playback stalled.");
            }
            SystemClock.sleep(10);
        }
    }

    @Override public void close() {
        if (!closed.compareAndSet(false, true)) return;
        AudioTrack current;
        synchronized (this) { current = track; }
        try {
            if (current != null) {
                current.pause();
                current.flush();
            }
        } catch (IllegalStateException ignored) {
            // A system audio interruption may already have invalidated the track.
        } finally {
            try { if (current != null) current.release(); }
            finally { try { input.close(); } catch (IOException ignored) { } }
        }
    }
}
