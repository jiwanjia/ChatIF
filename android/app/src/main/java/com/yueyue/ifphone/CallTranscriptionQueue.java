package com.yueyue.ifphone;

import java.io.IOException;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Ordered, bounded ASR work; a new utterance never cancels an earlier accepted phrase. */
final class CallTranscriptionQueue implements AutoCloseable {
    interface Source {
        String transcribe(short[] samples, CallHttpRequest request) throws IOException;
    }
    interface Listener {
        void transcript(String text);
        void failed(String message);
    }

    private final Source source;
    private final Listener listener;
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS,
        new ArrayBlockingQueue<>(2), action -> new Thread(action, "IF-CallTranscription"));
    private CallHttpRequest active;
    private boolean closed;

    CallTranscriptionQueue(Source source, Listener listener) {
        this.source = source;
        this.listener = listener;
    }

    synchronized boolean submit(short[] samples) {
        if (closed) return false;
        try {
            worker.execute(() -> transcribe(samples));
            return true;
        } catch (RejectedExecutionException error) {
            return false;
        }
    }

    private void transcribe(short[] samples) {
        CallHttpRequest request = new CallHttpRequest();
        synchronized (this) {
            if (closed) return;
            active = request;
        }
        try {
            String text = source.transcribe(samples, request);
            synchronized (this) { if (!closed) listener.transcript(text); }
        } catch (IOException | RuntimeException error) {
            synchronized (this) {
                if (!closed) listener.failed("Speech recognition failed. Please repeat that phrase or check the Voice connection.");
            }
        } finally {
            request.close();
            synchronized (this) { if (active == request) active = null; }
        }
    }

    @Override public void close() {
        CallHttpRequest request;
        synchronized (this) {
            if (closed) return;
            closed = true;
            request = active;
        }
        worker.shutdownNow();
        if (request != null) request.close();
    }
}
