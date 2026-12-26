package cn.tutu.arcade;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.window.OnBackInvokedDispatcher;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;

/** Hosts the game's local files. Camera frames only travel through getUserMedia. */
public final class MainActivity extends Activity {
    private static final int CAMERA_REQUEST = 101;
    private static final String VIDEO = PermissionRequest.RESOURCE_VIDEO_CAPTURE;
    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String HOME = "https://" + HOST + "/game/index.html";
    private WebView web;
    private PermissionRequest pending;
    private boolean permissionDialog;
    private boolean visible;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(2, 6, 16));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        setContentView(web);
        immersive();

        WebSettings prefs = web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setTextZoom(100);
        prefs.setAllowContentAccess(false);
        prefs.setAllowFileAccess(false);
        prefs.setGeolocationEnabled(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setMediaPlaybackRequiresUserGesture(false);
        prefs.setSupportZoom(false);

        WebViewAssetLoader files = new WebViewAssetLoader.Builder()
                .addPathHandler("/game/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                WebResourceResponse asset = files.shouldInterceptRequest(request.getUrl());
                if (asset != null) return asset;
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                        null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return !HOME.equals(request.getUrl().toString());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                String[] resources = request.getResources();
                if (!visible || permissionDialog || !"https".equals(origin.getScheme())
                        || !HOST.equals(origin.getAuthority()) || !HOME.equals(web.getUrl())
                        || resources.length != 1 || !VIDEO.equals(resources[0])) {
                    request.deny();
                    return;
                }
                if (cameraAllowed()) {
                    request.grant(new String[]{VIDEO});
                } else {
                    pending = request;
                    permissionDialog = true;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_REQUEST);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pending == request) pending = null;
            }
        });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        }
        web.loadUrl(HOME);
    }

    private boolean cameraAllowed() {
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != CAMERA_REQUEST) return;
        permissionDialog = false;
        PermissionRequest request = pending;
        pending = null;
        if (request == null) return;
        if (visible && results.length == 1 && cameraAllowed() && HOME.equals(web.getUrl())) {
            request.grant(new String[]{VIDEO});
        } else {
            request.deny();
            if (visible && results.length != 0 && !shouldShowRequestPermissionRationale(Manifest.permission.CAMERA)) {
                new AlertDialog.Builder(this)
                        .setTitle("相机权限已关闭")
                        .setMessage("如需体感，请在应用权限里允许使用相机。也可以继续用触屏玩。")
                        .setNegativeButton("用触屏玩", null)
                        .setPositiveButton("应用设置", (dialog, which) -> startActivity(new Intent(
                                Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))))
                        .show();
            }
        }
    }

    private void immersive() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), web);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && web != null) immersive();
    }
    private void gameBack() {
        web.evaluateJavascript("window.tabletBack && window.tabletBack()", handled -> {
            if (!"true".equals(handled) && !isDestroyed()) finish();
        });
    }
    @Override public void onBackPressed() { gameBack(); }

    @Override protected void onStart() {
        super.onStart();
        visible = true;
        web.onResume();
    }
    @Override protected void onStop() {
        visible = false;
        if (pending != null) { pending.deny(); pending = null; }
        // A permission prompt can pause the Activity without hiding it. Stop
        // the stream only once the game actually leaves the foreground.
        web.evaluateJavascript("window.tabletStop && window.tabletStop()", null);
        web.onPause();
        super.onStop();
    }
    @Override protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
