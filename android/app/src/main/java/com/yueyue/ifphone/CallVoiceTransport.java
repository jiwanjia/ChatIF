package com.yueyue.ifphone;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONObject;

/** Existing IF Voice protocols, with streamed audio instead of a complete Blob. */
final class CallVoiceTransport {
    private final CallVoiceConfiguration config;

    CallVoiceTransport(CallVoiceConfiguration config) { this.config = config; }

    String transcribe(short[] samples, CallHttpRequest request) throws IOException {
        byte[] wav = CallWaveAudio.encode(samples, CallAudioCapture.SAMPLE_RATE);
        String boundary = "if-call-" + UUID.randomUUID().toString().replace("-", "");
        ByteArrayOutputStream multipart = new ByteArrayOutputStream();
        if (config.provider.equals("elevenlabs")) {
            field(multipart, boundary, "model_id", config.transcriptionModel.isEmpty() ? "scribe_v2" : config.transcriptionModel);
        } else if (config.provider.equals("compatible")) {
            field(multipart, boundary, "model", config.transcriptionModel);
        }
        write(multipart, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"call.wav\"\r\n"
            + "Content-Type: audio/wav\r\n\r\n");
        multipart.write(wav);
        write(multipart, "\r\n--" + boundary + "--\r\n");
        String path = config.provider.equals("elevenlabs") ? "/speech-to-text"
            : config.provider.equals("compatible") ? "/audio/transcriptions" : "/tools/asr";
        try (InputStream response = request.post(new URL(config.base + path), config.authHeader(), config.authValue(),
                "multipart/form-data; boundary=" + boundary, multipart.toByteArray())) {
            Object transcript = new JSONObject(readText(response)).opt("text");
            if (!(transcript instanceof String)) throw new IOException("The Voice API returned an invalid transcript.");
            String text = ((String) transcript).trim();
            if (text.isEmpty()) throw new IOException("No speech was recognized. Please try again.");
            if (text.length() > 20000) throw new IOException("The transcript is too long. It was not submitted to the companion.");
            return text;
        } catch (JSONException error) {
            throw new IOException("The Voice API returned an invalid transcript.");
        }
    }

    CallWaveAudio.Pcm speech(String text, CallHttpRequest request) throws IOException {
        if (text == null || text.trim().isEmpty() || text.length() > 2000) {
            throw new IllegalArgumentException("Choose a speech chunk from 1 to 2,000 characters.");
        }
        try {
            JSONObject body = new JSONObject();
            String path;
            if (config.provider.equals("elevenlabs")) {
                path = "/text-to-speech/" + URLEncoder.encode(config.voice, "UTF-8").replace("+", "%20")
                    + "/stream?output_format=pcm_24000";
                body.put("text", text).put("model_id", config.speechModel.isEmpty() ? "eleven_multilingual_v2" : config.speechModel);
            } else if (config.provider.equals("compatible")) {
                path = "/audio/speech";
                body.put("input", text).put("model", config.speechModel).put("voice", config.voice).put("response_format", "pcm");
            } else {
                path = "/tools/tts";
                body.put("text", text).put("voice_id", config.voice).put("format", "wav").put("filter_markdown", true);
            }
            InputStream response = request.post(new URL(config.base + path), config.authHeader(), config.authValue(),
                "application/json", body.toString().getBytes(StandardCharsets.UTF_8));
            try {
                String type = request.contentType();
                if (config.provider.equals("deepseek")) return CallWaveAudio.open(response);
                if (!(type.startsWith("audio/pcm") || type.startsWith("audio/raw")
                        || type.startsWith("application/octet-stream"))) {
                    throw new IOException("This Voice endpoint did not return raw PCM. Its call audio format is not supported yet.");
                }
                return new CallWaveAudio.Pcm(response, 24000);
            } catch (IOException | RuntimeException error) {
                response.close();
                throw error;
            }
        } catch (JSONException error) {
            throw new IOException("The speech request could not be prepared.");
        }
    }

    private static void field(ByteArrayOutputStream output, String boundary, String name, String value) throws IOException {
        write(output, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\"\r\n\r\n" + value + "\r\n");
    }

    private static void write(ByteArrayOutputStream output, String text) throws IOException {
        output.write(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String readText(InputStream input) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] bytes = new byte[4096];
        int count;
        while ((count = input.read(bytes)) != -1) {
            if (output.size() + count > 131072) throw new IOException("The transcript response was too large.");
            output.write(bytes, 0, count);
        }
        return output.toString("UTF-8");
    }
}
