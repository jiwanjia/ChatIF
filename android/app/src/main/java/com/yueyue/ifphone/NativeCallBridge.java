package com.yueyue.ifphone;

import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.function.Supplier;
import org.json.JSONObject;

/** User-started Phone commands; credentials stay in the call's memory-only Voice snapshot. */
public final class NativeCallBridge {
    private final AppRuntime runtime;
    private final Context context;
    private final WebView web;
    private final Supplier<Activity> screen;
    private final Handler main = new Handler(Looper.getMainLooper());
    private CallSession session;
    private long permissionRevision;
    private String contactId = "";
    private String name = "";
    private String status = "Ready to call";
    private String error = "";
    private String text = "";
    private int spoken;
    private int volume = 65;
    private boolean running;
    private boolean pending;
    private boolean savePending;
    private String invitationId = "";
    private volatile String snapshot = "{}";

    NativeCallBridge(AppRuntime runtime, Context context, WebView web, Supplier<Activity> screen) {
        this.runtime = runtime;
        this.context = context;
        this.web = web;
        this.screen = screen;
    }

    @JavascriptInterface public String state() { return snapshot; }

    @JavascriptInterface public void begin(String json) {
        if (json == null || json.length() > 20000) return;
        main.post(() -> prepare(json));
    }

    private void prepare(String json) {
        if (running || pending || runtime.callModel.busy()) {
            fail("End the active call or retry saving its text before starting another.");
            return;
        }
        try {
            JSONObject value = new JSONObject(json);
            String selected = value.getString("contactId");
            String selectedName = value.getString("name");
            if (selected.isEmpty() || selected.length() > 100 || selectedName.length() > 100) throw new IllegalArgumentException();
            contactId = selected;
            name = selectedName;
            invitationId = value.optString("invitationId");
            error = "";
            text = "";
            spoken = 0;
            status = "Ready to call";
            CallVoiceConfiguration config = new CallVoiceConfiguration(value.getString("provider"), value.getString("base"),
                value.getString("key"), value.getString("voice"), value.optString("speechModel"), value.optString("transcriptionModel"));
            Activity activity = screen.get();
            if (!(activity instanceof MainActivity)) { fail("Open IF before starting a call."); return; }
            error = "";
            text = "";
            spoken = 0;
            pending = true;
            status = "Waiting for microphone permission";
            long owner = ++permissionRevision;
            publish();
            ((MainActivity) activity).requestCallMicrophone(allowed -> {
                if (owner != permissionRevision) return;
                pending = false;
                if (!allowed) { fail("Microphone access was not granted. Open IF and try again."); return; }
                try { start(config); }
                catch (RuntimeException failure) { fail("The incoming call could not be accepted. Check its saved appointment and try again."); }
            });
        } catch (Exception failure) {
            permissionRevision++;
            pending = false;
            fail("Check this companion's saved Voice connection, Voice ID and models before calling.");
        }
    }

    private void start(CallVoiceConfiguration config) {
        if (!invitationId.isEmpty()) {
            if (!CallInvitation.accept(context, invitationId, contactId)) {
                fail("This incoming call expired or was cancelled. You can call back instead.");
                return;
            }
            CallRingerService.dismiss(context, invitationId);
        } else if (CallInvitation.read(context).optString("status").equals("ringing")) {
            fail("Answer or decline the incoming call before starting another.");
            return;
        }
        web.onResume();
        status = "Starting call";
        running = true;
        publish();
        session = new CallSession(contactId, name, new CallVoiceTransport(config), runtime.callModel,
            CallWebRtcVad::new, 900, new CallSession.Observer() {
                @Override public void changed(String next, CallTurnState.Snapshot reply) {
                    status = next;
                    text = reply.text;
                    spoken = reply.spokenCharacters;
                    running = reply.phase != CallTurnState.Phase.CLOSED;
                    savePending = !running && runtime.callModel.busy();
                    publish();
                }
                @Override public void failed(String message) { fail(message); }
                @Override public void saved() {
                    savePending = false;
                    error = "";
                    publish();
                }
            });
        session.volume(volume / 100f);
        try { CallService.begin(context, session); }
        catch (RuntimeException failure) {
            session.close();
            fail("The system could not start the call. Check microphone access and try again.");
        }
    }

    @JavascriptInterface public void end() {
        main.post(() -> {
            permissionRevision++;
            pending = false;
            if (running) {
                status = "Ending call";
                CallService.end(context);
            } else status = "Call ended";
            publish();
        });
    }

    @JavascriptInterface public void retry() {
        main.post(() -> {
            error = "";
            if (session != null) session.retry();
            publish();
        });
    }

    @JavascriptInterface public void volume(int percent) {
        if (percent < 0 || percent > 100) return;
        main.post(() -> {
            volume = percent;
            if (session != null) session.volume(percent / 100f);
        });
    }

    private void fail(String message) { error = message; publish(); }

    private void publish() {
        try {
            snapshot = new JSONObject().put("contactId", contactId).put("name", name).put("status", status)
                .put("running", running).put("pending", pending).put("savePending", savePending)
                .put("error", error).put("text", text).put("spokenCharacters", spoken).put("volume", volume).toString();
            if (LocalAssets.HOME.equals(web.getUrl())) web.evaluateJavascript("window.IFCallClient?.receive(" + snapshot + ")", null);
        } catch (org.json.JSONException ignored) { /* Only fixed keys and primitive values are encoded. */ }
    }
}
