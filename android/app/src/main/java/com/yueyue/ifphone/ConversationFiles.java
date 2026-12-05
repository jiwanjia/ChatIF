package com.yueyue.ifphone;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** User-selected files only; no filesystem paths or general native execution bridge. */
final class ConversationFiles {
    private static final int PICK = 10;
    private static final int SAVE = 11;
    private final Activity activity;
    private ValueCallback<Uri[]> selection;
    private byte[] pendingExport;

    ConversationFiles(Activity activity) { this.activity = activity; }

    boolean choose(ValueCallback<Uri[]> callback, WebChromeClient.FileChooserParams params) {
        if (selection != null) selection.onReceiveValue(null);
        selection = callback;
        Intent intent = params.createIntent();
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        try {
            activity.startActivityForResult(intent, PICK);
        } catch (ActivityNotFoundException error) {
            selection.onReceiveValue(null);
            selection = null;
            notice("No file picker is available on this device.");
        }
        return true;
    }

    @JavascriptInterface public void exportConversation(String json) {
        if (json == null || json.length() > 8 * 1024 * 1024) return;
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > 8 * 1024 * 1024) return;
        try {
            JSONObject value = new JSONObject(json);
            if (!"if-conversations".equals(value.optString("format"))
                    || value.optInt("version") != 1 || value.optJSONArray("conversations") == null) return;
        } catch (org.json.JSONException error) { return; }
        saveJson(bytes, "if-conversations.json");
    }

    @JavascriptInterface public void exportMusicPlaylist(String json) {
        if (json == null || json.length() > 2 * 1024 * 1024) return;
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > 2 * 1024 * 1024) return;
        try {
            JSONObject value = new JSONObject(json);
            if (!"if-music-playlist".equals(value.optString("format")) || value.optInt("version") != 1
                    || value.optJSONArray("tracks") == null || value.getJSONArray("tracks").length() > 1000) return;
        } catch (org.json.JSONException error) { return; }
        saveJson(bytes, "if-music-playlist.json");
    }

    @JavascriptInterface public void exportPromptBooks(String json) {
        if (json == null || json.length() > 2 * 1024 * 1024) return;
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > 2 * 1024 * 1024) return;
        try {
            JSONObject value = new JSONObject(json);
            if (!"if-worldbooks-v1".equals(value.optString("format"))
                    || value.optJSONArray("books") == null) return;
        } catch (org.json.JSONException error) { return; }
        saveJson(bytes, "if-prompt-book.json");
    }

    @JavascriptInterface public void exportWuxiangInterface(String json) {
        if (json == null || json.length() > 2 * 1024 * 1024) return;
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > 2 * 1024 * 1024) return;
        try {
            JSONObject value = new JSONObject(json);
            if (!"if-wuxiang-interface-v1".equals(value.optString("format"))
                    || value.optString("html").isEmpty()) return;
        } catch (org.json.JSONException error) { return; }
        saveJson(bytes, "if-wuxiang-interface.json");
    }

    private void saveJson(byte[] bytes, String filename) {
        saveDocument(bytes, filename, "application/json");
    }

    @JavascriptInterface public String exportCollection(String encoded, String filename, String mime) {
        if (encoded == null || encoded.length() > 90 * 1024 * 1024 || filename == null
                || !filename.matches("if-(photos|notes)-[0-9-]+\\.(zip|json)")) return "Invalid collection export.";
        if (pendingExport != null) return "Finish the current save first.";
        try {
            byte[] bytes = android.util.Base64.decode(encoded, android.util.Base64.DEFAULT);
            if (bytes.length == 0 || bytes.length > 64 * 1024 * 1024) return "Export exceeds 64 MiB. Select fewer items.";
            boolean zip = "application/zip".equals(mime) && filename.endsWith(".zip");
            boolean json = "application/json".equals(mime) && filename.endsWith(".json");
            if (zip) {
                if (bytes.length < 4 || bytes[0] != 80 || bytes[1] != 75 || bytes[2] != 3 || bytes[3] != 4) return "Invalid ZIP export.";
            } else if (json) {
                JSONObject value = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
                if (!"if-my-notes".equals(value.optString("format")) || value.optInt("version") != 1
                        || value.optJSONArray("notes") == null) return "Invalid notes export.";
            } else return "Unsupported collection export.";
            saveDocument(bytes, filename, mime);
            return "OK";
        } catch (IllegalArgumentException | org.json.JSONException error) {
            return "Could not read the collection export.";
        }
    }

    private void saveDocument(byte[] bytes, String filename, String mime) {
        activity.runOnUiThread(() -> {
            if (pendingExport != null) return;
            pendingExport = bytes;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(mime);
            intent.putExtra(Intent.EXTRA_TITLE, filename);
            try {
                activity.startActivityForResult(intent, SAVE);
            } catch (ActivityNotFoundException error) {
                pendingExport = null;
                notice("No file saver is available on this device.");
            }
        });
    }

    void result(int request, int result, Intent data) {
        if (request == PICK && selection != null) {
            selection.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            selection = null;
        }
        if (request != SAVE) return;
        byte[] bytes = pendingExport;
        pendingExport = null;
        if (result != Activity.RESULT_OK || data == null || data.getData() == null || bytes == null) return;
        try (OutputStream output = activity.getContentResolver().openOutputStream(data.getData(), "w")) {
            if (output == null) throw new java.io.IOException("No output stream");
            output.write(bytes);
            notice("File saved.");
        } catch (java.io.IOException | SecurityException error) {
            notice("Could not save the file. Please choose another location.");
        }
    }

    void close() {
        if (selection != null) selection.onReceiveValue(null);
        selection = null;
        pendingExport = null;
    }

    private void notice(String text) {
        Toast.makeText(activity, text, Toast.LENGTH_LONG).show();
    }
}
