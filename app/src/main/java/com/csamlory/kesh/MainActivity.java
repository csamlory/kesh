package com.csamlory.kesh;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int SAVE = 1;
    private static final int OPEN = 2;
    private WebView web;
    private String backup = "";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) backup = state.getString("backup", "");
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setTextZoom(100);
        // Only the bundled page is ever loaded, so it alone can reach this bridge.
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        // Small files only; a very large bundle would crash the activity.
        if (backup.length() < 200_000) out.putString("backup", backup);
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }

    private boolean fingerprintReady() {
        if (Build.VERSION.SDK_INT >= 30) {
            BiometricManager m = getSystemService(BiometricManager.class);
            return m != null && m.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
        }
        if (Build.VERSION.SDK_INT < 28 || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)) return false;
        FingerprintManager f = getSystemService(FingerprintManager.class);
        return f != null && f.hasEnrolledFingerprints();
    }

    private void showPrompt() {
        if (Build.VERSION.SDK_INT < 28) return;
        new BiometricPrompt.Builder(this)
                .setTitle("Unlock Kesh")
                .setNegativeButton("Use PIN", getMainExecutor(), (dialog, which) -> { })
                .build()
                .authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        js("window.bioResult && bioResult()");
                    }
                });
    }

    private class Bridge {
        @JavascriptInterface
        public boolean bioAvailable() {
            return fingerprintReady();
        }

        @JavascriptInterface
        public void bioPrompt() {
            runOnUiThread(MainActivity.this::showPrompt);
        }

        @JavascriptInterface
        public void saveBackup(String data, String name) {
            runOnUiThread(() -> {
                backup = data;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, SAVE);
            });
        }

        @JavascriptInterface
        public void openBackup() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                startActivityForResult(i, OPEN);
            });
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent intent) {
        super.onActivityResult(request, result, intent);
        if (result != RESULT_OK || intent == null || intent.getData() == null) return;
        if (request == SAVE) {
            try (OutputStream out = getContentResolver().openOutputStream(intent.getData(), "wt")) {
                if (backup.isEmpty()) throw new IllegalStateException();
                out.write(backup.getBytes(StandardCharsets.UTF_8));
                js("backupSaved(true)");
            } catch (Exception e) {
                js("backupSaved(false)");
            }
        } else if (request == OPEN) {
            try (InputStream in = getContentResolver().openInputStream(intent.getData())) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                for (int n; (n = in.read(chunk)) > 0 && bytes.size() < 5_000_000; ) bytes.write(chunk, 0, n);
                js("loadBackup(" + JSONObject.quote(new String(bytes.toByteArray(), StandardCharsets.UTF_8)) + ")");
            } catch (Exception e) {
                js("loadBackup('')");
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.resumeApp && resumeApp()");
    }

    @Override
    protected void onStop() {
        super.onStop();
        js("window.lockApp && lockApp()");
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
}
