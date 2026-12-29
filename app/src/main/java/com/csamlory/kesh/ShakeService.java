package com.csamlory.kesh;

import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Opens the add money screen after two shakes. Runs only while the person has it switched on. */
public class ShakeService extends Service implements SensorEventListener {
    private static final String CHANNEL = "shake";
    private long first;
    private int level = 2;

    static void set(Context context, int level) {
        context.getSharedPreferences("shake", MODE_PRIVATE).edit().putInt("level", level).apply();
        Intent service = new Intent(context, ShakeService.class);
        try {
            if (level > 0) context.startForegroundService(service);
            else context.stopService(service);
        } catch (RuntimeException ignored) {
            // Android may refuse a start from the background; the next launch starts it.
        }
    }

    static void restore(Context context) {
        int level = context.getSharedPreferences("shake", MODE_PRIVATE).getInt("level", 0);
        if (level > 0) set(context, level);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        level = getSharedPreferences("shake", MODE_PRIVATE).getInt("level", 0);
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Shake to open", NotificationManager.IMPORTANCE_MIN));
        Notification note = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("Shake to open Kesh is on")
                .setContentIntent(PendingIntent.getActivity(this, 40, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE))
                .build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(40, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(40, note);
        SensorManager sensors = getSystemService(SensorManager.class);
        sensors.unregisterListener(this);
        Sensor motion = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (level <= 0 || motion == null) stopSelf();
        else sensors.registerListener(this, motion, SensorManager.SENSOR_DELAY_UI);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        getSystemService(SensorManager.class).unregisterListener(this);
        super.onDestroy();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        float x = event.values[0], y = event.values[1], z = event.values[2];
        double force = Math.sqrt(x * x + y * y + z * z) / SensorManager.GRAVITY_EARTH;
        double needed = level == 1 ? 2.2 : level == 3 ? 3.4 : 2.8;
        if (force < needed) return;
        long now = System.currentTimeMillis();
        if (now - first > 1000) {
            first = now;
            return;
        }
        if (now - first < 200) return;
        first = 0;
        PowerManager power = getSystemService(PowerManager.class);
        KeyguardManager guard = getSystemService(KeyguardManager.class);
        if (MainActivity.visible || !power.isInteractive() || guard.isKeyguardLocked()
                || !android.provider.Settings.canDrawOverlays(this)) return;
        Vibrator buzz = getSystemService(Vibrator.class);
        if (buzz != null) buzz.vibrate(VibrationEffect.createOneShot(60, VibrationEffect.DEFAULT_AMPLITUDE));
        startActivity(new Intent(this, MainActivity.class).putExtra("screen", "add")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) { }
}
