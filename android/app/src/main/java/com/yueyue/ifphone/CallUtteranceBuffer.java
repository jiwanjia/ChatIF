package com.yueyue.ifphone;

import java.util.Arrays;

/** One PCM stream, with pre-roll so confirming speech never loses its first word. */
final class CallUtteranceBuffer {
    enum Kind { START, END }

    static final class Event {
        final Kind kind;
        final short[] samples;

        Event(Kind kind, short[] samples) {
            this.kind = kind;
            this.samples = samples;
        }
    }

    private final int sampleRate;
    private final int startSamples;
    private final int silenceSamples;
    private final int maximumSamples;
    private final short[] preRoll;
    private int preWrite;
    private int preSize;
    private int candidateSamples;
    private int silentSamples;
    private int size;
    private int lastSpeechEnd;
    private short[] utterance;

    CallUtteranceBuffer(int sampleRate, int startMs, int silenceMs, int preRollMs, int maximumMs) {
        if (sampleRate < 8000 || sampleRate > 48000 || startMs < 30 || startMs > 500
                || silenceMs < 200 || silenceMs > 3000 || preRollMs < startMs
                || preRollMs > 1000 || maximumMs < 1000 || maximumMs > 300000) {
            throw new IllegalArgumentException("Invalid call audio timing.");
        }
        this.sampleRate = sampleRate;
        startSamples = samplesFor(startMs);
        silenceSamples = samplesFor(silenceMs);
        maximumSamples = samplesFor(maximumMs);
        preRoll = new short[samplesFor(preRollMs)];
    }

    Event accept(short[] frame, int count, boolean speech) {
        if (frame == null || count <= 0 || count > frame.length || count > sampleRate) {
            throw new IllegalArgumentException("Invalid PCM frame.");
        }
        if (utterance == null) {
            remember(frame, count);
            // Brief gaps between phonemes reduce confidence rather than losing all onset history.
            candidateSamples = speech ? Math.min(startSamples, candidateSamples + count)
                : Math.max(0, candidateSamples - count);
            if (candidateSamples < startSamples) return null;
            begin();
            return new Event(Kind.START, null);
        }
        append(frame, count);
        if (speech) {
            silentSamples = 0;
            lastSpeechEnd = size;
        } else {
            silentSamples += count;
        }
        if (silentSamples < silenceSamples) return null;
        // Keep a little trailing breath, not the whole endpointing wait sent to ASR.
        int end = Math.min(size, lastSpeechEnd + samplesFor(200));
        short[] result = Arrays.copyOf(utterance, end);
        reset();
        return new Event(Kind.END, result);
    }

    void reset() {
        if (utterance != null) Arrays.fill(utterance, (short) 0);
        Arrays.fill(preRoll, (short) 0);
        utterance = null;
        size = 0;
        lastSpeechEnd = 0;
        silentSamples = 0;
        candidateSamples = 0;
        preWrite = 0;
        preSize = 0;
    }

    private int samplesFor(int milliseconds) {
        return (int) ((long) sampleRate * milliseconds / 1000);
    }

    private void remember(short[] frame, int count) {
        for (int index = 0; index < count; index++) {
            preRoll[preWrite] = frame[index];
            preWrite = (preWrite + 1) % preRoll.length;
            preSize = Math.min(preSize + 1, preRoll.length);
        }
    }

    private void begin() {
        utterance = new short[Math.min(maximumSamples, Math.max(sampleRate * 4, preSize))];
        int oldest = (preWrite - preSize + preRoll.length) % preRoll.length;
        for (int index = 0; index < preSize; index++) {
            utterance[index] = preRoll[(oldest + index) % preRoll.length];
        }
        size = preSize;
        lastSpeechEnd = size;
        silentSamples = 0;
    }

    private void append(short[] frame, int count) {
        int required = size + count;
        if (required > maximumSamples) {
            reset();
            throw new IllegalStateException("The spoken turn exceeded the audio buffer. Nothing was submitted.");
        }
        if (required > utterance.length) {
            utterance = Arrays.copyOf(utterance, Math.min(maximumSamples, Math.max(required, utterance.length * 2)));
        }
        System.arraycopy(frame, 0, utterance, size, count);
        size = required;
    }
}
