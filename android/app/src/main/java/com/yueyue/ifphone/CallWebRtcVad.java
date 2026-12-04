package com.yueyue.ifphone;

import com.konovalov.vad.webrtc.Vad;
import com.konovalov.vad.webrtc.VadWebRTC;
import com.konovalov.vad.webrtc.config.FrameSize;
import com.konovalov.vad.webrtc.config.Mode;
import com.konovalov.vad.webrtc.config.SampleRate;
import java.util.concurrent.atomic.AtomicBoolean;

/** WebRTC frame classification; IF's utterance buffer alone owns speech/pause timing. */
final class CallWebRtcVad implements CallAudioCapture.SpeechDetector {
    private final VadWebRTC detector;
    private final AtomicBoolean closed = new AtomicBoolean();

    CallWebRtcVad() {
        try {
            detector = Vad.builder().setSampleRate(SampleRate.SAMPLE_RATE_16K)
                .setFrameSize(FrameSize.FRAME_SIZE_480).setMode(Mode.AGGRESSIVE)
                .setSpeechDurationMs(0).setSilenceDurationMs(0).build();
        } catch (LinkageError error) {
            throw new IllegalStateException("This device could not load the call speech detector.");
        }
    }

    @Override public boolean isSpeech(short[] frame) {
        if (closed.get()) throw new IllegalStateException("The call speech detector is closed.");
        if (frame == null || frame.length != CallAudioCapture.FRAME_SAMPLES) {
            throw new IllegalArgumentException("The call speech detector requires a complete 30 ms audio frame.");
        }
        return detector.isSpeech(frame);
    }

    @Override public void close() {
        if (closed.compareAndSet(false, true)) detector.close();
    }
}
