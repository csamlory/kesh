package com.csamlory.kesh;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.function.Consumer;

/** Downloads a release of this app and hands it to Android's installer. */
class Updater {
    private static final String ACTION = "com.csamlory.kesh.INSTALL";
    private final Activity activity;
    private final Consumer<String> js;
    private boolean running;
    private volatile int attempt;

    private final BroadcastReceiver receiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                running = false;
                js.accept("window.updateInstalling && updateInstalling()");
                activity.startActivity((Intent) intent.getParcelableExtra(Intent.EXTRA_INTENT));
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
                    stopped("");
                } else {
                    stopped("The update could not be installed");
                }
            }
        }
    };

    Updater(Activity activity, Consumer<String> js) {
        this.activity = activity;
        this.js = js;
        IntentFilter filter = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) {
            activity.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            activity.registerReceiver(receiver, filter);
        }
    }

    void close() {
        activity.unregisterReceiver(receiver);
    }

    private void stopped(String message) {
        running = false;
        js.accept("window.updateStopped && updateStopped('" + message + "')");
    }

    /** Call on the UI thread. The address is fixed here; the page only chooses the version number. */
    void install(int version) {
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            stopped("Allow Kesh to install apps, then tap Update again");
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.getPackageName())));
            return;
        }
        if (running) return;
        running = true;
        int mine = ++attempt;
        new Thread(() -> download(version, mine)).start();
    }

    void cancel() {
        attempt++;
        running = false;
    }

    private void download(int version, int mine) {
        PackageInstaller installer = activity.getPackageManager().getPackageInstaller();
        int id = -1;
        try {
            URL url = new URL("https://github.com/csamlory/kesh/releases/download/v" + version + "/kesh.apk");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(30000);
            if (connection.getResponseCode() != 200) throw new IllegalStateException();
            long size = connection.getContentLengthLong();
            PackageInstaller.SessionParams params =
                    new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(activity.getPackageName());
            id = installer.createSession(params);
            try (PackageInstaller.Session session = installer.openSession(id)) {
                try (InputStream in = connection.getInputStream();
                     OutputStream out = session.openWrite("kesh.apk", 0, -1)) {
                    byte[] chunk = new byte[16384];
                    long done = 0;
                    int shown = 0;
                    for (int n; (n = in.read(chunk)) > 0; ) {
                        if (mine != attempt) throw new IllegalStateException();
                        out.write(chunk, 0, n);
                        done += n;
                        int percent = size > 0 ? (int) (done * 100 / size) : 0;
                        if (percent >= shown + 2) {
                            shown = percent;
                            int p = percent;
                            activity.runOnUiThread(() -> js.accept("window.updateProgress && updateProgress(" + p + ")"));
                        }
                    }
                    if (size > 0 && done != size) throw new IllegalStateException();
                    session.fsync(out);
                }
                Intent status = new Intent(ACTION).setPackage(activity.getPackageName());
                int flags = PendingIntent.FLAG_UPDATE_CURRENT
                        | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                if (mine != attempt) throw new IllegalStateException();
                session.commit(PendingIntent.getBroadcast(activity, id, status, flags).getIntentSender());
            }
        } catch (Exception e) {
            if (id != -1) {
                try {
                    installer.abandonSession(id);
                } catch (Exception ignored) {
                    // The session is already gone.
                }
            }
            activity.runOnUiThread(() -> {
                // A cancelled attempt ends quietly.
                if (mine != attempt) return;
                running = false;
                js.accept("window.updateFailed && updateFailed()");
            });
        }
    }
}
