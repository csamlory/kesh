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
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.OAuthCredential;
import com.google.firebase.auth.OAuthProvider;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int SAVE = 1;
    private static final int OPEN = 2;
    private static final int GOOGLE = 3;
    private static final int PICK = 4;
    private static final int VOICE = 5;
    private static final int FOLDER = 6;
    static boolean visible;
    private WebView web;
    private String backup = "";
    private Updater updater;
    private boolean openUpdate;
    private ValueCallback<Uri[]> picker;
    private String screen = "";
    private WebView report;
    private Uri shot;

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
        updater = new Updater(this, this::js);
        // Lets the page's file field open Android's picker, for the profile photo.
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                shot = null;
                try {
                    Intent intent = params.createIntent();
                    if (params.isCaptureEnabled()) {
                        java.io.File file = new java.io.File(getCacheDir(), "receipt.jpg");
                        shot = androidx.core.content.FileProvider.getUriForFile(MainActivity.this, "com.csamlory.kesh.files", file);
                        intent = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
                                .putExtra(android.provider.MediaStore.EXTRA_OUTPUT, shot)
                                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                        intent.setClipData(android.content.ClipData.newRawUri("", shot));
                    }
                    startActivityForResult(intent, PICK);
                } catch (android.content.ActivityNotFoundException e) {
                    picker = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        openUpdate = getIntent().getBooleanExtra("update", false);
        screen = shortcut(getIntent());
        web.loadUrl("file:///android_asset/index.html");
        UpdateJob.schedule(this);
        PushService.subscribe();
        ReminderJob.schedule(this);
        LoanJob.schedule(this);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        // Small files only; a very large bundle would crash the activity.
        if (backup.length() < 200_000) out.putString("backup", backup);
    }

    private void fail(String message) {
        js("window.oauthError && oauthError(" + JSONObject.quote(message) + ")");
    }

    private void succeed(String provider, String kind, String token) {
        js("window.oauthResult && oauthResult(" + JSONObject.quote(provider) + "," + JSONObject.quote(kind) + ","
                + JSONObject.quote(token) + ")");
    }

    private void startGoogle() {
        String clientId = getString(R.string.google_web_client_id);
        if (clientId.isEmpty()) {
            fail("Google sign-in is not set up yet");
            return;
        }
        GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(clientId)
                .requestEmail()
                .build();
        GoogleSignInClient client = GoogleSignIn.getClient(this, options);
        // Sign out first so the account chooser is always shown.
        client.signOut().addOnCompleteListener(task -> startActivityForResult(client.getSignInIntent(), GOOGLE));
    }

    private void startGitHub() {
        if (FirebaseApp.getApps(this).isEmpty()) {
            FirebaseApp.initializeApp(this, new FirebaseOptions.Builder()
                    .setApiKey(getString(R.string.firebase_api_key))
                    .setApplicationId(getString(R.string.firebase_app_id))
                    .setProjectId(getString(R.string.firebase_project_id))
                    .build());
        }
        FirebaseAuth auth = FirebaseAuth.getInstance();
        OAuthProvider.Builder provider = OAuthProvider.newBuilder("github.com");
        provider.addCustomParameter("allow_signup", "true");
        auth.startActivityForSignInWithProvider(this, provider.build())
                .addOnSuccessListener(result -> {
                    OAuthCredential credential = (OAuthCredential) result.getCredential();
                    auth.signOut();
                    if (credential == null || credential.getAccessToken() == null) {
                        fail("GitHub sign-in failed");
                    } else {
                        succeed("github.com", "access_token", credential.getAccessToken());
                    }
                })
                .addOnFailureListener(e -> fail("GitHub: " + e.getLocalizedMessage()));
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

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.getBooleanExtra("update", false)) openUpdate = true;
        screen = shortcut(intent);
    }

    private static String shortcut(Intent intent) {
        String wanted = intent.getStringExtra("screen");
        return "add".equals(wanted) || "spend".equals(wanted) || "voice".equals(wanted) ? wanted : "";
    }

    @Override
    protected void onDestroy() {
        updater.close();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface
        public String versionName() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (PackageManager.NameNotFoundException e) {
                return "";
            }
        }

        @JavascriptInterface
        public int versionCode() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (PackageManager.NameNotFoundException e) {
                return 0;
            }
        }

        @JavascriptInterface
        public boolean takeOpenUpdate() {
            boolean wanted = openUpdate;
            openUpdate = false;
            return wanted;
        }

        @JavascriptInterface
        public void cancelUpdate() {
            runOnUiThread(() -> updater.cancel());
        }

        @JavascriptInterface
        public void installUpdate(int version) {
            runOnUiThread(() -> updater.install(version));
        }

        @JavascriptInterface
        public void googleSignIn() {
            runOnUiThread(MainActivity.this::startGoogle);
        }

        @JavascriptInterface
        public void githubSignIn() {
            runOnUiThread(MainActivity.this::startGitHub);
        }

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
            saveFile(data, name, "application/json");
        }

        @JavascriptInterface
        public void saveFile(String data, String name, String type) {
            runOnUiThread(() -> {
                backup = data;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(type);
                i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, SAVE);
            });
        }

        @JavascriptInterface
        public void setSession(String json) {
            LoanJob.store(MainActivity.this, json);
        }

        @JavascriptInterface
        public void setBars(String color, boolean light) {
            runOnUiThread(() -> {
                int c = android.graphics.Color.parseColor(color);
                getWindow().setStatusBarColor(c);
                getWindow().setNavigationBarColor(c);
                web.setBackgroundColor(c);
                int flags = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                android.view.View root = getWindow().getDecorView();
                root.setSystemUiVisibility(light ? root.getSystemUiVisibility() | flags : root.getSystemUiVisibility() & ~flags);
            });
        }

        @JavascriptInterface
        public boolean canReopen() {
            return android.provider.Settings.canDrawOverlays(MainActivity.this);
        }

        @JavascriptInterface
        public void askReopen() {
            runOnUiThread(() -> startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface
        public void listen(String language) {
            runOnUiThread(() -> {
                Intent i = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                        .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, language);
                try {
                    startActivityForResult(i, VOICE);
                } catch (android.content.ActivityNotFoundException e) {
                    android.widget.Toast.makeText(MainActivity.this, "Voice input is not available on this phone", android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void setShake(int level) {
            runOnUiThread(() -> ShakeService.set(MainActivity.this, level));
        }

        @JavascriptInterface
        public void pickFolder() {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), FOLDER);
                } catch (android.content.ActivityNotFoundException ignored) {
                    js("window.autoBackupDone && autoBackupDone(false)");
                }
            });
        }

        @JavascriptInterface
        public boolean hasFolder() {
            return AutoBackup.folder(MainActivity.this) != null;
        }

        @JavascriptInterface
        public void forgetFolder() {
            runOnUiThread(() -> {
                AutoBackup.forget(MainActivity.this);
                js("window.render && render()");
            });
        }

        @JavascriptInterface
        public void writeBackup(String data, String name) {
            new Thread(() -> {
                boolean done = AutoBackup.write(MainActivity.this, data, name);
                runOnUiThread(() -> js("window.autoBackupDone && autoBackupDone(" + done + ")"));
            }).start();
        }

        @JavascriptInterface
        public void setTextZoom(int percent) {
            runOnUiThread(() -> web.getSettings().setTextZoom(Math.max(100, Math.min(140, percent))));
        }

        @JavascriptInterface
        public void setQuickNote(boolean on, String spend, String add) {
            QuickNote.set(MainActivity.this, on, spend, add);
        }

        @JavascriptInterface
        public String takeScreen() {
            String wanted = screen;
            screen = "";
            return wanted;
        }

        @JavascriptInterface
        public void setWidget(String balance, String title, String add, String spend) {
            BalanceWidget.update(MainActivity.this, balance, title, add, spend);
        }

        @JavascriptInterface
        public void setReminders(String json) {
            ReminderJob.store(MainActivity.this, json);
        }

        @JavascriptInterface
        public void printReport(String html, String title) {
            runOnUiThread(() -> {
                // A separate view with scripts off holds the page while Android turns it into a PDF.
                report = new WebView(MainActivity.this);
                report.setWebViewClient(new android.webkit.WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        android.print.PrintManager printer = getSystemService(android.print.PrintManager.class);
                        printer.print(title, view.createPrintDocumentAdapter(title), null);
                    }
                });
                report.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
            });
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(
                    new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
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
        if (request == PICK) {
            Uri[] chosen = shot == null ? WebChromeClient.FileChooserParams.parseResult(result, intent)
                    : result == RESULT_OK ? new Uri[] {shot} : null;
            if (picker != null) picker.onReceiveValue(chosen);
            picker = null;
            return;
        }
        if (request == GOOGLE) {
            try {
                String token = GoogleSignIn.getSignedInAccountFromIntent(intent).getResult(ApiException.class).getIdToken();
                succeed("google.com", "id_token", token);
            } catch (ApiException e) {
                // 12501 means the person closed the chooser.
                if (e.getStatusCode() != 12501) fail("Google sign-in failed (code " + e.getStatusCode() + ")");
            }
            return;
        }
        if (request == FOLDER) {
            if (result == RESULT_OK && intent != null && intent.getData() != null) {
                AutoBackup.remember(this, intent.getData());
                js("window.folderChosen && folderChosen()");
            }
            return;
        }
        if (request == VOICE) {
            java.util.ArrayList<String> heard = intent == null ? null : intent.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
            if (result == RESULT_OK && heard != null && !heard.isEmpty()) js("window.voiceResult && voiceResult(" + JSONObject.quote(heard.get(0)) + ")");
            return;
        }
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
                for (int n; (n = in.read(chunk)) > 0 && bytes.size() < 40_000_000; ) bytes.write(chunk, 0, n);
                js("loadBackup(" + JSONObject.quote(new String(bytes.toByteArray(), StandardCharsets.UTF_8)) + ")");
            } catch (Exception e) {
                js("loadBackup('')");
            }
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        visible = true;
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.resumeApp && resumeApp()");
    }

    @Override
    protected void onStop() {
        super.onStop();
        visible = false;
        js("window.lockApp && lockApp()");
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
}
