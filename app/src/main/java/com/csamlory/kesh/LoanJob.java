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

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/** Every quarter hour or so, asks the database for new loan requests, so no server is needed. */
public class LoanJob extends JobService {
    private static final int JOB = 3;
    private static final String CHANNEL = "loans";

    static void schedule(Context context) {
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        if (scheduler == null || scheduler.getPendingJob(JOB) != null) return;
        scheduler.schedule(new JobInfo.Builder(JOB, new ComponentName(context, LoanJob.class))
                .setPeriodic(15 * 60 * 1000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build());
    }

    /** An empty string means the person signed out. */
    static void store(Context context, String session) {
        context.getSharedPreferences("loans", MODE_PRIVATE).edit().putString("session", session).apply();
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try {
                check();
            } catch (Exception ignored) {
                // Offline or signed out elsewhere: the next run tries again.
            }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    private static String post(String address, String type, String token, String body) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(20000);
        connection.setDoOutput(true);
        connection.setRequestProperty("Content-Type", type);
        if (token != null) connection.setRequestProperty("Authorization", "Bearer " + token);
        try (OutputStream out = connection.getOutputStream()) {
            out.write(body.getBytes(StandardCharsets.UTF_8));
        }
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (InputStream in = connection.getInputStream()) {
            byte[] chunk = new byte[8192];
            for (int n; (n = in.read(chunk)) > 0; ) bytes.write(chunk, 0, n);
        }
        return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
    }

    private void check() throws Exception {
        SharedPreferences prefs = getSharedPreferences("loans", MODE_PRIVATE);
        String saved = prefs.getString("session", "");
        if (saved.isEmpty()) return;
        JSONObject session = new JSONObject(saved);
        String uid = session.getString("uid");
        String token = new JSONObject(post(
                "https://securetoken.googleapis.com/v1/token?key=" + session.getString("apiKey"),
                "application/x-www-form-urlencoded", null,
                "grant_type=refresh_token&refresh_token="
                        + URLEncoder.encode(session.getString("refreshToken"), "UTF-8"))).getString("id_token");
        JSONObject filter = new JSONObject()
                .put("field", new JSONObject().put("fieldPath", "members"))
                .put("op", "ARRAY_CONTAINS")
                .put("value", new JSONObject().put("stringValue", uid));
        JSONObject query = new JSONObject().put("structuredQuery", new JSONObject()
                .put("from", new JSONArray().put(new JSONObject().put("collectionId", "loans")))
                .put("where", new JSONObject().put("fieldFilter", filter)));
        JSONArray rows = new JSONArray(post("https://firestore.googleapis.com/v1/projects/"
                + session.getString("projectId") + "/databases/(default)/documents:runQuery",
                "application/json", token, query.toString()));
        Set<String> seen = new HashSet<>(prefs.getStringSet("seen", new HashSet<>()));
        boolean fresh = false;
        for (int i = 0; i < rows.length(); i++) {
            JSONObject document = rows.getJSONObject(i).optJSONObject("document");
            if (document == null) continue;
            JSONObject fields = document.getJSONObject("fields");
            if (!"pending".equals(fields.getJSONObject("status").optString("stringValue"))
                    || uid.equals(fields.getJSONObject("creator").optString("stringValue"))) continue;
            fresh |= seen.add(document.getString("name"));
        }
        if (!fresh) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL, "Loan requests", NotificationManager.IMPORTANCE_DEFAULT));
        if (!manager.areNotificationsEnabled()) return;
        manager.notify(50, new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(getColor(R.color.brand))
                .setContentTitle(session.getString("title"))
                .setContentText(session.getString("text"))
                .setContentIntent(PendingIntent.getActivity(this, 50, new Intent(this, MainActivity.class),
                        PendingIntent.FLAG_IMMUTABLE))
                .setAutoCancel(true)
                .build());
        prefs.edit().putStringSet("seen", seen).apply();
    }
}
