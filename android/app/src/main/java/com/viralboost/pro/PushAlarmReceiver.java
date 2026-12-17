package com.viralboost.pro;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

public class PushAlarmReceiver extends BroadcastReceiver {

    public static final String CHANNEL_ID = "viralboost_push_channel";
    private static final String PREFS_NAME = "vb_push_prefs";
    private static final String KEY_ALARMS = "scheduled_alarms";
    private static final int MAX_ALARMS = 20;
    private static final int REQUEST_CODE_BASE = 9100;
    private static final long NOTIF_TTL_MS = 12L * 60L * 60L * 1000L;

    public static void createNotificationChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm == null) return;
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "ViralBoost Pro Notifications",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Important feature guides, promotion updates, and VIP reminders");
                channel.enableVibration(true);
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static void rescheduleFromPrefs(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_ALARMS, "[]");
        scheduleAllFromJson(context, raw);
    }

    public static void scheduleAllFromJson(Context context, String rawJson) {
        createNotificationChannel(context);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        for (int i = 0; i < MAX_ALARMS; i++) {
            Intent cancelIntent = new Intent(context, PushAlarmReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    REQUEST_CODE_BASE + i,
                    cancelIntent,
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }

        String safeJson = (rawJson == null || rawJson.trim().isEmpty()) ? "[]" : rawJson;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_ALARMS, safeJson).apply();

        try {
            JSONArray arr = new JSONArray(safeJson);
            long now = System.currentTimeMillis();
            int scheduledIdx = 0;

            for (int i = 0; i < arr.length() && scheduledIdx < MAX_ALARMS; i++) {
                JSONObject item = arr.optJSONObject(i);
                if (item == null) continue;
                long dueMs = item.optLong("dueMs", 0L);
                String title = item.optString("title", "ViralBoost Pro");
                String message = item.optString("message", "");
                String notifId = item.optString("id", "vb_push_" + i);

                if (dueMs <= now + 1000L || message.trim().isEmpty()) continue;

                Intent alarmIntent = new Intent(context, PushAlarmReceiver.class);
                alarmIntent.putExtra("notif_id", notifId);
                alarmIntent.putExtra("title", title);
                alarmIntent.putExtra("message", message);
                alarmIntent.putExtra("due_ms", dueMs);

                PendingIntent pi = PendingIntent.getBroadcast(
                        context,
                        REQUEST_CODE_BASE + scheduledIdx,
                        alarmIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, dueMs, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, dueMs, pi);
                }
                scheduledIdx++;
            }
        } catch (Exception ignored) {
            // Malformed schedule payload ignored cleanly
        }
    }

    public static void showImmediateNotification(
            Context context,
            @Nullable String notifId,
            @Nullable String rawTitle,
            @Nullable String rawMessage
    ) {
        createNotificationChannel(context);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        String title = (rawTitle == null || rawTitle.trim().isEmpty()) ? "ViralBoost Pro" : rawTitle.trim();
        String message = (rawMessage == null) ? "" : rawMessage.trim();
        if (message.isEmpty()) return;

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        int code = (notifId != null && !notifId.trim().isEmpty())
                ? notifId.hashCode()
                : (title + "|" + message).hashCode();
        PendingIntent contentPi = PendingIntent.getActivity(
                context,
                code,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(message)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(message))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setAutoCancel(true)
                .setTimeoutAfter(NOTIF_TTL_MS)
                .setContentIntent(contentPi);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(code, builder.build());
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;

        long dueMs = intent.getLongExtra("due_ms", 0L);
        if (dueMs > 0L && (System.currentTimeMillis() - dueMs) >= NOTIF_TTL_MS) {
            return;
        }

        String notifId = intent.getStringExtra("notif_id");
        String title = intent.getStringExtra("title");
        String message = intent.getStringExtra("message");
        showImmediateNotification(context, notifId, title, message);
    }
}
