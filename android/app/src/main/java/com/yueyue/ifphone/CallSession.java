package com.yueyue.ifphone;

import android.os.Handler;
import android.os.Looper;
import java.util.function.Supplier;

/** Composes the accepted call's microphone, existing companion, saved text and speech queue. */
final class CallSession implements CallService.Session, CallModelBridge.Listener,
        CallAudioCapture.Listener, CallSpeechQueue.Listener {
    interface Observer {
        void changed(String status, CallTurnState.Snapshot reply);
        void failed(String message);
        void saved();
    }

    private final String contactId;
    private final String name;
    private final CallModelBridge model;
    private final Supplier<CallAudioCapture.SpeechDetector> detectors;
    private final Observer observer;
    private final int silenceMs;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final CallTurnState turns = new CallTurnState();
    private final CallTranscriptionQueue recognition;
    private final CallSpeechQueue speech;
    private CallAudioCapture capture;
    private CallSpeechChunks chunks;
    private Runnable onReady;
    private Runnable endCall;
    private long captureId;
    private long savingRevision;
    private int savingEnd;
    private boolean savingInterrupted;
    private int recognizing;
    private String transcript = "";
    private String unacceptedTranscript = "";
    private long inputRevision;
    private boolean retryRequired;
    private boolean speaking;
    private boolean audioAvailable = true;
    private boolean modelReady;
    private boolean modelOpened;
    private boolean connected;
    private boolean closed;

    CallSession(String contactId, String name, CallVoiceTransport voice, CallModelBridge model,
            Supplier<CallAudioCapture.SpeechDetector> detectors, int silenceMs, Observer observer) {
        this.contactId = contactId;
        this.name = name;
        this.model = model;
        this.detectors = detectors;
        this.silenceMs = silenceMs;
        this.observer = observer;
        speech = new CallSpeechQueue(voice, this);
        recognition = new CallTranscriptionQueue(voice::transcribe, new CallTranscriptionQueue.Listener() {
            @Override public void transcript(String text) { main.post(() -> recognized(text)); }
            @Override public void failed(String message) {
                main.post(() -> {
                    if (closed) return;
                    recognizing--;
                    CallSession.this.failed(message);
                    replyIfReady();
                });
            }
        });
    }

    @Override public String companionName() { return name; }

    @Override public void start(Runnable ready, Runnable endCall) {
        if (closed || modelOpened) throw new IllegalStateException("The call session was already started.");
        this.onReady = ready;
        this.endCall = endCall;
        model.open(contactId, this);
        modelOpened = true;
    }

    @Override public void ready() {
        if (closed) return;
        modelReady = true;
        startMicrophone();
    }

    private void startMicrophone() {
        if (closed || !modelReady || !audioAvailable) return;
        if (capture != null && capture.ended() && !capture.released()) {
            main.postDelayed(this::startMicrophone, 50);
            return;
        }
        try {
            if (capture == null || capture.ended()) {
                capture = new CallAudioCapture(--captureId, detectors.get(), this, silenceMs);
                capture.start();
            } else capture.pause(false);
            if (!connected) {
                connected = true;
                onReady.run();
            }
            changed("Listening");
            replyIfReady();
        } catch (RuntimeException error) {
            if (capture != null) capture.close();
            failed("The call microphone could not start. Check access, then retry audio in IF.");
        }
    }

    @Override public void audioFocus(boolean available) {
        if (closed) return;
        audioAvailable = available;
        if (available) startMicrophone();
        else {
            speaking = false;
            try { if (capture != null && !capture.ended()) capture.pause(true); }
            catch (RuntimeException error) { failed("Call audio is paused. Microphone recovery may need a retry."); }
            interruptReply();
            changed("Audio paused by system");
        }
    }

    @Override public void speechStarted(long token) {
        main.post(() -> {
            if (closed || token != captureId || !audioAvailable) return;
            speaking = true;
            interruptReply();
            changed("Listening");
        });
    }

    @Override public void utterance(long token, short[] samples) {
        main.post(() -> {
            if (closed || token != captureId || !audioAvailable) return;
            speaking = false;
            if (recognition.submit(samples)) {
                recognizing++;
                changed("Recognizing speech");
            } else failed("Speech recognition is busy. That phrase was not accepted; please repeat it shortly.");
        });
    }

    private void recognized(String text) {
        if (closed) return;
        recognizing--;
        String combined = transcript.isEmpty() ? text : transcript + "\n" + text;
        if (combined.length() > 20000) {
            failed("Pending speech exceeds 20,000 characters. The last phrase was not added; save the previous reply and repeat it.");
            return;
        }
        transcript = combined;
        replyIfReady();
    }

    private void replyIfReady() {
        if (closed || !modelReady || !audioAvailable || speaking || retryRequired || recognizing != 0 || savingRevision != 0
                || transcript.isEmpty() || turns.snapshot().phase != CallTurnState.Phase.LISTENING) return;
        long revision = turns.beginReply();
        chunks = new CallSpeechChunks();
        speech.begin(revision);
        String input = transcript;
        unacceptedTranscript = input;
        inputRevision = revision;
        transcript = "";
        model.start(revision, input);
        changed("Companion is replying");
    }

    @Override public void accepted(long revision) {
        if (!closed && inputRevision == revision) unacceptedTranscript = "";
    }

    @Override public void text(long revision, String text, boolean complete) {
        CallTurnState.Snapshot before = turns.snapshot();
        if (closed || before.revision != revision || before.phase == CallTurnState.Phase.LISTENING) return;
        if (!text.startsWith(before.text)) {
            failed(revision, "model", "The companion changed already generated text. Please try another turn.");
            return;
        }
        if (!turns.append(revision, text.substring(before.text.length()))) return;
        for (CallSpeechChunks.Chunk chunk : chunks.append(text.substring(before.text.length()))) speech.submit(revision, chunk);
        if (complete) {
            for (CallSpeechChunks.Chunk chunk : chunks.finish()) speech.submit(revision, chunk);
            speech.finish(revision);
        }
        changed("Companion is replying");
    }

    @Override public void started(long revision) {
        main.post(() -> { if (!closed && turns.speaking(revision)) changed("Companion is speaking"); });
    }

    @Override public void completed(long revision, int end) {
        main.post(() -> { if (!closed && turns.played(revision, end)) model.played(revision, end); });
    }

    @Override public void drained(long revision) {
        main.post(() -> {
            if (closed || !turns.finish(revision)) return;
            save(turns.snapshot(), false);
        });
    }

    private void interruptReply() {
        CallTurnState.Snapshot interrupted = turns.interrupt();
        if (interrupted == null) return;
        speech.cancel(interrupted.revision);
        save(interrupted, true);
    }

    private void save(CallTurnState.Snapshot reply, boolean interrupted) {
        savingRevision = reply.revision;
        savingEnd = reply.spokenCharacters;
        savingInterrupted = interrupted;
        model.save(savingRevision, savingEnd, interrupted);
    }

    @Override public void saved(long revision, String operation) {
        if (closed || revision != savingRevision) return;
        restoreUnaccepted(revision);
        savingRevision = 0;
        changed("Listening");
        replyIfReady();
    }

    @Override public void failed(long token, String message) {
        main.post(() -> {
            if (closed || token < 0 && token != captureId) return;
            if (token > 0 && token != turns.snapshot().revision) return;
            interruptReply();
            failed(message);
        });
    }

    @Override public void failed(long revision, String operation, String message) {
        if (closed) {
            if (operation.equals("close")) failed("Call ended, but its text is not saved yet. Keep IF open and retry saving. " + message);
            return;
        }
        if (!unacceptedTranscript.isEmpty() && inputRevision == revision) retryRequired = true;
        restoreUnaccepted(revision);
        failed(message);
        if (operation.equals("open")) endCall.run();
        else if (savingRevision == 0) interruptReply();
    }

    @Override public void failed(String message) { observer.failed(message); }
    @Override public void closed() { observer.saved(); }
    void volume(float value) { speech.volume(value); }
    private void changed(String status) { observer.changed(status, turns.snapshot()); }

    private void restoreUnaccepted(long revision) {
        if (inputRevision != revision || unacceptedTranscript.isEmpty()) return;
        transcript = transcript.isEmpty() ? unacceptedTranscript : unacceptedTranscript + "\n" + transcript;
        unacceptedTranscript = "";
    }

    void retry() {
        if (closed) { model.retryClose(this); return; }
        retryRequired = false;
        if (savingRevision != 0) model.save(savingRevision, savingEnd, savingInterrupted);
        startMicrophone();
    }

    @Override public void close() {
        if (closed) return;
        closed = true;
        main.removeCallbacksAndMessages(null);
        if (capture != null) capture.close();
        recognition.close();
        speech.close();
        turns.close();
        if (modelOpened) model.close(transcript, unacceptedTranscript, inputRevision);
        changed("Call ended");
    }
}
