package com.yueyue.ifphone;

import java.net.MalformedURLException;
import java.net.URL;
import java.util.Arrays;

/** Immutable Voice connection snapshot. Its key is never serialized or persisted. */
final class CallVoiceConfiguration {
    final String provider;
    final String base;
    final String voice;
    final String speechModel;
    final String transcriptionModel;
    private final String credential;

    CallVoiceConfiguration(String provider, String base, String credential, String voice,
            String speechModel, String transcriptionModel) {
        if (!Arrays.asList("compatible", "elevenlabs", "deepseek").contains(provider)) {
            throw new IllegalArgumentException("Choose a Voice API in this companion's profile.");
        }
        try {
            URL url = new URL(base);
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null
                    || url.getQuery() != null || url.getRef() != null || url.getHost().isEmpty()) {
                throw new MalformedURLException();
            }
        } catch (MalformedURLException | NullPointerException error) {
            throw new IllegalArgumentException("Use an HTTPS Voice base URL without credentials or query parameters.");
        }
        if (credential == null || credential.trim().isEmpty() || credential.length() > 8000
                || credential.contains("\r") || credential.contains("\n")) {
            throw new IllegalArgumentException("Choose a saved Voice connection with a valid key.");
        }
        this.provider = provider;
        this.base = base.replaceAll("/+$", "");
        this.credential = credential.trim();
        this.voice = bounded(voice, 150);
        this.speechModel = bounded(speechModel, 150);
        this.transcriptionModel = bounded(transcriptionModel, 150);
        if (this.voice.isEmpty()) throw new IllegalArgumentException("Choose this companion's Voice ID.");
        if (provider.equals("compatible") && (this.speechModel.isEmpty() || this.transcriptionModel.isEmpty())) {
            throw new IllegalArgumentException("Choose the speech and transcription models for this Voice connection.");
        }
    }

    String authHeader() { return provider.equals("elevenlabs") ? "xi-api-key" : "Authorization"; }
    String authValue() { return provider.equals("elevenlabs") ? credential : "Bearer " + credential; }

    private static String bounded(String value, int maximum) {
        String result = value == null ? "" : value.trim();
        if (result.length() > maximum || result.contains("\r") || result.contains("\n")) {
            throw new IllegalArgumentException("Invalid Voice model or Voice ID.");
        }
        return result;
    }
}
