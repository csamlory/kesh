package com.csamlory.kesh;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The notification's "Later" button. */
public class LaterReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        context.getSystemService(NotificationManager.class).cancel(UpdateJob.NOTIFICATION);
    }
}
