package com.yueyue.ifphone;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Sentence-sized speech requests with offsets into the unmodified reply text. */
final class CallSpeechChunks {
    static final class Chunk {
        final String text;
        final int end;

        Chunk(String text, int end) { this.text = text; this.end = end; }
    }

    private static final int PREFERRED_LIMIT = 180;
    private static final Set<String> abbreviations = Set.of("mr", "mrs", "ms", "dr", "prof", "jr", "sr", "e.g", "i.e");
    private final StringBuilder pending = new StringBuilder();
    private int consumed;
    private boolean finished;

    List<Chunk> append(String delta) {
        if (finished) throw new IllegalStateException("Speech text is already complete.");
        if (delta == null) throw new IllegalArgumentException("A text delta is required.");
        pending.append(delta);
        return drain(false);
    }

    List<Chunk> finish() {
        if (finished) return new ArrayList<>();
        finished = true;
        return drain(true);
    }

    private List<Chunk> drain(boolean finalText) {
        List<Chunk> chunks = new ArrayList<>();
        while (pending.length() > 0) {
            int end = boundary(finalText);
            if (end <= 0) break;
            // A UTF-16 pair is one spoken character, even at the request-length boundary.
            if (end < pending.length() && Character.isHighSurrogate(pending.charAt(end - 1))
                    && Character.isLowSurrogate(pending.charAt(end))) end++;
            String text = pending.substring(0, end).trim();
            consumed += end;
            pending.delete(0, end);
            if (text.codePoints().anyMatch(Character::isLetterOrDigit)) chunks.add(new Chunk(text, consumed));
        }
        return chunks;
    }

    private int boundary(boolean finalText) {
        int scan = Math.min(pending.length(), PREFERRED_LIMIT);
        for (int index = 0; index < scan; index++) {
            char character = pending.charAt(index);
            if ("。！？!?\n".indexOf(character) >= 0) return index + 1;
            if (character == '.' && sentenceDot(index, finalText)) return index + 1;
            if (index >= 48 && "，；、,;:".indexOf(character) >= 0) {
                if (index + 1 == pending.length() && !finalText) return -1;
                if (character > 127 || index + 1 < pending.length() && Character.isWhitespace(pending.charAt(index + 1))) {
                    return index + 1;
                }
            }
        }
        if (pending.length() < PREFERRED_LIMIT) return finalText ? pending.length() : -1;
        for (int index = scan - 1; index > 0; index--) {
            if (Character.isWhitespace(pending.charAt(index))) return index + 1;
            if (Character.UnicodeScript.of(pending.charAt(index)) == Character.UnicodeScript.HAN) return index + 1;
        }
        // Keep an English word/URL whole; the transport will reject an oversized token explicitly.
        for (int index = scan; index < pending.length(); index++) {
            if (Character.isWhitespace(pending.charAt(index))) return index + 1;
        }
        return finalText ? pending.length() : -1;
    }

    private boolean sentenceDot(int index, boolean finalText) {
        int next = index + 1;
        if (next == pending.length()) return finalText;
        if (!Character.isWhitespace(pending.charAt(next))) return false;
        int start = index;
        while (start > 0 && (Character.isLetterOrDigit(pending.charAt(start - 1)) || pending.charAt(start - 1) == '.')) start--;
        String word = pending.substring(start, index).toLowerCase(Locale.ROOT);
        if (word.length() <= 1 || abbreviations.contains(word)) return false;
        while (next < pending.length() && Character.isWhitespace(pending.charAt(next))) next++;
        return next < pending.length() || finalText;
    }
}
