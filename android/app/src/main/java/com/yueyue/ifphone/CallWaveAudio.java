package com.yueyue.ifphone;

import java.io.DataInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

/** PCM16 mono interchange for transcription uploads and streaming WAV responses. */
final class CallWaveAudio {
    static final class Pcm {
        final InputStream input;
        final int sampleRate;

        Pcm(InputStream input, int sampleRate) {
            this.input = input;
            this.sampleRate = sampleRate;
        }
    }

    private CallWaveAudio() { }

    static byte[] encode(short[] samples, int sampleRate) {
        if (samples == null || samples.length == 0 || sampleRate < 8000 || sampleRate > 48000) {
            throw new IllegalArgumentException("A supported mono recording is required.");
        }
        int dataLength = Math.multiplyExact(samples.length, 2);
        ByteBuffer wav = ByteBuffer.allocate(Math.addExact(dataLength, 44)).order(ByteOrder.LITTLE_ENDIAN);
        label(wav, "RIFF");
        wav.putInt(dataLength + 36);
        label(wav, "WAVEfmt ");
        wav.putInt(16).putShort((short) 1).putShort((short) 1);
        wav.putInt(sampleRate).putInt(sampleRate * 2).putShort((short) 2).putShort((short) 16);
        label(wav, "data");
        wav.putInt(dataLength);
        for (short sample : samples) wav.putShort(sample);
        return wav.array();
    }

    static Pcm open(InputStream source) throws IOException {
        DataInputStream input = new DataInputStream(source);
        if (!readLabel(input).equals("RIFF")) throw new IOException("Expected a WAV response.");
        unsignedInt(input);
        if (!readLabel(input).equals("WAVE")) throw new IOException("Expected WAVE audio.");
        int rate = 0;
        long prefix = 12;
        for (int chunks = 0; chunks < 64; chunks++) {
            String kind = readLabel(input);
            long length = unsignedInt(input);
            prefix += 8;
            if (kind.equals("data")) {
                if (rate == 0 || (length != 0xffffffffL && length % 2 != 0)) {
                    throw new IOException("Invalid WAV data.");
                }
                return new Pcm(length == 0xffffffffL ? input : new AudioData(input, length), rate);
            }
            if (length > 1048576 || prefix + length > 1048576) throw new IOException("WAV header is too large.");
            if (kind.equals("fmt ")) {
                if (length < 16 || length > 4096) throw new IOException("Invalid WAV format header.");
                byte[] format = new byte[(int) length];
                input.readFully(format);
                ByteBuffer fields = ByteBuffer.wrap(format).order(ByteOrder.LITTLE_ENDIAN);
                int encoding = Short.toUnsignedInt(fields.getShort());
                int channels = Short.toUnsignedInt(fields.getShort());
                rate = fields.getInt();
                int bytesPerSecond = fields.getInt();
                int alignment = Short.toUnsignedInt(fields.getShort());
                int bits = Short.toUnsignedInt(fields.getShort());
                if (encoding != 1 || channels != 1 || bits != 16 || alignment != 2
                        || rate < 8000 || rate > 48000 || bytesPerSecond != rate * 2) {
                    throw new IOException("Call speech needs PCM16 mono WAV audio.");
                }
            } else {
                skip(input, length);
            }
            if (length % 2 != 0) skip(input, 1);
            prefix += length + length % 2;
        }
        throw new IOException("WAV data was not found.");
    }

    private static void label(ByteBuffer buffer, String label) {
        buffer.put(label.getBytes(StandardCharsets.US_ASCII));
    }

    private static String readLabel(DataInputStream input) throws IOException {
        byte[] bytes = new byte[4];
        input.readFully(bytes);
        return new String(bytes, StandardCharsets.US_ASCII);
    }

    private static long unsignedInt(DataInputStream input) throws IOException {
        return Integer.toUnsignedLong(Integer.reverseBytes(input.readInt()));
    }

    private static void skip(InputStream input, long count) throws IOException {
        long remaining = count;
        while (remaining > 0) {
            long skipped = input.skip(remaining);
            if (skipped > 0) remaining -= skipped;
            else if (input.read() < 0) throw new IOException("Incomplete WAV header.");
            else remaining--;
        }
    }

    private static final class AudioData extends FilterInputStream {
        private long remaining;

        AudioData(InputStream input, long remaining) {
            super(input);
            this.remaining = remaining;
        }

        @Override public int read() throws IOException {
            if (remaining == 0) return -1;
            int value = in.read();
            if (value < 0) throw new IOException("Incomplete WAV audio.");
            remaining--;
            return value;
        }

        @Override public int read(byte[] bytes, int offset, int count) throws IOException {
            if (count == 0) return 0;
            if (remaining == 0) return -1;
            int read = in.read(bytes, offset, (int) Math.min(count, remaining));
            if (read < 0) throw new IOException("Incomplete WAV audio.");
            remaining -= read;
            return read;
        }

        @Override public long skip(long count) throws IOException {
            long skipped = in.skip(Math.min(Math.max(0, count), remaining));
            remaining -= skipped;
            return skipped;
        }

        @Override public int available() throws IOException {
            return (int) Math.min(remaining, in.available());
        }
    }
}
