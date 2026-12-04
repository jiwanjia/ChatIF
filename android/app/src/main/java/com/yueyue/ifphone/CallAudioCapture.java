package com.yueyue.ifphone;

import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.audiofx.AcousticEchoCanceler;
import android.media.audiofx.NoiseSuppressor;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.atomic.AtomicLong;

/** A single native recorder owned by the call runtime, never by its Activity. */
final class CallAudioCapture implements AutoCloseable {
    interface SpeechDetector extends AutoCloseable {
        boolean isSpeech(short[] frame);
        @Override void close();
    }

    interface Listener {
        void speechStarted(long callId);
        void utterance(long callId, short[] samples);
        void failed(long callId, String message);
    }

    static final int SAMPLE_RATE = 16000;
    static final int FRAME_SAMPLES = 480;
    private static final AtomicReference<CallAudioCapture> owner = new AtomicReference<>();
    private final long callId;
    private final SpeechDetector detector;
    private final Listener listener;
    private final CallUtteranceBuffer buffer;
    private final AtomicBoolean closed = new AtomicBoolean();
    private final AtomicBoolean released = new AtomicBoolean();
    private final AtomicLong generation = new AtomicLong();
    private final Object pauseLock = new Object();
    private volatile boolean paused;
    private volatile AudioRecord recorder;
    private AcousticEchoCanceler echo;
    private NoiseSuppressor noise;

    CallAudioCapture(long callId, SpeechDetector detector, Listener listener, int silenceMs) {
        if (detector == null || listener == null) throw new IllegalArgumentException("Call audio handlers are required.");
        this.callId = callId;
        this.detector = detector;
        this.listener = listener;
        buffer = new CallUtteranceBuffer(SAMPLE_RATE, 150, silenceMs, 450, 180000);
    }

    synchronized void start() {
        if (closed.get() || !owner.compareAndSet(null, this)) {
            throw new IllegalStateException("Call audio is already owned or closed.");
        }
        try {
            int minimum = AudioRecord.getMinBufferSize(SAMPLE_RATE,
                AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            if (minimum <= 0) throw new IllegalStateException("This device cannot capture call audio.");
            recorder = new AudioRecord.Builder()
                .setAudioSource(MediaRecorder.AudioSource.VOICE_COMMUNICATION)
                .setAudioFormat(new AudioFormat.Builder().setSampleRate(SAMPLE_RATE)
                    .setChannelMask(AudioFormat.CHANNEL_IN_MONO)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setBufferSizeInBytes(Math.max(minimum, FRAME_SAMPLES * 8)).build();
            if (recorder.getState() != AudioRecord.STATE_INITIALIZED) {
                throw new IllegalStateException("The call microphone could not be initialized.");
            }
            configureEffects(recorder.getAudioSessionId());
            recorder.startRecording();
            if (recorder.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
                throw new IllegalStateException("The call microphone did not start.");
            }
            new Thread(this::capture, "IF-CallMicrophone").start();
        } catch (RuntimeException error) {
            closed.set(true);
            release();
            throw error;
        }
    }

    private void configureEffects(int session) {
        // These optional platform effects vary by device; their absence is not a VAD verdict.
        try {
            if (AcousticEchoCanceler.isAvailable()) {
                echo = AcousticEchoCanceler.create(session);
                if (echo != null) echo.setEnabled(true);
            }
        } catch (RuntimeException ignored) { }
        try {
            if (NoiseSuppressor.isAvailable()) {
                noise = NoiseSuppressor.create(session);
                if (noise != null) noise.setEnabled(true);
            }
        } catch (RuntimeException ignored) { }
    }

    private void capture() {
        short[] frame = new short[FRAME_SAMPLES];
        long previousGeneration = -1;
        try {
            while (!closed.get()) {
                synchronized (pauseLock) {
                    while (paused && !closed.get()) pauseLock.wait();
                }
                if (closed.get()) break;
                long currentGeneration = generation.get();
                if (currentGeneration != previousGeneration) buffer.reset();
                previousGeneration = currentGeneration;
                int filled = 0;
                while (filled < frame.length && !closed.get() && !paused && generation.get() == currentGeneration) {
                    int count = recorder.read(frame, filled, frame.length - filled, AudioRecord.READ_BLOCKING);
                    if (count <= 0) {
                        if (closed.get() || paused || generation.get() != currentGeneration) break;
                        throw new IllegalStateException("The system stopped call microphone capture.");
                    }
                    filled += count;
                }
                if (closed.get()) break;
                if (paused || generation.get() != currentGeneration) continue;
                CallUtteranceBuffer.Event event = buffer.accept(frame, filled, detector.isSpeech(frame));
                if (event == null || closed.get()) continue;
                if (event.kind == CallUtteranceBuffer.Kind.START) listener.speechStarted(callId);
                else listener.utterance(callId, event.samples);
            }
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            if (!closed.get()) listener.failed(callId, "Call microphone capture was interrupted.");
        } catch (RuntimeException error) {
            if (!closed.get()) listener.failed(callId, "Call audio stopped. Check microphone access and try again.");
        } finally {
            closed.set(true);
            release();
        }
    }

    synchronized void pause(boolean value) {
        if (closed.get()) throw new IllegalStateException("The call microphone needs to be restarted.");
        if (paused == value) return;
        if (value) {
            paused = true;
            generation.incrementAndGet();
            recorder.stop();
        } else {
            recorder.startRecording();
            if (recorder.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
                throw new IllegalStateException("The call microphone did not resume.");
            }
            generation.incrementAndGet();
            paused = false;
            synchronized (pauseLock) { pauseLock.notifyAll(); }
        }
    }

    boolean ended() { return closed.get(); }
    boolean released() { return owner.get() != this; }

    @Override public synchronized void close() {
        if (!closed.compareAndSet(false, true)) return;
        synchronized (pauseLock) { pauseLock.notifyAll(); }
        AudioRecord current = recorder;
        if (current == null) {
            release();
            return;
        }
        // stop() wakes READ_BLOCKING; only the capture thread releases its native resources.
        try { current.stop(); } catch (IllegalStateException ignored) { }
    }

    private void release() {
        if (!released.compareAndSet(false, true)) return;
        try {
            try { if (recorder != null) recorder.release(); } catch (RuntimeException ignored) { }
            try { if (echo != null) echo.release(); } catch (RuntimeException ignored) { }
            try { if (noise != null) noise.release(); } catch (RuntimeException ignored) { }
        } finally {
            try { detector.close(); }
            finally {
                buffer.reset();
                owner.compareAndSet(this, null);
            }
        }
    }
}
