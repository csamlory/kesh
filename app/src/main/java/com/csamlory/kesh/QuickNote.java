package com.csamlory.kesh;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** A quiet notification with buttons to record money, shown only while the person wants it. */
class QuickNote {
    static void set(Context context, boolean on, String spend, String add) {
        context.getSharedPreferences("quick", Context.MODE_PRIVATE).edit()
                .putBoolean("on", on).putString("spend", spend).putString("add", add).apply();
        show(context);
    }

    static void show(Context context) {
        SharedPreferences saved = context.getSharedPreferences("quick", Context.MODE_PRIVATE);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!saved.getBoolean("on", false)) {
            manager.cancel(50);
            return;
        }
        manager.createNotificationChannel(new NotificationChannel("quick", "Quick add", NotificationManager.IMPORTANCE_LOW));
        manager.notify(50, new Notification.Builder(context, "quick")
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Kesh")
                .setOngoing(true)
                .setContentIntent(open(context, 50, "add"))
                .addAction(new Notification.Action.Builder(null, saved.getString("spend", "Spend"), open(context, 51, "spend")).build())
                .addAction(new Notification.Action.Builder(null, saved.getString("add", "Add money"), open(context, 52, "add")).build())
                .build());
    }

    private static PendingIntent open(Context context, int code, String screen) {
        Intent intent = new Intent(context, MainActivity.class).putExtra("screen", screen)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
