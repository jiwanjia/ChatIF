package com.yueyue.ifphone;

import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONObject;

/** A single call's JS companion loop; a close acknowledgement releases its saved-text hold. */
public final class CallModelBridge {
    interface Listener {
        void ready();
        void accepted(long revision);
        void text(long revision, String text, boolean complete);
        void saved(long revision, String operation);
        void failed(long revision, String operation, String message);
        void closed();
    }

    private final AppRuntime runtime;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Slot current;
    boolean busy() { return current != null; }

    CallModelBridge(AppRuntime runtime, WebView web) {
        this.runtime = runtime;
        this.web = web;
    }

    /** All native call driver methods run on Android's main thread. */
    void open(String contactId, Listener listener) {
        if (current != null) throw new IllegalStateException("The previous call still owns its model or unsaved text.");
        if (contactId == null || contactId.isEmpty() || contactId.length() > 100) {
            throw new IllegalArgumentException("Choose a saved companion for this call.");
        }
        Slot call = new Slot(listener, runtime.retainUntilSaved());
        current = call;
        issue(call, "open", "window.IFCallRuntime.open(" + JSONObject.quote(call.id) + "," + JSONObject.quote(contactId) + ")");
    }

    void start(long revision, String transcript) {
        Slot call = requireCurrent();
        if (!call.ready || call.closing || call.savingRevision != 0 || revision <= call.revision || revision > 9007199254740991L) {
            throw new IllegalStateException("The model is not ready for this reply revision.");
        }
        if (transcript == null || transcript.trim().isEmpty() || transcript.length() > 20000) {
            throw new IllegalArgumentException("No valid call transcript is ready.");
        }
        call.revision = revision;
        command(call, revision, "start", JSONObject.quote(transcript));
    }

    void played(long revision, int end) {
        Slot call = current;
        if (call != null && !call.closing && call.revision == revision && call.savingRevision == 0) {
            command(call, revision, "played", Integer.toString(end));
        }
    }

    void save(long revision, int end, boolean interrupted) {
        Slot call = requireCurrent();
        if (call.closing || call.revision != revision) return;
        call.savingRevision = revision;
        command(call, revision, interrupted ? "interrupt" : "finish", Integer.toString(end));
    }

    /** Calling again retries a failed local save, using the same JS object and message ID. */
    void close() {
        Slot call = current;
        if (call == null) return;
        call.closing = true;
        command(call, 0, "close", call.closingInput);
    }

    void close(String pending, String unaccepted, long revision) {
        Slot call = current;
        if (call == null) return;
        if (!call.closing) {
            try {
                call.closingInput = new JSONObject().put("pendingTranscript", pending)
                    .put("unacceptedTranscript", unaccepted).put("revision", revision).toString();
            } catch (JSONException error) { throw new IllegalArgumentException("Invalid pending call input."); }
        }
        close();
    }

    void retryClose(Listener owner) {
        if (current != null && current.listener == owner && current.closing) close();
    }

    private Slot requireCurrent() {
        if (current == null) throw new IllegalStateException("The call model is not open.");
        return current;
    }

    private void command(Slot call, long revision, String operation, String value) {
        issue(call, operation, "window.IFCallRuntime.command(" + JSONObject.quote(call.id) + "," + revision
            + "," + JSONObject.quote(operation) + "," + value + ")");
    }

    private void issue(Slot call, String operation, String source) {
        web.evaluateJavascript("(()=>{if(!window.IFCallRuntime)return false;" + source + ";return true;})()", result -> {
            if (current == call && !"true".equals(result)) {
                fail(call, call.revision, operation, "The call runtime is not ready. Keep IF open and retry.");
            }
        });
    }

    @JavascriptInterface public void event(String id, long revision, String type, String json) {
        if (id == null || id.length() > 50 || type == null || type.length() > 20
                || json == null || json.length() > 1024 * 1024 || revision < 0) return;
        main.post(() -> receive(id, revision, type, json));
    }

    private void receive(String id, long revision, String type, String json) {
        Slot call = current;
        if (call == null || !call.id.equals(id) || !LocalAssets.HOME.equals(web.getUrl())) return;
        try {
            JSONObject payload = new JSONObject(json);
            if (type.equals("closed") && call.closing) {
                current = null;
                call.listener.closed();
                call.release.run();
            } else if (type.equals("ready") && !call.closing && !call.ready && revision == 0) {
                call.ready = true;
                call.listener.ready();
            } else if (type.equals("accepted") && !call.closing && revision == call.revision && revision > 0) {
                call.listener.accepted(revision);
            } else if ((type.equals("text") || type.equals("generated")) && !call.closing
                    && revision == call.revision && call.savingRevision == 0 && revision > 0) {
                call.listener.text(revision, payload.getString("text"), type.equals("generated"));
            } else if (type.equals("saved") && !call.closing && revision == call.savingRevision && revision > 0) {
                String operation = payload.getString("operation");
                if (!operation.equals("interrupt") && !operation.equals("finish")) return;
                call.savingRevision = 0;
                call.listener.saved(revision, operation);
            } else if (type.equals("failed") && (revision == call.revision || call.closing && revision == 0)) {
                fail(call, revision, payload.optString("operation"), payload.optString("message", "Call model failed."));
            }
        } catch (JSONException error) {
            fail(call, revision, "protocol", "The call runtime returned an invalid event. Keep IF open while checking the call state.");
        }
    }

    private void fail(Slot call, long revision, String operation, String message) {
        if (operation.equals("open") && !call.ready) {
            current = null;
            call.release.run();
        }
        call.listener.failed(revision, operation, message);
    }

    private static final class Slot {
        final String id = UUID.randomUUID().toString();
        final Listener listener;
        final Runnable release;
        long revision;
        long savingRevision;
        boolean ready;
        boolean closing;
        String closingInput = "null";

        Slot(Listener listener, Runnable release) {
            this.listener = listener;
            this.release = release;
        }
    }
}
