package com.yueyue.ifphone;

import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/** One cancellable voice POST. No retries, redirects, response-body logging or Activity. */
final class CallHttpRequest implements AutoCloseable {
    interface ConnectionFactory {
        HttpURLConnection open(URL url) throws IOException;
    }

    private static final ScheduledThreadPoolExecutor deadlines = deadlines();
    private final ConnectionFactory factory;
    private final AtomicBoolean used = new AtomicBoolean();
    private final AtomicBoolean closed = new AtomicBoolean();
    private volatile boolean timedOut;
    private HttpURLConnection connection;
    private InputStream response;
    private ScheduledFuture<?> deadline;

    CallHttpRequest() {
        this(url -> (HttpURLConnection) url.openConnection());
    }

    CallHttpRequest(ConnectionFactory factory) {
        this.factory = factory;
    }

    InputStream post(URL url, String authHeader, String credential, String contentType, byte[] body) throws IOException {
        if (!used.compareAndSet(false, true)) throw new IllegalStateException("The voice request was already used.");
        validate(url, authHeader, credential, contentType, body);
        try {
            synchronized (this) {
                requireOpen();
                deadline = deadlines.schedule(() -> { timedOut = true; close(); }, 60, TimeUnit.SECONDS);
            }
            HttpURLConnection opened = factory.open(url);
            synchronized (this) {
                if (closed.get()) {
                    opened.disconnect();
                    requireOpen();
                }
                connection = opened;
            }
            opened.setInstanceFollowRedirects(false);
            opened.setUseCaches(false);
            opened.setConnectTimeout(15000);
            opened.setReadTimeout(30000);
            opened.setRequestMethod("POST");
            opened.setDoOutput(true);
            opened.setRequestProperty(authHeader, credential);
            opened.setRequestProperty("Content-Type", contentType);
            opened.setFixedLengthStreamingMode(body.length);
            requireOpen();
            try (OutputStream output = opened.getOutputStream()) {
                output.write(body);
            }
            requireOpen();
            int status = opened.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new IOException("Voice API failed (HTTP " + status + "). Check this companion's voice connection.");
            }
            InputStream stream = opened.getInputStream();
            synchronized (this) {
                if (closed.get()) {
                    stream.close();
                    requireOpen();
                }
                response = stream;
            }
            return new FilterInputStream(stream) {
                @Override public int read() throws IOException {
                    requireOpen();
                    int result = super.read();
                    requireOpen();
                    return result;
                }

                @Override public int read(byte[] bytes, int offset, int count) throws IOException {
                    requireOpen();
                    int result = in.read(bytes, offset, count);
                    requireOpen();
                    return result;
                }

                @Override public void close() { CallHttpRequest.this.close(); }
            };
        } catch (IOException | RuntimeException error) {
            boolean cancelled = closed.get();
            close();
            if (timedOut) throw new IOException("Voice request timed out.");
            if (cancelled) throw new IOException("Voice request stopped.");
            if (error instanceof IOException) throw (IOException) error;
            throw new IOException("The voice request could not be started.");
        }
    }

    synchronized String contentType() {
        String value = connection == null ? null : connection.getContentType();
        return value == null ? "" : value.toLowerCase(java.util.Locale.ROOT);
    }

    private void requireOpen() throws IOException {
        if (closed.get()) throw new IOException(timedOut ? "Voice request timed out." : "Voice request stopped.");
    }

    private static void validate(URL url, String authHeader, String credential, String type, byte[] body) {
        if (url == null || !"https".equals(url.getProtocol()) || url.getUserInfo() != null || url.getRef() != null
                || !("Authorization".equals(authHeader) || "xi-api-key".equals(authHeader))
                || credential == null || credential.isEmpty() || credential.length() > 8192
                || credential.contains("\r") || credential.contains("\n") || type == null
                || !(type.equals("application/json") || type.matches("multipart/form-data; boundary=if-call-[a-f0-9]{32}"))
                || body == null || body.length > 8 * 1024 * 1024) {
            throw new IllegalArgumentException("Invalid voice request configuration.");
        }
    }

    @Override public void close() {
        if (!closed.compareAndSet(false, true)) return;
        HttpURLConnection current;
        InputStream stream;
        synchronized (this) {
            if (deadline != null) deadline.cancel(false);
            current = connection;
            stream = response;
            connection = null;
            response = null;
        }
        try { if (current != null) current.disconnect(); }
        finally { if (stream != null) try { stream.close(); } catch (IOException ignored) { } }
    }

    private static ScheduledThreadPoolExecutor deadlines() {
        ScheduledThreadPoolExecutor executor = new ScheduledThreadPoolExecutor(1, action -> {
            Thread thread = new Thread(action, "IF-CallDeadline");
            thread.setDaemon(true);
            return thread;
        });
        executor.setRemoveOnCancelPolicy(true);
        return executor;
    }
}
