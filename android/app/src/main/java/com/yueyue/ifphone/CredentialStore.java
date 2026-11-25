package com.yueyue.ifphone;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Device-only encrypted secrets, retained by same-package signed updates. */
public final class CredentialStore {
    private static final String ALIAS = "if.credentials.v1";
    private final SharedPreferences preferences;

    CredentialStore(Context context) {
        preferences = context.getSharedPreferences("credentials", Context.MODE_PRIVATE);
    }

    private SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (!store.containsAlias(ALIAS)) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
            generator.generateKey();
        }
        return (SecretKey) store.getKey(ALIAS, null);
    }

    private boolean valid(String name) {
        return name != null && name.startsWith("if.credentials.v1.") && name.length() <= 240;
    }

    @JavascriptInterface public synchronized String get(String name) {
        if (!valid(name)) return "";
        String saved = preferences.getString(name, "");
        if (saved.isEmpty()) return "";
        try {
            return decrypt(name, saved);
        } catch (Exception error) {
            return "";
        }
    }

    private String decrypt(String name, String saved) throws Exception {
        String[] parts = saved.split(":", 2);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
        cipher.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        return new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
    }

    @JavascriptInterface public synchronized String read(String name) {
        if (!valid(name)) return "{\"status\":\"unreadable\"}";
        try {
            String saved = preferences.getString(name, "");
            if (saved.isEmpty()) return "{\"status\":\"missing\"}";
            return new JSONObject().put("status", "ok").put("value", decrypt(name, saved)).toString();
        } catch (Exception error) {
            return "{\"status\":\"unreadable\"}";
        }
    }

    @JavascriptInterface public synchronized boolean set(String name, String value) {
        if (!valid(name) || value == null || value.length() > 16000) return false;
        if (value.isEmpty()) return preferences.edit().remove(name).commit();
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key());
            cipher.updateAAD(name.getBytes(StandardCharsets.UTF_8));
            String encrypted = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":"
                + Base64.encodeToString(cipher.doFinal(value.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
            if (!value.equals(decrypt(name, encrypted))) return false;
            return preferences.edit().putString(name, encrypted).commit();
        } catch (Exception error) {
            return false;
        }
    }
}
