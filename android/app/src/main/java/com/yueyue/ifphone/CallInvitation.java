package com.yueyue.ifphone;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.UUID;
import org.json.JSONObject;

/** One device-local appointment. Alarms carry an ID, never model or Voice credentials. */
public final class CallInvitation extends BroadcastReceiver {
    static final String STORE = "if.call.invitation";
    private static final int ALARM = 83;

    static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
    }

    static synchronized JSONObject read(Context context) {
        try {
            JSONObject value = new JSONObject(preferences(context).getString("appointment", "{}"));
            if (value.optString("status").equals("ringing") && value.optLong("expires") <= System.currentTimeMillis()) {
                value.put("status", "missed");
                write(context, value);
            }
            return value;
        }
        catch (org.json.JSONException error) { throw new IllegalStateException("The saved call appointment could not be read."); }
    }

    static void write(Context context, JSONObject value) {
        if (!preferences(context).edit().putString("appointment", value.toString()).commit()) {
            throw new IllegalStateException("The call appointment could not be saved.");
        }
        AppRuntime.invitationChanged();
    }

    static boolean exactAllowed(Context context) {
        return Build.VERSION.SDK_INT < 31 || context.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static boolean pending(JSONObject value) {
        String status = value.optString("status");
        return status.equals("scheduled") || status.equals("ringing");
    }

    private static PendingIntent alarm(Context context, String id) {
        Intent intent = new Intent(context, CallInvitation.class).setAction("if.CALL_DUE").putExtra("id", id);
        return PendingIntent.getBroadcast(context, ALARM, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void arm(Context context, JSONObject value) {
        PendingIntent show = PendingIntent.getActivity(context, ALARM, new Intent(context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        context.getSystemService(AlarmManager.class).setAlarmClock(
            new AlarmManager.AlarmClockInfo(value.optLong("at"), show), alarm(context, value.optString("id")));
    }

    static synchronized JSONObject schedule(Context context, JSONObject input) throws Exception {
        return create(context, input, false);
    }

    static synchronized JSONObject call(Context context, JSONObject input) throws Exception {
        return create(context, input, true);
    }

    private static JSONObject create(Context context, JSONObject input, boolean immediate) throws Exception {
        JSONObject previous = read(context);
        if (pending(previous)) throw new IllegalStateException("Cancel the existing appointment before scheduling another.");
        if (immediate && CallService.active()) throw new IllegalStateException("Another IF call is already active.");
        if (!immediate && !exactAllowed(context)) throw new IllegalStateException("Allow exact alarms from Phone before scheduling a call.");
        long at = immediate ? System.currentTimeMillis() : input.getLong("at");
        long delay = at - System.currentTimeMillis();
        if (!immediate && (delay < 5000 || delay > 30L * 24 * 3600000)) throw new IllegalArgumentException("Choose a call time from 5 seconds to 30 days ahead.");
        String contact = input.getString("contactId");
        String name = input.getString("name");
        String reason = input.getString("reason");
        String source = input.getString("source");
        if (contact.isEmpty() || contact.length() > 100 || name.isEmpty() || name.length() > 100
                || reason.isEmpty() || reason.length() > 500 || source.isEmpty() || source.length() > 100) {
            throw new IllegalArgumentException("Choose a saved companion and a bounded call reason.");
        }
        JSONObject value = new JSONObject().put("id", UUID.randomUUID().toString()).put("contactId", contact)
            .put("name", name).put("reason", reason).put("source", source).put("at", at)
            .put("status", immediate ? "ringing" : "scheduled");
        if (immediate) value.put("expires", at + 60000);
        write(context, value);
        try {
            if (immediate) context.startForegroundService(new Intent(context, CallRingerService.class).putExtra("id", value.getString("id")));
            else arm(context, value);
        }
        catch (RuntimeException error) {
            change(context, value.optString("id"), "failed");
            throw error;
        }
        return value;
    }

    static synchronized boolean change(Context context, String id, String status) {
        JSONObject value = read(context);
        if (!value.optString("id").equals(id) || !pending(value)) return false;
        try {
            value.put("status", status);
            if (status.equals("ringing")) value.put("expires", System.currentTimeMillis() + 60000);
            write(context, value);
        } catch (org.json.JSONException error) { throw new IllegalStateException("Invalid call appointment."); }
        return true;
    }

    static synchronized boolean accept(Context context, String id, String contact) {
        JSONObject value = read(context);
        if (!value.optString("id").equals(id) || !value.optString("contactId").equals(contact)
                || !value.optString("status").equals("ringing") || value.optLong("expires") <= System.currentTimeMillis()) return false;
        return change(context, id, "accepted");
    }

    static synchronized void cancel(Context context, String id, String contact) {
        JSONObject value = read(context);
        if (!value.optString("id").equals(id) || !value.optString("contactId").equals(contact)) {
            throw new IllegalStateException("This call appointment belongs to another companion or has changed.");
        }
        if (change(context, id, "cancelled")) {
            context.getSystemService(AlarmManager.class).cancel(alarm(context, id));
            CallRingerService.dismiss(context, id);
        }
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        try {
            JSONObject value = read(context);
            String id = value.optString("id");
            String action = intent.getAction();
            if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)) {
                if (value.optString("status").equals("ringing")) change(context, id, "missed");
                else if (value.optString("status").equals("scheduled")) {
                    if (value.optLong("at") <= System.currentTimeMillis()) change(context, id, "missed");
                    else if (exactAllowed(context)) arm(context, value);
                    else change(context, id, "permission_required");
                }
                return;
            }
            if (!"if.CALL_DUE".equals(action) || !id.equals(intent.getStringExtra("id"))
                    || !value.optString("status").equals("scheduled") || value.optLong("at") > System.currentTimeMillis()) return;
            if (System.currentTimeMillis() - value.optLong("at") > 60000) { change(context, id, "missed"); return; }
            if (CallService.active()) { change(context, id, "busy"); return; }
            if (!change(context, id, "ringing")) return;
            context.startForegroundService(new Intent(context, CallRingerService.class).putExtra("id", id));
        } catch (Exception error) {
            // Retain a visible failure instead of claiming that a call rang successfully.
            try { change(context, read(context).optString("id"), "failed"); }
            catch (RuntimeException ignored) { /* The original saved appointment is preserved if storage fails. */ }
        }
    }
}
