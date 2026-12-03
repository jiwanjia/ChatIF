package com.yueyue.ifphone;

/**
 * A call's reply ownership, independent of its screen and audio device.
 * Adapted from Sourav Anand's MIT-licensed VoiceStateMachine; source and license:
 * android/THIRD_PARTY_NOTICES.md. IF adds generation fencing and retained text.
 */
final class CallTurnState {
    enum Phase { LISTENING, GENERATING, SPEAKING, CLOSED }

    static final class Snapshot {
        final long revision;
        final Phase phase;
        final String text;
        final int spokenCharacters;
        final boolean interrupted;

        Snapshot(long revision, Phase phase, String text, int spokenCharacters, boolean interrupted) {
            this.revision = revision;
            this.phase = phase;
            this.text = text;
            this.spokenCharacters = spokenCharacters;
            this.interrupted = interrupted;
        }
    }

    private Phase phase = Phase.LISTENING;
    private long revision;
    private final StringBuilder text = new StringBuilder();
    private int spokenCharacters;
    private boolean interrupted;

    synchronized long beginReply() {
        if (phase != Phase.LISTENING) throw new IllegalStateException("The call is not ready for a reply.");
        revision++;
        text.setLength(0);
        spokenCharacters = 0;
        interrupted = false;
        phase = Phase.GENERATING;
        return revision;
    }

    synchronized boolean append(long owner, String delta) {
        if (!ownsReply(owner)) return false;
        if (delta == null) throw new IllegalArgumentException("A reply delta is required.");
        text.append(delta);
        return true;
    }

    synchronized boolean speaking(long owner) {
        if (!ownsReply(owner)) return false;
        phase = Phase.SPEAKING;
        return true;
    }

    /** Acknowledge completed playback only; queued audio has not been heard. */
    synchronized boolean played(long owner, int end) {
        if (!ownsReply(owner)) return false;
        if (end < spokenCharacters || end > text.length()) {
            throw new IllegalArgumentException("Invalid completed playback boundary.");
        }
        spokenCharacters = end;
        return true;
    }

    /** Return the reply to save, then invalidate every pending callback for it. */
    synchronized Snapshot interrupt() {
        if (phase == Phase.LISTENING || phase == Phase.CLOSED) return null;
        interrupted = true;
        Snapshot saved = snapshot();
        revision++;
        phase = Phase.LISTENING;
        return saved;
    }

    synchronized boolean finish(long owner) {
        if (!ownsReply(owner)) return false;
        phase = Phase.LISTENING;
        return true;
    }

    synchronized void close() {
        if (phase == Phase.CLOSED) return;
        revision++;
        phase = Phase.CLOSED;
    }

    synchronized Snapshot snapshot() {
        return new Snapshot(revision, phase, text.toString(), spokenCharacters, interrupted);
    }

    private boolean ownsReply(long owner) {
        return owner == revision && (phase == Phase.GENERATING || phase == Phase.SPEAKING);
    }
}
