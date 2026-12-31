package com.csamlory.kesh;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Turns shake to open back on after a restart or an update. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        ShakeService.restore(context);
        QuickNote.show(context);
    }
}
