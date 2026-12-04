package com.yueyue.ifphone;

import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** One speech worker per call, with cancellation spanning HTTP, queued chunks and AudioTrack. */
final class CallSpeechQueue implements AutoCloseable {
    interface Listener extends CallPcmPlayback.Listener {
        void drained(long revision);
    }

    interface Source {
        CallWaveAudio.Pcm speech(String text, CallHttpRequest request) throws IOException;
    }

    private final Source voice;
    private final Listener listener;
    private final ExecutorService worker;
    private final AtomicReference<Work> active = new AtomicReference<>();
    private long revision;
    private boolean accepting;
    private boolean closed;
    private volatile float volume = 0.65f;

    void volume(float value) {
        if (!Float.isFinite(value) || value < 0 || value > 1) throw new IllegalArgumentException("Invalid speech volume.");
        volume = value;
        Work work = active.get();
        if (work != null) work.volume(value);
    }

    CallSpeechQueue(CallVoiceTransport voice, Listener listener) {
        this(voice::speech, listener, Executors.newSingleThreadExecutor(action -> new Thread(action, "IF-CallSpeech")));
    }

    CallSpeechQueue(Source voice, Listener listener, ExecutorService worker) {
        this.voice = voice;
        this.listener = listener;
        this.worker = worker;
    }

    void begin(long nextRevision) {
        Work old;
        synchronized (this) {
            if (closed) throw new IllegalStateException("The call speech queue is closed.");
            if (nextRevision <= revision) throw new IllegalArgumentException("A new reply revision is required.");
            revision = nextRevision;
            accepting = true;
            old = active.getAndSet(null);
        }
        if (old != null) old.close();
    }

    synchronized void submit(long owner, CallSpeechChunks.Chunk chunk) {
        if (!current(owner)) return;
        worker.execute(() -> speak(owner, chunk));
    }

    synchronized void finish(long owner) {
        if (!current(owner)) return;
        worker.execute(() -> { if (current(owner)) listener.drained(owner); });
    }

    void cancel(long owner) {
        Work old;
        synchronized (this) {
            if (!current(owner)) return;
            accepting = false;
            old = active.getAndSet(null);
        }
        if (old != null) old.close();
    }

    private synchronized boolean current(long owner) { return !closed && accepting && owner == revision; }

    private void speak(long owner, CallSpeechChunks.Chunk chunk) {
        Work work = new Work();
        synchronized (this) {
            if (!current(owner)) return;
            active.set(work);
        }
        try {
            CallWaveAudio.Pcm pcm = voice.speech(chunk.text, work.request);
            CallPcmPlayback playback = new CallPcmPlayback(owner, chunk.end, pcm.sampleRate, pcm.input,
                new CallPcmPlayback.Listener() {
                    @Override public void started(long token) {
                        if (current(token)) listener.started(token);
                    }
                    @Override public void completed(long token, int end) {
                        if (current(token)) listener.completed(token, end);
                    }
                    @Override public void failed(long token, String message) {
                        fail(token, message);
                    }
                });
            work.install(playback);
            playback.volume(volume);
            if (current(owner)) playback.play();
        } catch (IOException | RuntimeException error) {
            if (current(owner)) fail(owner, "Call speech failed. The generated text is kept; check the Voice connection.");
        } finally {
            work.close();
            active.compareAndSet(work, null);
        }
    }

    private void fail(long owner, String message) {
        if (!current(owner)) return;
        cancel(owner);
        listener.failed(owner, message);
    }

    @Override public void close() {
        Work old;
        synchronized (this) {
            if (closed) return;
            closed = true;
            old = active.getAndSet(null);
            worker.shutdownNow();
        }
        if (old != null) old.close();
    }

    private static final class Work implements AutoCloseable {
        final CallHttpRequest request = new CallHttpRequest();
        private final AtomicBoolean closed = new AtomicBoolean();
        private CallPcmPlayback playback;

        synchronized void install(CallPcmPlayback next) {
            if (closed.get()) next.close();
            else playback = next;
        }

        synchronized void volume(float value) { if (playback != null) playback.volume(value); }

        @Override public void close() {
            if (!closed.compareAndSet(false, true)) return;
            CallPcmPlayback current;
            synchronized (this) { current = playback; }
            try { if (current != null) current.close(); }
            finally { request.close(); }
        }
    }
}
