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
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Looks for a newer release a few times a day and posts a notification once per version. */
public class UpdateJob extends JobService {
    static final int NOTIFICATION = 7;
    private static final int JOB = 1;
    private static final String CHANNEL = "updates";

    static void schedule(Context context) {
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        // Scheduling again would restart the wait, so keep an existing job.
        if (scheduler == null || scheduler.getPendingJob(JOB) != null) return;
        scheduler.schedule(new JobInfo.Builder(JOB, new ComponentName(context, UpdateJob.class))
                .setPeriodic(6 * 60 * 60 * 1000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build());
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try {
                check();
            } catch (Exception ignored) {
                // Offline or GitHub unavailable: the next run tries again.
            }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    private void check() throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(
                "https://api.github.com/repos/csamlory/kesh/releases/latest").openConnection();
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(20000);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (InputStream in = connection.getInputStream()) {
            byte[] chunk = new byte[8192];
            for (int n; (n = in.read(chunk)) > 0; ) bytes.write(chunk, 0, n);
        }
        JSONObject release = new JSONObject(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
        int latest = Integer.parseInt(release.getString("tag_name").substring(1));
        announce(this, latest, release.optString("name"), release.optString("body"));
    }

    /** Posts the notification unless this version is installed or was already announced. */
    static synchronized void announce(Context context, int latest, String name, String notes)
            throws PackageManager.NameNotFoundException {
        int installed = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionCode;
        SharedPreferences prefs = context.getSharedPreferences("updates", MODE_PRIVATE);
        if (latest <= installed || latest == prefs.getInt("notified", 0)) return;
        if (notify(context, name.replace("Kesh ", ""), notes)) {
            prefs.edit().putInt("notified", latest).apply();
        }
    }

    private static boolean notify(Context context, String version, String notes) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT));
        if (!manager.areNotificationsEnabled()) return false;
        Intent open = new Intent(context, MainActivity.class)
                .putExtra("update", true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent update = PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent later = PendingIntent.getBroadcast(context, 0, new Intent(context, LaterReceiver.class),
                PendingIntent.FLAG_IMMUTABLE);
        Icon icon = Icon.createWithResource(context, R.drawable.ic_stat);
        manager.notify(NOTIFICATION, new Notification.Builder(context, CHANNEL)
                .setSmallIcon(icon)
                .setColor(context.getColor(R.color.brand))
                .setContentTitle("Version " + version + " is available")
                .setContentText(notes)
                .setStyle(new Notification.BigTextStyle().bigText(notes))
                .setContentIntent(update)
                .setAutoCancel(true)
                .addAction(new Notification.Action.Builder(icon, "Update", update).build())
                .addAction(new Notification.Action.Builder(icon, "Later", later).build())
                .build());
        return true;
    }
}
