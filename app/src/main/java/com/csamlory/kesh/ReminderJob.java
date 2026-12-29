package com.csamlory.kesh;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

/** Posts reminders for debts and bills that have come due, without any server. */
public class ReminderJob extends JobService {
    private static final int JOB = 2;
    private static final String CHANNEL = "reminders";

    static void schedule(Context context) {
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        if (scheduler == null || scheduler.getPendingJob(JOB) != null) return;
        scheduler.schedule(new JobInfo.Builder(JOB, new ComponentName(context, ReminderJob.class))
                .setPeriodic(60 * 60 * 1000L)
                .setPersisted(true)
                .build());
    }

    static void store(Context context, String json) {
        context.getSharedPreferences("reminders", MODE_PRIVATE).edit().putString("list", json).apply();
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        try {
            post();
        } catch (Exception ignored) {
            // A damaged list is replaced the next time the app opens.
        }
        return false;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    private void post() throws Exception {
        SharedPreferences prefs = getSharedPreferences("reminders", MODE_PRIVATE);
        JSONArray list = new JSONArray(prefs.getString("list", "[]"));
        Set<String> shown = new HashSet<>(prefs.getStringSet("shown", new HashSet<>()));
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_DEFAULT));
        if (!manager.areNotificationsEnabled()) return;
        long now = System.currentTimeMillis();
        PendingIntent open = PendingIntent.getActivity(this, 20, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE);
        for (int i = 0; i < list.length(); i++) {
            JSONObject item = list.getJSONObject(i);
            long at = item.getLong("at");
            String key = item.getString("key");
            // Anything more than 20 hours late is stale and is left out.
            if (at > now || now - at > 20 * 60 * 60 * 1000L || !shown.add(key)) continue;
            manager.notify(key, 30, new Notification.Builder(this, CHANNEL)
                    .setSmallIcon(R.drawable.ic_stat)
                    .setColor(getColor(R.color.brand))
                    .setContentTitle(item.getString("title"))
                    .setContentText(item.getString("text"))
                    .setContentIntent(open)
                    .setAutoCancel(true)
                    .build());
        }
        prefs.edit().putStringSet("shown", shown).apply();
    }
}
