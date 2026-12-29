package com.csamlory.kesh;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.provider.Settings;

/** Runs right after a new version replaces the app: says so, and reopens the app where Android allows it. */
public class UpdatedReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "updates";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        String version = "";
        try {
            version = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException ignored) {
            // The notification is still useful without the number.
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT));
        manager.notify(UpdateJob.NOTIFICATION, new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(context.getColor(R.color.brand))
                .setContentTitle("Kesh was updated to " + version)
                .setContentText("Tap to open")
                .setContentIntent(PendingIntent.getActivity(context, 40, open, PendingIntent.FLAG_IMMUTABLE))
                .setAutoCancel(true)
                .build());
        // Android blocks opening from the background unless this permission was granted.
        if (Settings.canDrawOverlays(context)) context.startActivity(open);
    }
}
